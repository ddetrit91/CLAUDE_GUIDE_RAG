# Project Sitemap & Route Registry — CLAUDE GUIDE

## Frontend Routes

| Route | File Path | Access | Description |
| --- | --- | --- | --- |
| `/` | `src/app/page.tsx` | Public | Main AI Consultant Chat with session history, audience selector (`auto`/`beginner`/`pro`), collection filter, streaming grounded responses, `[S#]` citations, and RAG Inspector Drawer |
| `/docs` | `src/app/docs/page.tsx` | Public | Hybrid semantic + keyword documentation search & reader across the 5 Claude Code collections (`221` official Russian pages) |
| `/knowledge` | `src/app/knowledge/page.tsx` | Public | Knowledge Base status, collection breakdown, live incremental sync from `code.claude.com/docs/_llms/ru.txt`, sync run logs, and Neon migration status |
| `/evals` | `src/app/evals/page.tsx` | Public | Evaluation & Guardrails Lab: interactive runner for the 5 tricky hallucination tests and 3 Prompt Injection attacks + live security event log |

## Backend API Routes

| Endpoint | Methods | File Path | Purpose |
| --- | --- | --- | --- |
| `/api/health` | `GET` | `src/app/api/health/route.ts` | Health check: storage driver (`local` / `neon`), page/chunk counts, embedding readiness, `GEMINI_API_KEY` status |
| `/api/chat` | `POST` | `src/app/api/chat/route.ts` | Full RAG execution with SSE streaming (`stage`, `sources`, `meta`, `delta`, `done`) |
| `/api/sessions` | `GET`, `POST` | `src/app/api/sessions/route.ts` | List workspace chat sessions and create new session |
| `/api/sessions/[id]` | `GET`, `PATCH`, `DELETE` | `src/app/api/sessions/[id]/route.ts` | Read session messages with RAG sources/telemetry, rename/update mode, or delete session |
| `/api/sessions/[id]/export` | `POST` | `src/app/api/sessions/[id]/export/route.ts` | Export chat transcript to Markdown, upload to Neon Object Storage bucket `uploads`, and return presigned URL |
| `/api/docs/search` | `GET` | `src/app/api/docs/search/route.ts` | Hybrid or keyword search across indexed documentation chunks with collection filter |
| `/api/docs/[...slug]` | `GET` | `src/app/api/docs/[...slug]/route.ts` | Fetch single local/stored documentation page content and its chunks (supports nested slugs) |
| `/api/knowledge/status` | `GET` | `src/app/api/knowledge/status/route.ts` | Return collection stats, `sync_runs` history, and recent `security_events` |
| `/api/knowledge/sync` | `POST` | `src/app/api/knowledge/sync/route.ts` | Trigger incremental or full documentation download & embedding sync with SSE progress stream |
| `/api/knowledge/archive` | `GET`, `POST` | `src/app/api/knowledge/archive/route.ts` | List or upload manifest snapshots to Neon Object Storage (`uploads` bucket) and return presigned URL |
| `/api/evals/run` | `GET`, `POST` | `src/app/api/evals/run/route.ts` | Fetch eval suite definitions/latest runs (`GET`) or execute the 5 hallucination + 3 Prompt Injection tests live (`POST`) |
