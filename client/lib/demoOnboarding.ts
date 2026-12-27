export interface DemoModule {
  id: string
  title: string
  description: string
  type: 'architecture' | 'service' | 'code' | 'decision' | 'operations'
  estimated_minutes: number
  content: string
  key_takeaways: string[]
  linked_graph_nodes: string[]
  completed?: boolean
}

export interface DemoStarterTask {
  id: string
  title: string
  description: string
  difficulty: 'easy' | 'medium' | 'hard'
  linked_nodes: string[]
  hints: string[]
  status: 'pending' | 'in_progress' | 'completed'
}

export interface DemoLearningPath {
  id: string
  role: string
  title: string
  description: string
  modules: DemoModule[]
  tasks: DemoStarterTask[]
  status: 'active' | 'completed'
  progress_pct: number
  created_at: string
  estimated_total_minutes: number
}

const STORAGE_KEY = 'klaxon_demo_onboarding_paths_v1'

export function createDemoPathForRole(role: string): DemoLearningPath {
  const now = new Date().toISOString()
  const id = `demo-${role}-${Date.now()}`

  const templates: Record<string, Omit<DemoLearningPath, 'id' | 'created_at' | 'status' | 'progress_pct'>> = {
    backend_engineer: {
      role: 'backend_engineer',
      title: 'Backend Engineer — Core Services & Data Graph',
      description: 'Master the Express API, Python Architecture Agent, PostgreSQL/pgvector schema, and Neo4j Knowledge Graph.',
      estimated_total_minutes: 95,
      modules: [
        {
          id: 'mod-be-1',
          title: 'System Topology & Request Flow',
          description: 'Trace how requests flow from Next.js API routes through Express to the Python LangGraph agent and databases.',
          type: 'architecture',
          estimated_minutes: 20,
          content:
            'Klaxon splits responsibilities cleanly across three runtime tiers:\n\n1. Next.js frontend proxies authenticated API requests and streams SSE events.\n2. Express API (server/server.js) owns authentication, RBAC, org setup, projects, and PostgreSQL persistence.\n3. Python Flask Agent (agent/server.py) runs LangGraph architecture pipelines, Tree-sitter AST parsing, Neo4j graph traversals, and pgvector similarity search.',
          key_takeaways: [
            'Express uses cookie-based JWT auth with AES-256-GCM encrypted repository tokens',
            'Long-running LLM calls use Server-Sent Events (SSE) with 600s timeouts',
            'PostgreSQL stores both relational tables and 768-dim pgvector code embeddings',
          ],
          linked_graph_nodes: ['API Gateway', 'Express API', 'Python Agent', 'PostgreSQL', 'Neo4j'],
          completed: true,
        },
        {
          id: 'mod-be-2',
          title: 'Hybrid Retrieval (Neo4j + pgvector)',
          description: 'Learn how TwinVectorStore and Neo4jClient combine semantic search with structural dependency traversal.',
          type: 'code',
          estimated_minutes: 30,
          content:
            'Every ingested source file is chunked with Tree-sitter and indexed twice in PostgreSQL (`kachow_code_v2` for raw code, `kachow_summaries_v2` for natural-language summaries). In parallel, Neo4j stores `Repository -> File -> Chunk -> Concept` relationships so impact analysis can trace blast radius across services.',
          key_takeaways: [
            'Deterministic UUID5 keys keep Neo4j nodes and pgvector rows synchronized',
            'Impact analysis merges vector recall with multi-hop Cypher graph traversal',
          ],
          linked_graph_nodes: ['Neo4jClient', 'TwinVectorStore', 'HybridRetriever'],
          completed: false,
        },
        {
          id: 'mod-be-3',
          title: 'Auth, Encryption & Multi-Org Guardrails',
          description: 'Understand GitHub OAuth, join-code validation, and token encryption in server/utils/encryption.js.',
          type: 'decision',
          estimated_minutes: 25,
          content:
            'All GitHub personal access tokens are encrypted at rest with AES-256-GCM before being written to PostgreSQL. Returning engineers authenticate via GitHub OAuth or a team join code validated against the configured org.',
          key_takeaways: [
            'Never log decrypted tokens or rotate ENCRYPTION_KEY without migrating stored secrets',
            'RBAC distinguishes admin, engineer, and viewer roles via kachow_role',
          ],
          linked_graph_nodes: ['Auth Service', 'EncryptionUtil', 'OrgSetup'],
          completed: false,
        },
        {
          id: 'mod-be-4',
          title: 'Production Health Checks & Deployment',
          description: 'Monitor Railway services, verify Bolt/Postgres connectivity, and triage runtime logs.',
          type: 'operations',
          estimated_minutes: 20,
          content:
            'Each service exposes a dedicated health endpoint (`/health` on Express, `/api/v1/health` on the Python Agent). Internal traffic runs over IPv6 private networking (`*.railway.internal`).',
          key_takeaways: [
            'Verify schema.sql and vector.sql are applied before serving traffic',
            'Always bind listeners to dual-stack `::` on container platforms',
          ],
          linked_graph_nodes: ['HealthService', 'Railway Private Mesh'],
          completed: false,
        },
      ],
      tasks: [
        {
          id: 'task-be-1',
          title: 'Explore the Payment → Order blast radius in What-If Analyzer',
          description: 'Run a deprecation scenario on /v1/payments/charge and trace both direct and transitive callers.',
          difficulty: 'easy',
          linked_nodes: ['Payment Service', 'Checkout Service', 'Order Service'],
          hints: [
            'Open /dashboard/what-if and select the first suggested scenario',
            'Inspect the schema diff and mitigation checklist at the bottom of the report',
          ],
          status: 'pending',
        },
        {
          id: 'task-be-2',
          title: 'Generate and scaffold a microservice architecture',
          description: 'Use the Architecture Agent to design a service, modify it with a new requirement, and download the scaffold ZIP.',
          difficulty: 'medium',
          linked_nodes: ['ArchitectPipeline', 'ScaffoldArchive'],
          hints: [
            'Click Design Architecture first, then inspect individual nodes in the interactive diagram',
            'Use Modify Architecture before clicking Scaffold This Project',
          ],
          status: 'pending',
        },
      ],
    },
    frontend_developer: {
      role: 'frontend_developer',
      title: 'Frontend Developer — Next.js App Router & Interactive Graphs',
      description: 'Get up to speed on Klaxon’s Next.js 15 App Router pages, ReactFlow canvases, SSE streaming UI, and design system.',
      estimated_total_minutes: 75,
      modules: [
        {
          id: 'mod-fe-1',
          title: 'AppShell, Navigation & Command Palette',
          description: 'Learn how Sidebar, TopBar, and ⌘K CommandPalette coordinate via Zustand state.',
          type: 'architecture',
          estimated_minutes: 20,
          content:
            'All dashboard routes share `AppShell` (`client/components/shell/AppShell.tsx`), which manages the collapsible sidebar, top navigation breadcrumbs, and global keyboard-driven Command Palette.',
          key_takeaways: [
            'Zustand store (`lib/useAppStore.ts`) tracks sidebar expansion and command palette visibility',
            'Dark engineering theme tokens live in `app/globals.css`',
          ],
          linked_graph_nodes: ['AppShell', 'Sidebar', 'CommandPalette'],
          completed: true,
        },
        {
          id: 'mod-fe-2',
          title: 'ReactFlow Diagrams & Knowledge Graph',
          description: 'Understand custom node types (`ServiceNode`, `GatewayNode`, `DatabaseNode`) and filter panels.',
          type: 'code',
          estimated_minutes: 30,
          content:
            'Both the Knowledge Graph (`/dashboard/knowledge-graph`) and Architecture Agent (`/dashboard/architect`) use `@xyflow/react` with custom styled nodes, animated async edges, spotlight focus, and fullscreen inspection dialogs.',
          key_takeaways: [
            'Always guard external graph payloads before accessing `.nodes.length`',
            'Use `fitView` and memoized node builders to prevent layout thrashing',
          ],
          linked_graph_nodes: ['GraphView', 'ArchitectureDiagram'],
          completed: false,
        },
        {
          id: 'mod-fe-3',
          title: 'Streaming SSE Responses in Next.js Route Handlers',
          description: 'See how `/api/architect` pipes chunked Server-Sent Events straight to React state.',
          type: 'service',
          estimated_minutes: 25,
          content:
            'Next.js route handlers act as a secure BFF proxy to the Express API and Python Agent, preserving streaming headers (`text/event-stream`, `X-Accel-Buffering: no`) so progress updates render live.',
          key_takeaways: [
            'Keep backend URLs in server-only env vars (`KLAXON_API_URL`, `AGENT_API_URL`) where possible',
            'Handle partial SSE frames across chunk boundaries with a line buffer',
          ],
          linked_graph_nodes: ['/api/architect', 'ArchitectInterface'],
          completed: false,
        },
      ],
      tasks: [
        {
          id: 'task-fe-1',
          title: 'Inspect Service Health & Filter Nodes in Knowledge Graph',
          description: 'Filter the graph by team and health status, then open the Service Detail Drawer for Payment Service.',
          difficulty: 'easy',
          linked_nodes: ['KnowledgeGraphPage', 'ServiceDetailDrawer'],
          hints: [
            'Click the Filters button in the top-left of the graph canvas',
            'Double-click any node to jump straight to its row in the Health Dashboard',
          ],
          status: 'pending',
        },
      ],
    },
    sre: {
      role: 'sre',
      title: 'SRE — Reliability, Blast Radius & Self-Healing',
      description: 'Learn incident replay, CI drift enforcement, health monitoring, and automated remediation patches.',
      estimated_total_minutes: 80,
      modules: [
        {
          id: 'mod-sre-1',
          title: 'Blast Radius Forecasting with What-If Analyzer',
          description: 'Predict direct and transitive failures before shipping breaking API or schema changes.',
          type: 'operations',
          estimated_minutes: 25,
          content:
            'Before approving high-risk PRs or deprecations, run the change through `/dashboard/what-if` to map synchronous gRPC/REST failure paths and downstream Kafka consumers.',
          key_takeaways: [
            'Synchronous checkout dependencies require versioned shims before deprecation',
            'Track Sunset headers and mobile client adoption windows',
          ],
          linked_graph_nodes: ['WhatIfPage', 'ImpactService'],
          completed: false,
        },
        {
          id: 'mod-sre-2',
          title: 'CI Enforcer & Self-Healer Guardrails',
          description: 'Enforce documentation coverage and review AI-generated resilience patches.',
          type: 'service',
          estimated_minutes: 30,
          content:
            'CI Enforcer gates PRs that introduce undocumented endpoints or deviate from registered ADRs. Self-Healer continuously flags missing retry policies, timeouts, and circuit breakers.',
          key_takeaways: [
            'Review blocked PR violations in `/dashboard/ci-enforcer`',
            'Approve or inspect retry/caching patches in `/dashboard/self-healer`',
          ],
          linked_graph_nodes: ['CIEnforcer', 'SelfHealer'],
          completed: false,
        },
        {
          id: 'mod-sre-3',
          title: 'Architecture Timeline & Incident Replay',
          description: 'Scrub system evolution and inspect historical architecture snapshots.',
          type: 'architecture',
          estimated_minutes: 25,
          content:
            'Use `/dashboard/timeline` to compare service topology across releases and identify which commit introduced drift or degraded documentation coverage.',
          key_takeaways: [
            'Correlate spikes in drift with major service splits',
          ],
          linked_graph_nodes: ['TimelinePage'],
          completed: false,
        },
      ],
      tasks: [
        {
          id: 'task-sre-1',
          title: 'Review the 4 pending Self-Healer resilience patches',
          description: 'Open Self-Healer and inspect the proposed retry and caching patches for Payment Service.',
          difficulty: 'easy',
          linked_nodes: ['SelfHealer', 'Payment Service'],
          hints: ['Navigate to /dashboard/self-healer from the sidebar'],
          status: 'pending',
        },
      ],
    },
  }

  const fallbackTemplate = templates[role] || {
    role,
    title: `${role.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())} — Codebase Onboarding`,
    description: `Tailored engineering onboarding journey for ${role.replace(/_/g, ' ')} built from the system knowledge graph.`,
    estimated_total_minutes: 70,
    modules: templates.backend_engineer.modules.slice(0, 3).map((m, i) => ({
      ...m,
      id: `mod-${role}-${i + 1}`,
      completed: i === 0,
    })),
    tasks: templates.backend_engineer.tasks.map((t, i) => ({
      ...t,
      id: `task-${role}-${i + 1}`,
    })),
  }

  const completed = fallbackTemplate.modules.filter((m) => m.completed).length
  const progress_pct = Math.round((completed / fallbackTemplate.modules.length) * 100)

  return {
    ...fallbackTemplate,
    id,
    created_at: now,
    status: progress_pct === 100 ? 'completed' : 'active',
    progress_pct,
  }
}

export function loadDemoPaths(): DemoLearningPath[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch {
    // ignore storage errors
  }
  const seeded = [
    createDemoPathForRole('backend_engineer'),
    createDemoPathForRole('frontend_developer'),
  ]
  seeded[0].id = 'demo-backend-default'
  seeded[1].id = 'demo-frontend-default'
  saveDemoPaths(seeded)
  return seeded
}

export function saveDemoPaths(paths: DemoLearningPath[]) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(paths))
  } catch {
    // ignore storage errors
  }
}
