import { timingSafeEqual } from "node:crypto";
import { attachDatabasePool, waitUntil } from "@neon/functions";
import { Hono } from "hono";
import { Pool } from "pg";

const originSecret = process.env.ORIGIN_SECRET;
if (!originSecret) {
  throw new Error("ORIGIN_SECRET is required");
}
const expectedSecret = Buffer.from(originSecret);

function hasValidOriginSecret(headerValue: string | undefined): boolean {
  if (!headerValue) return false;
  const provided = Buffer.from(headerValue);
  if (provided.byteLength !== expectedSecret.byteLength) return false;
  return timingSafeEqual(provided, expectedSecret);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
  ssl: process.env.DATABASE_URL?.includes("localhost")
    ? undefined
    : { rejectUnauthorized: false },
});
attachDatabasePool(pool);

const app = new Hono();

// Authenticate every caller via constant-time X-Secret check before touching Postgres
app.use("*", async (c, next) => {
  if (!hasValidOriginSecret(c.req.header("x-secret"))) {
    return c.json({ ok: false, error: "Unauthorized" }, 401);
  }
  await next();
});

app.get("/", (c) =>
  c.json({
    ok: true,
    service: "claude-guide-rag-function",
    branch: process.env.NEON_BRANCH ?? "unknown",
  }),
);

app.get("/health", async (c) => {
  try {
    const res = await pool.query(`
      SELECT
        (SELECT COUNT(*)::int FROM doc_pages) AS "pages",
        (SELECT COUNT(*)::int FROM doc_chunks) AS "chunks",
        (SELECT COUNT(*)::int FROM doc_chunks WHERE embedding IS NOT NULL) AS "embeddedChunks",
        (SELECT COUNT(*)::int FROM security_events) AS "securityEvents"
    `);
    const row = res.rows[0] ?? {};
    return c.json({
      ok: true,
      runtime: "neon-functions",
      branch: process.env.NEON_BRANCH ?? null,
      branchId: process.env.NEON_BRANCH_ID ?? null,
      counts: {
        pages: Number(row.pages ?? 0),
        chunks: Number(row.chunks ?? 0),
        embeddedChunks: Number(row.embeddedChunks ?? 0),
        securityEvents: Number(row.securityEvents ?? 0),
      },
    });
  } catch (err) {
    return c.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      },
      500,
    );
  }
});

app.post("/search", async (c) => {
  const body = (await c.req.json()) as {
    queryText?: string;
    queryEmbedding?: number[] | null;
    collection?: string;
    limit?: number;
  };
  const queryText = (body.queryText ?? "").trim();
  const collection = body.collection ?? "all";
  const limit = Math.min(20, Math.max(1, Number(body.limit ?? 8)));
  const vectorLiteral =
    Array.isArray(body.queryEmbedding) && body.queryEmbedding.length > 0
      ? `[${body.queryEmbedding.join(",")}]`
      : null;

  const tokens =
    queryText
      .match(/--?[a-zA-Z0-9_-]+|\/[a-zA-Z0-9_-]+|[\p{L}\p{N}._-]+/gu)
      ?.slice(0, 12) ?? [];
  const webQuery = tokens.join(" OR ");

  if (!vectorLiteral && !webQuery) {
    return c.json({ results: [] });
  }

  const res = await pool.query(
    `
    WITH vector_ranked AS (
      SELECT
        c.id,
        (1 - (c.embedding <=> $1::vector))::float8 AS vector_score,
        RANK() OVER (ORDER BY c.embedding <=> $1::vector ASC) AS v_rank
      FROM doc_chunks c
      JOIN doc_pages p ON p.id = c.page_id
      WHERE $1::vector IS NOT NULL
        AND c.embedding IS NOT NULL
        AND ($3::text = 'all' OR p.collection = $3::text)
      ORDER BY c.embedding <=> $1::vector ASC
      LIMIT 35
    ),
    keyword_ranked AS (
      SELECT
        c.id,
        ts_rank_cd(
          c.search_tsv,
          websearch_to_tsquery('russian', $2::text) || websearch_to_tsquery('simple', $2::text)
        )::float8 AS keyword_score,
        RANK() OVER (
          ORDER BY ts_rank_cd(
            c.search_tsv,
            websearch_to_tsquery('russian', $2::text) || websearch_to_tsquery('simple', $2::text)
          ) DESC
        ) AS k_rank
      FROM doc_chunks c
      JOIN doc_pages p ON p.id = c.page_id
      WHERE $2::text <> ''
        AND ($3::text = 'all' OR p.collection = $3::text)
        AND c.search_tsv @@ (websearch_to_tsquery('russian', $2::text) || websearch_to_tsquery('simple', $2::text))
      ORDER BY keyword_score DESC
      LIMIT 35
    ),
    fused AS (
      SELECT
        COALESCE(v.id, k.id) AS chunk_id,
        COALESCE(v.vector_score, 0)::float8 AS vector_score,
        COALESCE(k.keyword_score, 0)::float8 AS keyword_score,
        (
          COALESCE(1.15 / (60 + v.v_rank), 0) +
          COALESCE(1.0 / (60 + k.k_rank), 0)
        )::float8 AS rrf_score
      FROM vector_ranked v
      FULL OUTER JOIN keyword_ranked k ON v.id = k.id
    )
    SELECT
      c.id::int AS "chunkId",
      c.page_id::int AS "pageId",
      p.slug,
      p.title,
      p.collection,
      p.web_url AS "webUrl",
      c.heading_path AS "headingPath",
      c.anchor_slug AS "anchorSlug",
      c.content,
      f.vector_score AS "vectorScore",
      f.keyword_score AS "keywordScore",
      f.rrf_score AS "rrfScore"
    FROM fused f
    JOIN doc_chunks c ON c.id = f.chunk_id
    JOIN doc_pages p ON p.id = c.page_id
    ORDER BY f.rrf_score DESC
    LIMIT $4::int
  `,
    [vectorLiteral, webQuery, collection, limit],
  );

  return c.json({ results: res.rows });
});

app.post("/audit", async (c) => {
  const body = (await c.req.json()) as {
    eventType?: string;
    severity?: string;
    inputExcerpt?: string;
    matchedRules?: string[];
  };
  waitUntil(
    pool
      .query(
        `INSERT INTO security_events (event_type, severity, input_excerpt, matched_rules_json) VALUES ($1, $2, $3, $4::jsonb)`,
        [
          body.eventType ?? "prompt_injection",
          body.severity ?? "medium",
          (body.inputExcerpt ?? "").slice(0, 300),
          JSON.stringify(body.matchedRules ?? []),
        ],
      )
      .catch((err) => console.error("[audit]", err)),
  );
  return c.json({ accepted: true }, 202);
});

export default app;
