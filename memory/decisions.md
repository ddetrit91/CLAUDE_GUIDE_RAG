# Architectural Decision Records (ADRs)

## ADR-001: Official Russian Documentation Corpus (`_llms/ru.txt`) + Local Structured Collections
- **Decision:** Ingest all 221 Russian Markdown pages from `https://code.claude.com/docs/_llms/ru.txt` into 5 local thematic folders under `knowledge/` (`basics-faq`, `claude-code`, `skills-plugins`, `mcp-agents`, `config-admin`), plus a single unified vector/FTS index tagged with `collection`.
- **Rationale:** Matches user preference for Russian documentation while enabling both cross-cutting full-corpus RAG and filtered collection browsing without losing cross-topic answers.

## ADR-002: Local-First Storage Adapter (`node:sqlite` FTS5 + Float32 Vectors) with Ready Neon Migration Path
- **Decision:** Implement `RagStorageAdapter` with `STORAGE_DRIVER=local` (`node:sqlite` in `data/claude-guide.db`) as active default and `STORAGE_DRIVER=neon` (Neon Postgres + `pgvector` + `tsvector`) ready for cloud migration via `npm run db:push-neon`.
- **Rationale:** Local machine lacks PostgreSQL and Docker. Node 24's built-in `node:sqlite` provides FTS5 BM25 and fast in-process Float32 cosine similarity (<5 ms for ~2k chunks) with zero native C++ build friction on Windows, while preserving full parity with Neon Postgres.

## ADR-003: Google Gemini API (`gemini-embedding-001` + `gemini-2.5-flash`)
- **Decision:** Use `@google/genai` with `gemini-embedding-001` (MRL 1536 dims) and `gemini-2.5-flash` via a single `GEMINI_API_KEY`.
- **Rationale:** Requested by user; supports Cyrillic + English technical identifiers seamlessly in one embedding space and allows fast low-temperature streaming.

## ADR-004: Hybrid Retrieval (Vector + BM25) + Confidence Gate + 3-Layer Prompt Injection Defense
- **Decision:** Combine cosine vector search and BM25 keyword search via RRF (`k=60`), enforce a minimum relevance threshold before generation, isolate retrieved passages and user prompts with XML boundaries, and check inputs/outputs for injection or leakage.
- **Rationale:** Exact CLI commands (`/compact`, `--resume`, `PreToolUse`) require BM25 precision alongside semantic embeddings; Confidence Gate + strict Grounding Contract prevent hallucinations on tricky traps.

## ADR-005: Dual Theme (Dark Linear + Claude Default + Light Toggle)
- **Decision:** Default to Linear-style deep obsidian (`#0B0C0F`) with Claude ember orange (`#EA6C3A`) accents and provide a clean toggle to warm alabaster light mode (`#FAF9F6`) persisted in `localStorage`.
- **Rationale:** Satisfies user visual brief and Global Rule #2 (Dual Theme option).
