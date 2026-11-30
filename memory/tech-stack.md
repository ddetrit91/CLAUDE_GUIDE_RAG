# Tech Stack — CLAUDE GUIDE

- **Framework:** Next.js 16 (App Router, TypeScript)
- **React:** React 19
- **Styling & UI:** Tailwind CSS v4, Framer Motion, Lucide React, React Markdown (`remark-gfm`)
- **Typography:** Inter (Latin + Cyrillic) & JetBrains Mono (Latin + Cyrillic)
- **AI / RAG SDK:** Google GenAI (`@google/genai`)
  - Embeddings: `gemini-embedding-001` (`outputDimensionality: 1536`, `RETRIEVAL_DOCUMENT` / `RETRIEVAL_QUERY`)
  - Grounded Chat LLM: `gemini-2.5-flash` (`temperature: 0.1`, SSE streaming)
- **Primary Cloud Storage (`STORAGE_DRIVER=neon`):** Neon Postgres (`pg` + `@neondatabase/serverless` / `drizzle-orm` + `pgvector` + `tsvector` Hybrid RRF) on project `gentle-sea-68397142` (`production` branch)
- **Neon Services (`neon.ts`):** Neon Functions (`functions/rag.ts`, Hono) & Neon Object Storage (`uploads` bucket via `@aws-sdk/client-s3`)
- **Local Fallback Storage (`STORAGE_DRIVER=local`):** Node 24 built-in `node:sqlite` (`data/claude-guide.db`) with SQLite FTS5 (`bm25()`) + Float32 Vector Store + Reciprocal Rank Fusion (RRF)
- **Testing:** Vitest 5 (`npm test`), `tsx` CLI evaluation & sync runners
