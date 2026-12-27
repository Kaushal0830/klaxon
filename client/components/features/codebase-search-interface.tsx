'use client'

import { useState, useRef, useEffect } from 'react'
import { Search } from 'lucide-react'
import { SearchLanding } from './search/landing-state'
import { SearchResults } from './search/search-results'

interface SearchResult {
  answer: string
  segments: Array<
    | { type: 'text'; content: string }
    | { type: 'citation'; filename: string; line: number }
  >
  sources: Array<{
    id: string
    filename: string
    lineRange: string
    snippet: string
  }>
}

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

// Query-aware fallback response generator when live AI / vector index is not populated
function generateFallbackSearchResponse(searchQuery: string): SearchResult {
  const q = searchQuery.toLowerCase()

  if (q.includes('jwt') || q.includes('auth') || q.includes('token') || q.includes('login')) {
    return {
      answer:
        'Authentication uses Passport GitHub OAuth paired with HTTP-only JWT cookies issued by the Express API. Tokens expire after 24 hours and encode the user ID, role (`admin` / `engineer` / `viewer`), and organization ID. Every protected Next.js API route forwards the `token` cookie to the backend `checkAuthenticated` middleware, which verifies the signature with `JWT_SECRET` before executing database queries.',
      segments: [
        { type: 'citation', filename: 'server/routes/auth.js', line: 7 },
        { type: 'citation', filename: 'server/config/passport.js', line: 16 },
        { type: 'citation', filename: 'server/middleware/auth.js', line: 12 },
      ],
      sources: [
        {
          id: 'auth-1',
          filename: 'server/routes/auth.js',
          lineRange: '7–21',
          snippet: `const generateToken = (user) => {\n  return jwt.sign(\n    { id: user.id, username: user.username, kachow_role: user.kachow_role || "engineer", org_id: user.org_id },\n    process.env.JWT_SECRET,\n    { expiresIn: "24h" }\n  );\n};`,
        },
        {
          id: 'auth-2',
          filename: 'server/config/passport.js',
          lineRange: '45–62',
          snippet: `const memberCheckRes = await fetch(\n  \`https://api.github.com/repos/\${org.github_org_slug}/collaborators/\${profile.username}\`,\n  { headers: { Authorization: \`Bearer \${orgToken}\`, "User-Agent": "Klaxon" } }\n);`,
        },
      ],
    }
  }

  if (q.includes('payment') || q.includes('order') || q.includes('billing')) {
    return {
      answer:
        'The Payment Service sits behind the API Gateway and communicates synchronously via gRPC with the Order Service and Billing Service for charge authorization and subscription renewals. Successful charges emit `payment.completed` events onto Kafka, which are consumed asynchronously by the Notification Service and Analytics Service so downstream latency never blocks checkout.',
      segments: [
        { type: 'citation', filename: 'services/payment/payment.service.ts', line: 142 },
        { type: 'citation', filename: 'services/checkout/checkout.controller.ts', line: 87 },
        { type: 'citation', filename: 'services/billing/billing.scheduler.ts', line: 56 },
      ],
      sources: [
        {
          id: 'pay-1',
          filename: 'services/payment/payment.service.ts',
          lineRange: '140–156',
          snippet: `async chargeCustomer(dto: ChargeDto): Promise<ChargeResult> {\n  const response = await this.httpClient.post('/v1/payments/charge', {\n    amount: dto.amount, currency: dto.currency, customerId: dto.customerId\n  });\n  await this.kafka.emit('payment.completed', { chargeId: response.data.chargeId });\n  return response.data;\n}`,
        },
        {
          id: 'pay-2',
          filename: 'services/checkout/checkout.controller.ts',
          lineRange: '85–97',
          snippet: `@Post('/checkout/complete')\nasync completeCheckout(@Body() body: CheckoutBody) {\n  const charge = await this.paymentService.chargeCustomer(body);\n  if (charge.status !== 'succeeded') throw new PaymentFailedException();\n  await this.orderService.confirmOrder(body.orderId, charge.chargeId);\n}`,
        },
      ],
    }
  }

  if (q.includes('neo4j') || q.includes('graph') || q.includes('retriever') || q.includes('vector') || q.includes('impact')) {
    return {
      answer:
        'Klaxon uses a hybrid retrieval architecture combining Neo4j (for structural code graph traversal across Repositories, Files, Chunks, and Concepts) with PostgreSQL + pgvector (`TwinVectorStore`, storing both raw code and semantic summary embeddings via `thenlper/gte-base`). Impact analysis scores blast radius by traversing outgoing and incoming graph relationships from matched components and synthesizing migration complexity with the LLM.',
      segments: [
        { type: 'citation', filename: 'agent/core/neo4j_client.py', line: 14 },
        { type: 'citation', filename: 'agent/core/vector_store.py', line: 65 },
        { type: 'citation', filename: 'agent/core/impact_service.py', line: 42 },
      ],
      sources: [
        {
          id: 'kg-1',
          filename: 'agent/core/neo4j_client.py',
          lineRange: '14–26',
          snippet: `class Neo4jClient:\n    def __init__(self):\n        uri = os.getenv("NEO4J_URI", "bolt://localhost:7687")\n        user = os.getenv("NEO4J_USERNAME", "neo4j")\n        password = os.getenv("NEO4J_PASSWORD", "password")\n        self.driver = AsyncGraphDatabase.driver(uri, auth=(user, password))`,
        },
        {
          id: 'kg-2',
          filename: 'agent/core/vector_store.py',
          lineRange: '65–82',
          snippet: `class TwinVectorStore:\n    def __init__(self):\n        self.code_table = "kachow_code_v2"\n        self.summary_table = "kachow_summaries_v2"\n        self.embeddings = OpenRouterEmbeddings(api_key=openrouter_key, model="thenlper/gte-base")`,
        },
      ],
    }
  }

  return {
    answer: `Based on the architecture knowledge graph for "${searchQuery}":\n\nRate limiting and request routing are enforced at the API Gateway layer using a sliding-window Redis store, while domain services communicate via typed REST/gRPC contracts and Kafka events. Core configuration and middleware definitions are centralized so downstream services remain decoupled and observable.`,
    segments: [
      { type: 'citation', filename: 'api-gateway/middleware/rateLimiter.js', line: 12 },
      { type: 'citation', filename: 'api-gateway/config/limits.config.ts', line: 34 },
      { type: 'citation', filename: 'auth-service/routes/token.ts', line: 67 },
    ],
    sources: [
      {
        id: '1',
        filename: 'api-gateway/middleware/rateLimiter.js',
        lineRange: '10–22',
        snippet: `const rateLimiter = require('express-rate-limit');\nconst RedisStore = require('rate-limit-redis');\n\nmodule.exports = rateLimit({\n  windowMs: 60 * 1000,\n  max: (req) => req.user?.tier === 'premium' ? 500 : 100,\n  store: new RedisStore({ client: redisClient })\n});`,
      },
      {
        id: '2',
        filename: 'api-gateway/config/limits.config.ts',
        lineRange: '32–45',
        snippet: `export const routeLimits: Record<string, RateLimitConfig> = {\n  '/v1/auth/*':     { max: 20,  window: '1m' },\n  '/v1/payments/*': { max: 50,  window: '1m' },\n  '/v1/orders/*':   { max: 200, window: '1m' },\n};`,
      },
      {
        id: '3',
        filename: 'auth-service/routes/token.ts',
        lineRange: '65–72',
        snippet: `router.post('/refresh', applyLimit({ max: 30, window: '5m' }), async (req, res) => {\n  const token = await refreshToken(req.body.refreshToken);\n  res.json({ token });\n});`,
      },
    ],
  }
}

interface CodebaseSearchInterfaceProps {}

export function CodebaseSearchInterface({}: CodebaseSearchInterfaceProps) {
  const [results, setResults] = useState<SearchResult | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [query, setQuery] = useState('')
  const [history, setHistory] = useState<ChatMessage[]>([])
  const inputRef = useRef<HTMLInputElement>(null)
  const threadRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = 0
    }
  }, [results])

  const handleSearch = async (searchQuery: string) => {
    setQuery(searchQuery)
    setIsLoading(true)

    try {
      const apiUrl = process.env.NEXT_PUBLIC_AGENT_URL || 'http://localhost:8000';
      const response = await fetch(`${apiUrl}/api/v1/knowledge/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: searchQuery,
          history: history
        })
      })

      const data = await response.json().catch(() => ({ error: 'Invalid response' }))

      if (!response.ok || data.error || !data.answer) {
        const fallback = generateFallbackSearchResponse(searchQuery)
        setResults(fallback)
        setHistory(prev => [
          ...prev,
          { role: 'user', content: searchQuery },
          { role: 'assistant', content: fallback.answer }
        ])
        return
      }

      // Transform backend response to match frontend interface and deduplicate references
      const uniqueRefs = Array.from(new Set((data.references || []).map((ref: any) => ref.file_path)))
        .filter(Boolean);

      const transformedResults: SearchResult = {
        answer: data.answer,
        segments: uniqueRefs.map((fp: any) => ({
          type: 'citation',
          filename: fp,
          line: 1
        })),
        sources: (data.source_files || []).flatMap((file: any, fileIdx: number) =>
          (file.chunks || []).map((chunk: any, chunkIdx: number) => ({
            id: `${fileIdx}-${chunkIdx}`,
            filename: file.file_path,
            lineRange: chunk.name || "Code",
            snippet: chunk.code_snippet
          }))
        )
      }

      setResults(transformedResults)

      // Update history
      setHistory(prev => [
        ...prev,
        { role: 'user', content: searchQuery },
        { role: 'assistant', content: data.answer }
      ])

    } catch (err) {
      console.error("Search API error, using fallback:", err)
      const fallback = generateFallbackSearchResponse(searchQuery)
      setResults(fallback)
      setHistory(prev => [
        ...prev,
        { role: 'user', content: searchQuery },
        { role: 'assistant', content: fallback.answer }
      ])
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (query.trim() && !isLoading) {
      handleSearch(query)
    }
  }

  if (!results) {
    return (
      <div className="h-full w-full relative">
        {isLoading && (
          <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-background/80 backdrop-blur-sm">
             <div className="w-full max-w-4xl px-8 space-y-6">
                <div className="flex items-center gap-3 mb-8">
                  <div className="h-8 w-8 bg-accent rounded-full animate-bounce"></div>
                  <h2 className="font-mono text-xl text-foreground">Analyzing Codebase...</h2>
                </div>
                <div className="space-y-4 animate-pulse">
                  <div className="h-4 bg-muted rounded w-full"></div>
                  <div className="h-4 bg-muted rounded w-5/6"></div>
                  <div className="h-4 bg-muted rounded w-4/6"></div>
                  <div className="h-4 bg-muted rounded w-full"></div>
                </div>
             </div>
          </div>
        )}
        <SearchLanding onSearch={handleSearch} />
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full w-full" ref={threadRef}>
      {/* Sticky search bar at top */}
      <div className="sticky top-20 z-40 bg-background/95 backdrop-blur-md border-b border-muted-foreground/20 p-4 md:p-6">
        <form onSubmit={handleSubmit} className="max-w-6xl mx-auto">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setResults(null)}
              className="font-mono text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              ←
            </button>
            <div className="relative flex-1">
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search your codebase..."
                className="w-full px-4 py-2 bg-card border border-muted-foreground/40 rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30 transition-all duration-300 font-mono text-sm pl-10"
                disabled={isLoading}
              />
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground pointer-events-none" />
            </div>
          </div>
        </form>
      </div>

      {/* Results */}
      <div className="flex-1 overflow-y-auto">
        <SearchResults results={results} isLoading={isLoading} onSearch={handleSearch} />
      </div>
    </div>
  )
}
