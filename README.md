# ⚡ Klaxon

**AI Engineering Intelligence Platform** — turn codebases into a living knowledge graph, analyze architectural blast radius before breaking changes ship, ask citation-backed questions about your code, and generate interactive system architectures & project scaffolds from plain-English requirements.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-klaxon--dun.vercel.app-6366F1?style=for-the-badge)](https://klaxon-dun.vercel.app)
[![Dashboard](https://img.shields.io/badge/Open%20Dashboard-Direct%20Access-10B981?style=for-the-badge)](https://klaxon-dun.vercel.app/dashboard)

---

## Live Links

| Workspace | Live URL |
| --- | --- |
| **Landing Page** | https://klaxon-dun.vercel.app |
| **Dashboard Overview** | https://klaxon-dun.vercel.app/dashboard |
| **Architecture Agent** | https://klaxon-dun.vercel.app/dashboard/architect |
| **Living Knowledge Graph** | https://klaxon-dun.vercel.app/dashboard/knowledge-graph |
| **What-If Impact Analyzer** | https://klaxon-dun.vercel.app/dashboard/what-if |
| **Codebase Intelligence Q&A** | https://klaxon-dun.vercel.app/dashboard/search |
| **Onboarding Paths** | https://klaxon-dun.vercel.app/dashboard/onboarding |

---

## Key Capabilities

* **Architecture Design Agent** — Multi-stage **LangGraph** pipeline (`analyze_requirements` → `design_architecture` → `generate_blueprint` → `scaffold_infrastructure` → optional `create_pr`) with real-time **SSE streaming**, interactive ReactFlow system diagrams, iterative modification, Markdown blueprint export, and downloadable `.zip` scaffolds.
* **Living Knowledge Graph** — Parses source repositories via **Tree-sitter** ASTs into **Neo4j** (`Repository` → `File` → `Chunk` → `Concept`), rendered in an interactive filterable graph canvas with service health telemetry and drill-down drawers.
* **Hybrid Codebase Q&A** — Combines **Twin Embeddings** in PostgreSQL `pgvector` (separate vector indexes for raw source code and natural-language summaries) with Neo4j graph expansion and Cypher keyword fallback to return answers with file citations and code snippets.
* **What-If Impact Analyzer** — Predicts direct and transitive blast radius, affected API clients, before/after schema diffs, migration complexity scores, and mitigation checklists before a breaking change is merged.
* **Role-Based Onboarding & Engineering Governance** — Generates tailored onboarding learning paths and starter tasks from the knowledge graph, alongside CI Enforcer, Doc Generator, Architecture Timeline, Market Analyzer, and Self-Healer workspaces.

---

## System Architecture

```mermaid
flowchart LR
    Browser["Browser / User"] --> Web["Next.js 15 Frontend (Vercel)\nApp Router · ReactFlow · SSE Proxy"]
    Web --> API["Express 5 API (Railway)\nAuth · RBAC · Projects · AES-256-GCM"]
    Web --> Agent["Python Flask Agent (Railway)\nLangGraph · Tree-sitter · Hybrid RAG"]
    API --> Agent
    API --> PG[("PostgreSQL 17 + pgvector\nRelational Data & Twin Vectors")]
    Agent --> PG
    Agent --> Neo4j[("Neo4j 5 (Bolt)\nCode Knowledge Graph")]
    Agent --> OpenRouter["OpenRouter API\nChat LLMs & gte-base Embeddings"]
```

### How It Works Under the Hood

1. **AST Ingestion & Dual Storage**
   * `agent/scripts/ingest_repo.py` parses supported source files with **Tree-sitter**, summarizes each function/class, embeds both raw code and summaries (`thenlper/gte-base`, 768 dims) into **PostgreSQL + pgvector** (`kachow_code_v2` & `kachow_summaries_v2`), and writes structural relationships into **Neo4j** using deterministic `UUID5` keys.
2. **Hybrid Retrieval (`HybridRetriever`)**
   * Executes parallel vector searches across both the summary and raw-code stores (`asyncio.gather`), boosts overlapping matches, falls back to Neo4j Cypher keyword search if vector recall is empty, and expands context via graph traversal.
3. **Stateful Architecture Generation (`LangGraph` + SSE)**
   * Runs a typed `StateGraph` (`ArchitecturePipelineState`) with conditional error routing on a background asyncio event loop and streams stage-by-stage progress over **Server-Sent Events** with 15s keep-alive heartbeats.
4. **Security & Access Control**
   * GitHub OAuth (`passport-github2`) + team join codes + HTTP-only JWT cookies (`24h`), RBAC (`admin` / `engineer` / `viewer`), **AES-256-GCM** encryption at rest for stored GitHub PATs, and constant-time HMAC-SHA256 verification (`X-Hub-Signature-256`) for GitHub webhooks.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, ReactFlow (`@xyflow/react`), Framer Motion, Recharts, Zustand |
| **Backend API** | Node.js 22, Express 5, `pg`, Passport (`passport-github2`), `jsonwebtoken`, Node `crypto` (AES-256-GCM) |
| **AI Agent** | Python 3.12, Flask (`flask[async]`), LangGraph, LangChain Postgres (`psycopg` v3 async), OpenAI SDK (OpenRouter), Tree-sitter, Neo4j async Bolt driver, PyGithub |
| **Databases** | PostgreSQL 17 + `pgvector`, Neo4j 5 Community |
| **Deployment** | Vercel (Next.js frontend), Railway (API, Agent, PostgreSQL, Neo4j), plus optional [AWS EC2 deployment](deploy/aws/README.md) |

---

## Repository Structure

```text
.
├── client/                 # Next.js 15 frontend (App Router, dashboard UI, BFF API routes)
├── server/                 # Express 5 REST API (auth, orgs, projects, onboarding, DB schemas)
│   └── database/           # schema.sql & vector.sql (pgcrypto + pgvector)
├── agent/                  # Python AI agent (LangGraph pipelines, Tree-sitter, Neo4j, pgvector)
│   ├── agents/             # Modular LangGraph nodes (analyze, design, blueprint, scaffold, PR)
│   ├── core/               # LLM client, HybridRetriever, Neo4jClient, TwinVectorStore, services
│   ├── pipelines/          # Compiled LangGraph StateGraph workflows
│   └── scripts/            # Repository ingestion CLI (ingest_repo.py)
├── deploy/aws/             # CloudFormation, Docker Compose, Nginx & Certbot AWS EC2 deploy kit
├── scripts/                # Local dev orchestrator & environment bootstrap scripts
└── docker-compose.yml      # Local PostgreSQL (pgvector) & Neo4j services
```

---

## Local Development Setup

### Prerequisites
* **Node.js 20+**, **Python 3.12**, **uv**, and **Docker Compose**

### Quickstart

```sh
npm run setup:env
npm install --prefix server
npm install --prefix client
uv venv --python 3.12 agent/.venv
uv pip install --python agent/.venv/bin/python -r agent/requirements.txt
npm run db:up
npm run dev
```

Open `http://localhost:3000/dashboard` (or `http://localhost:3000/setup` for workspace setup). Database schemas and `pgvector` initialize automatically on first start. Use `npm run db:stop` to stop containers while preserving `.local/` data.

### Optional Credentials (for Live LLM & GitHub OAuth)

1. **OpenRouter (`agent/.env`):** Set `OPENROUTER_API` with access to the configured chat model (default `nvidia/nemotron-3.5-super-vl:free` with automatic free fallbacks) and `thenlper/gte-base` embeddings.
2. **GitHub OAuth (`server/.env`):** Create a [GitHub OAuth app](https://github.com/settings/applications/new) with homepage `http://localhost:3000` and callback `http://localhost:5555/auth/github/callback`, then set `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`.
3. **Repository Ingestion (`agent/.env`):** Set `GITHUB_TOKEN`, `GITHUB_REPO=owner/repo`, and `GITHUB_BRANCH`, then run:

```sh
agent/.venv/bin/python agent/scripts/ingest_repo.py
```

### Local Service Addresses

| Service | Address |
| --- | --- |
| Frontend | `http://localhost:3000` |
| Express API Health | `http://localhost:5555/health` |
| Python Agent Health | `http://localhost:8000/api/v1/health` |
| Neo4j Browser | `http://localhost:7474` |
| PostgreSQL | `localhost:5433` |

---

## Deployment

* **Vercel + Railway (Current Production Setup):**
  * `client/` is deployed on **Vercel** with `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SERVER_URL`, `NEXT_PUBLIC_AGENT_URL`, `KLAXON_API_URL`, and `AGENT_API_URL` pointing to the Railway services.
  * `server/`, `agent/`, `pgvector/pgvector:pg17`, and `neo4j:5-community` run on **Railway** over internal private networking (`*.railway.internal`).
* **Self-Hosted AWS EC2:** See [deploy/aws/README.md](deploy/aws/README.md) for the CloudFormation + Docker Compose + Nginx + Certbot workflow.
