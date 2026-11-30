# Task Checklist — CLAUDE GUIDE

## Active Sprint
- [x] Research official Claude Code docs (`code.claude.com/docs/_llms/ru.txt`, 221 pages) & design RAG architecture
- [x] Scaffold Next.js 16 + TypeScript + Tailwind v4 + Vitest project
- [x] Download and chunk all 221 official Russian Claude Code docs into `knowledge/` collections (`basics-faq`, `claude-code`, `skills-plugins`, `mcp-agents`, `config-admin`)
- [x] Implement `RagStorageAdapter` (Local SQLite FTS5 + Float32 Vector Store in `data/claude-guide.db` + Neon Postgres Drizzle adapter in `src/db/`)
- [x] Implement `@google/genai` client, Prompt Injection 3-layer guard, Hybrid RRF Retriever, Confidence Gate, and Grounded Generator
- [x] Implement API routes (`/api/health`, `/api/chat`, `/api/sessions`, `/api/docs/*`, `/api/knowledge/*`, `/api/evals/run`)
- [x] Build Linear + Claude Dual Theme UI (`/`, `/docs`, `/knowledge`, `/evals`) with Framer Motion
- [x] Write & pass Vitest unit/integration tests (5/5 files, 12/12 tests), ESLint (0 errors), and Next.js production build
- [x] Verify live Gemini API RAG chat streaming, `[S#]` citations, RAG Inspector Drawer, and 8/8 hallucination + Prompt Injection evals end-to-end
- [x] Provision & deploy Neon services (`postgres`, `object-storage`, `functions`) via `neon.ts` (`gentle-sea-68397142`, branch `production`), migrate 221 pages / 10,633 chunks / 473 vectors (`npm run db:migrate-from-local`), and verify `rag:eval` (8/8) + `/api/health?deep=1`
- [ ] Optional follow-up: embed remaining non-priority pages (`npm run rag:sync -- --skip-fetch`)
