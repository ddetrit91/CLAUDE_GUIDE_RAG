# Project State — CLAUDE GUIDE

- **Current Phase:** Neon Deployed & Verified (`http://localhost:3000` + Neon `gentle-sea-68397142` / `production`)
- **Storage Driver:** `neon` (`STORAGE_DRIVER=neon` in `.env.local`; Neon Postgres `pgvector` + `tsvector`, Neon Object Storage `uploads`, Neon Function `rag` deployed via `neon.ts`; local `node:sqlite` fallback preserved)
- **Docs Corpus:** 221 official Russian Markdown pages downloaded into 5 folders under `knowledge/` (`10,633` chunks indexed in `tsvector`; `473` 1536-dim vector embeddings generated for core priority pages; remaining pages embed incrementally via `npm run rag:sync -- --skip-fetch`)
- **Verification:** `npm run lint` (0 errors), `npm test` (5/5 files, 12/12 passed), `npm run rag:eval` (8/8 passed against Neon), `npm run build` (0 errors), Neon Function & Object Storage verified, and `/api/health?deep=1` verified
