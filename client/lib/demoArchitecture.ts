export function buildDemoArchitectureState(
  requirements: string,
  options: { action?: string; architecture?: Record<string, any>; modification?: string } = {}
) {
  const q = requirements.toLowerCase()
  const isFood = q.includes('food') || q.includes('delivery') || q.includes('tracking')
  const isSaas = q.includes('saas') || q.includes('billing') || q.includes('multi-tenant')
  const isCollab = q.includes('collab') || q.includes('real-time') || q.includes('chat')

  const base = options.architecture && options.architecture.services?.length
    ? structuredClone(options.architecture)
    : isFood
    ? {
        project_name: 'SwiftBite Delivery Platform',
        project_summary:
          'Event-driven food delivery platform with sub-second courier location tracking, dynamic dispatch matching, and resilient payment processing.',
        functional_requirements: [
          'Customer catalog browsing, cart management, and checkout',
          'Real-time courier GPS ingestion and live WebSocket map streaming',
          'Automated order dispatch & ETA calculation engine',
          'Restaurant menu management and kitchen order queue',
        ],
        non_functional_requirements: [
          'Sub-200ms p95 API latency at 50k concurrent active orders',
          '99.95% availability for order placement and payment capture',
          'Horizontal auto-scaling during meal-time traffic spikes',
        ],
        constraints: [
          'Idempotent payment capture with strict ledger consistency',
          'Geospatial indexing for sub-50ms nearby courier queries',
        ],
        target_scale: 'high (50k+ concurrent orders)',
        architecture_style: 'event-driven-microservices',
        tech_stack_rationale:
          'Node.js/TypeScript for low-latency gateway and real-time WebSocket fanout, Go for high-throughput geospatial tracking, PostgreSQL for ACID order/payment transactions, Redis Geo for live courier positions, and Kafka for decoupled order lifecycle events.',
        api_gateway: {
          name: 'Edge API Gateway',
          type: 'Kong / Envoy',
          features: ['JWT Auth', 'Rate Limiting', 'WebSocket Proxy', 'TLS Termination'],
        },
        services: [
          {
            name: 'Order Service',
            responsibility: 'Manages order state machine (created, confirmed, preparing, picked_up, delivered) and publishes lifecycle events.',
            language: 'TypeScript',
            framework: 'NestJS',
            port: 4001,
            communication: ['REST', 'Kafka'],
            dependencies: ['Payment Service', 'Dispatch Service'],
          },
          {
            name: 'Tracking Service',
            responsibility: 'Ingests courier GPS telemetry at 2s intervals and fans out live ETA updates to clients over WebSockets.',
            language: 'Go',
            framework: 'Fiber',
            port: 4002,
            communication: ['WebSocket', 'gRPC'],
            dependencies: ['Dispatch Service'],
          },
          {
            name: 'Dispatch Service',
            responsibility: 'Matches active orders to optimal nearby couriers using geospatial queries and traffic-aware ETA scoring.',
            language: 'Go',
            framework: 'gRPC',
            port: 4003,
            communication: ['gRPC', 'Kafka'],
            dependencies: [],
          },
          {
            name: 'Payment Service',
            responsibility: 'Handles idempotent checkout authorization, merchant payouts, and Stripe webhook reconciliation.',
            language: 'TypeScript',
            framework: 'Fastify',
            port: 4004,
            communication: ['REST', 'Kafka'],
            dependencies: [],
          },
        ],
        databases: [
          {
            name: 'Orders & Ledger DB',
            engine: 'PostgreSQL 17',
            purpose: 'ACID storage for orders, line items, and idempotent payment transactions.',
            owned_by: 'Order Service',
            tables_or_collections: ['orders', 'order_items', 'payments', 'outbox_events'],
          },
          {
            name: 'Courier Geo Cache',
            engine: 'Redis Geo + Streams',
            purpose: 'In-memory geospatial courier index and real-time pub/sub fanout for map tracking.',
            owned_by: 'Tracking Service',
            tables_or_collections: ['courier:locations', 'order:eta_stream'],
          },
          {
            name: 'Payment Vault DB',
            engine: 'PostgreSQL 17',
            purpose: 'Isolated financial ledger, idempotency keys, and payout settlement records.',
            owned_by: 'Payment Service',
            tables_or_collections: ['charges', 'payouts', 'idempotency_keys'],
          },
        ],
        api_endpoints: [
          { method: 'POST', path: '/v1/orders', service: 'Order Service', description: 'Create a new delivery order' },
          { method: 'GET', path: '/v1/orders/:id/track', service: 'Tracking Service', description: 'Upgrade to WebSocket for live courier location' },
          { method: 'POST', path: '/v1/payments/charge', service: 'Payment Service', description: 'Idempotent order payment capture' },
        ],
        decisions: [
          {
            title: 'Transactional Outbox Pattern with Kafka',
            category: 'Reliability',
            rationale: 'Guarantees at-least-once event delivery between PostgreSQL order writes and downstream dispatch/notification consumers without distributed two-phase commits.',
            alternatives: ['Direct dual-writes to DB and Kafka (risks silent data drift on crash)', 'Synchronous REST chains across all services (tight coupling and cascading timeouts)'],
          },
          {
            title: 'Redis Geospatial Index for Live Courier Matching',
            category: 'Performance',
            rationale: 'GEOSEARCH queries execute in sub-millisecond time in memory, offloading high-frequency GPS writes from primary relational storage.',
            alternatives: ['PostGIS writes every 2 seconds per courier (excessive WAL churn)', 'Polling DynamoDB GSI (higher p99 tail latency)'],
          },
        ],
      }
    : isSaas
    ? {
        project_name: 'TenantFlow Multi-Tenant SaaS',
        project_summary:
          'B2B multi-tenant SaaS platform with strict row-level tenant isolation, metered Stripe billing, RBAC, and audit logging.',
        functional_requirements: [
          'Organization workspaces with RBAC, SSO, and magic invite codes',
          'Subscription plans, seat-based and usage-metered Stripe billing',
          'Tenant-isolated project data with automated quota enforcement',
          'Webhook delivery and immutable compliance audit trails',
        ],
        non_functional_requirements: [
          'Zero cross-tenant data leakage enforced via PostgreSQL RLS',
          '99.99% billing webhook durability with automatic retries',
          'Sub-100ms p95 authenticated API response time',
        ],
        constraints: [
          'SOC2-ready audit trail for every permission and billing mutation',
          'Zero-downtime schema migrations across tenants',
        ],
        target_scale: 'high (10k+ organizations)',
        architecture_style: 'modular-microservices',
        tech_stack_rationale:
          'TypeScript/Next.js frontend with Express/Fastify domain services, PostgreSQL Row-Level Security for rock-solid tenant isolation without per-tenant schema sprawl, Redis for entitlement caching, and ClickHouse/Postgres for usage metering.',
        api_gateway: {
          name: 'Tenant Edge Gateway',
          type: 'Envoy / Cloudflare',
          features: ['Tenant Resolution', 'JWT + OIDC Auth', 'Per-Plan Rate Limits'],
        },
        services: [
          {
            name: 'Identity & Tenant Service',
            responsibility: 'Manages organizations, SSO/OAuth sessions, RBAC policies, and signed tenant-scoped JWTs.',
            language: 'TypeScript',
            framework: 'NestJS',
            port: 4001,
            communication: ['REST', 'gRPC'],
            dependencies: [],
          },
          {
            name: 'Core Workspace Service',
            responsibility: 'Executes tenant business workflows with RLS context injection and quota checks.',
            language: 'TypeScript',
            framework: 'Fastify',
            port: 4002,
            communication: ['REST', 'Events'],
            dependencies: ['Identity & Tenant Service', 'Billing & Metering Service'],
          },
          {
            name: 'Billing & Metering Service',
            responsibility: 'Aggregates usage events, syncs Stripe subscriptions, and enforces plan entitlements.',
            language: 'TypeScript',
            framework: 'Express',
            port: 4003,
            communication: ['REST', 'Webhooks'],
            dependencies: [],
          },
        ],
        databases: [
          {
            name: 'Tenant Core DB',
            engine: 'PostgreSQL 17 (RLS)',
            purpose: 'Shared relational database with mandatory tenant_id Row-Level Security policies.',
            owned_by: 'Core Workspace Service',
            tables_or_collections: ['organizations', 'memberships', 'projects', 'audit_logs'],
          },
          {
            name: 'Entitlements Cache',
            engine: 'Redis 7',
            purpose: 'Low-latency cache for plan limits, feature flags, and sliding-window rate limits.',
            owned_by: 'Billing & Metering Service',
            tables_or_collections: ['tenant:entitlements', 'rate:limits'],
          },
        ],
        api_endpoints: [
          { method: 'POST', path: '/v1/orgs', service: 'Identity & Tenant Service', description: 'Provision a new tenant workspace' },
          { method: 'POST', path: '/v1/billing/checkout', service: 'Billing & Metering Service', description: 'Create Stripe subscription session' },
          { method: 'GET', path: '/v1/workspaces/projects', service: 'Core Workspace Service', description: 'List tenant-scoped projects' },
        ],
        decisions: [
          {
            title: 'PostgreSQL Row-Level Security (RLS) for Tenant Isolation',
            category: 'Security',
            rationale: 'Enforces tenant boundaries inside the database engine itself, preventing accidental cross-tenant queries while keeping operational overhead low compared to database-per-tenant.',
            alternatives: ['Separate database per tenant (expensive connection pooling & slow migrations)', 'Application-only WHERE clauses (high risk of accidental data leak)'],
          },
        ],
      }
    : {
        project_name: isCollab ? 'SyncCanvas Realtime Workspace' : 'Klaxon Cloud System',
        project_summary: `Scalable distributed system designed for: ${requirements.trim()}`,
        functional_requirements: [
          'Low-latency API layer with real-time client synchronization',
          'Authenticated multi-user workspace with role-based access control',
          'Background event processing pipeline for asynchronous workloads',
          'Observability, health checks, and structured audit logging',
        ],
        non_functional_requirements: [
          'Sub-150ms p95 API latency with horizontal stateless scaling',
          '99.95% uptime with graceful degradation and circuit breakers',
          'Zero-downtime rolling deployments via containerized services',
        ],
        constraints: [
          'Strict schema contracts between services',
          'Automated CI checks and reproducible Docker infrastructure',
        ],
        target_scale: 'medium-to-high',
        architecture_style: 'event-driven-microservices',
        tech_stack_rationale:
          'TypeScript services for rapid iteration and shared types, PostgreSQL for durable relational state, Redis for pub/sub & caching, and a dedicated worker service for async jobs.',
        api_gateway: {
          name: 'API Gateway',
          type: 'Kong / NGINX',
          features: ['Auth Verification', 'Rate Limiting', 'Request Routing', 'WebSocket Upgrade'],
        },
        services: [
          {
            name: 'Core API Service',
            responsibility: 'Handles domain business logic, validation, and transactional writes.',
            language: 'TypeScript',
            framework: 'Fastify',
            port: 4001,
            communication: ['REST', 'WebSocket'],
            dependencies: ['Auth Service', 'Event Worker Service'],
          },
          {
            name: 'Auth Service',
            responsibility: 'Issues JWTs, manages OAuth/SSO providers, and enforces RBAC.',
            language: 'TypeScript',
            framework: 'Express',
            port: 4002,
            communication: ['REST', 'gRPC'],
            dependencies: [],
          },
          {
            name: 'Event Worker Service',
            responsibility: 'Processes asynchronous notifications, webhooks, and background analytics.',
            language: 'Python',
            framework: 'FastAPI',
            port: 4003,
            communication: ['Events', 'REST'],
            dependencies: [],
          },
        ],
        databases: [
          {
            name: 'Primary Relational DB',
            engine: 'PostgreSQL 17',
            purpose: 'Transactional source of truth for users, workspaces, and domain entities.',
            owned_by: 'Core API Service',
            tables_or_collections: ['users', 'workspaces', 'entities', 'audit_events'],
          },
          {
            name: 'Realtime Pub/Sub & Cache',
            engine: 'Redis 7',
            purpose: 'Presence tracking, distributed locks, and cross-node WebSocket fanout.',
            owned_by: 'Event Worker Service',
            tables_or_collections: ['presence:*', 'events:stream'],
          },
        ],
        api_endpoints: [
          { method: 'POST', path: '/v1/auth/session', service: 'Auth Service', description: 'Authenticate and issue session token' },
          { method: 'GET', path: '/v1/workspace', service: 'Core API Service', description: 'Fetch workspace state' },
          { method: 'POST', path: '/v1/events', service: 'Event Worker Service', description: 'Dispatch asynchronous job' },
        ],
        decisions: [
          {
            title: 'Stateless API Tier + Redis Pub/Sub Fanout',
            category: 'Scalability',
            rationale: 'Allows horizontal autoscaling of API/WebSocket replicas without sticky-session bottlenecks.',
            alternatives: ['Single stateful monolith (hits vertical memory/socket ceilings)', 'Database polling (adds unnecessary load and latency)'],
          },
        ],
      }

  // Apply user modification if requested
  if (options.modification) {
    const mod = options.modification.trim()
    base.project_summary = `${base.project_summary}\n\nUpdated with revision: ${mod}`
    base.services = [
      ...(base.services || []),
      {
        name: 'Revision Extension Service',
        responsibility: `Dedicated service added to satisfy requested modification: ${mod}`,
        language: 'TypeScript',
        framework: 'Fastify',
        port: 4000 + (base.services?.length || 3) + 1,
        communication: ['REST', 'Events'],
        dependencies: base.services?.[0]?.name ? [base.services[0].name] : [],
      },
    ]
    base.decisions = [
      ...(base.decisions || []),
      {
        title: `Architecture Revision: ${mod.slice(0, 60)}`,
        category: 'Evolution',
        rationale: `Isolated the requested change ("${mod}") into a cleanly bounded component with explicit contracts to avoid regressing existing services.`,
        alternatives: ['Hardcoding changes directly into the API Gateway (violates separation of concerns)'],
      },
    ]
  }

  const blueprintLines = [
    `# ${base.project_name} — Architecture Blueprint`,
    '',
    `> ${base.project_summary}`,
    '',
    `## Architecture Style`,
    `- **Pattern:** \`${base.architecture_style}\``,
    `- **Target Scale:** ${base.target_scale}`,
    `- **Tech Stack Rationale:** ${base.tech_stack_rationale}`,
    '',
    `## Services (${base.services.length})`,
    ...base.services.map(
      (s: any) => `- **${s.name}** (${s.language} / ${s.framework}, port ${s.port}): ${s.responsibility}`
    ),
    '',
    `## Data Stores (${base.databases.length})`,
    ...base.databases.map(
      (d: any) => `- **${d.name}** (${d.engine}, owned by ${d.owned_by}): ${d.purpose}`
    ),
    '',
    `## Key Architectural Decisions`,
    ...base.decisions.map(
      (d: any) => `### ${d.title} (${d.category})\n${d.rationale}`
    ),
  ]

  base.user_requirements = requirements
  base.blueprint_markdown = blueprintLines.join('\n')

  if (options.action === 'scaffold') {
    const slug = base.project_name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    const scaffolded_files = [
      {
        path: 'docker-compose.yml',
        description: 'Local multi-service orchestration with PostgreSQL, Redis, and application containers.',
        content: `services:\n  postgres:\n    image: postgres:17-alpine\n    environment:\n      POSTGRES_DB: ${slug}\n      POSTGRES_USER: app\n      POSTGRES_PASSWORD: changeme\n    ports:\n      - "5432:5432"\n  redis:\n    image: redis:7-alpine\n    ports:\n      - "6379:6379"\n${base.services
          .map(
            (s: any) =>
              `  ${s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}:\n    build: ./services/${s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}\n    ports:\n      - "${s.port}:${s.port}"\n`
          )
          .join('')}`,
      },
      {
        path: 'README.md',
        description: 'Project overview, service topology, and quickstart commands.',
        content: `# ${base.project_name}\n\n${base.project_summary}\n\n## Quickstart\n\`\`\`bash\ndocker compose up --build\n\`\`\`\n`,
      },
      ...base.services.flatMap((s: any) => {
        const dir = `services/${s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
        return [
          {
            path: `${dir}/Dockerfile`,
            description: `Container image definition for ${s.name} (${s.language}/${s.framework}).`,
            content: `FROM node:22-alpine\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci --omit=dev\nCOPY . .\nEXPOSE ${s.port}\nCMD ["npm", "start"]\n`,
          },
          {
            path: `${dir}/src/index.ts`,
            description: `Entrypoint and health endpoint for ${s.name}.`,
            content: `import express from 'express';\n\nconst app = express();\napp.use(express.json());\n\napp.get('/health', (_req, res) => {\n  res.json({ service: '${s.name}', status: 'ok' });\n});\n\nconst PORT = process.env.PORT || ${s.port};\napp.listen(PORT, () => console.log('${s.name} listening on', PORT));\n`,
          },
        ]
      }),
      {
        path: 'infra/gateway/nginx.conf',
        description: `Reverse proxy and routing configuration for ${base.api_gateway?.name || 'API Gateway'}.`,
        content: `events {}\nhttp {\n  server {\n    listen 80;\n    location /health { return 200 'ok'; }\n  }\n}\n`,
      },
    ]
    base.scaffolded_files = scaffolded_files
    base.scaffold_summary = `Generated ${scaffolded_files.length} production-ready starter files across ${base.services.length} services.`
  }

  return base
}
