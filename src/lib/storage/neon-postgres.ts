import { Pool } from "pg";
import type { CollectionId } from "../docs-collections";
import { extractSearchTokens } from "./rrf";
import type {
  AudienceMode,
  ChatMessageRecord,
  ChatSessionRecord,
  EvalRunRecord,
  HybridSearchCandidate,
  KnowledgeStats,
  RagStorageAdapter,
  SecurityEventRecord,
  StoredChunkDetail,
  StoredPageSummary,
  SyncRunRecord,
  UpsertPagePayload,
} from "./types";

export class NeonPostgresStorage implements RagStorageAdapter {
  readonly driver = "neon" as const;
  private pool: Pool;

  constructor(connectionString?: string) {
    const url = connectionString ?? process.env.DATABASE_URL;
    if (!url) {
      throw new Error("DATABASE_URL is required when STORAGE_DRIVER=neon.");
    }
    this.pool = new Pool({
      connectionString: url,
      max: 10,
      ssl: url.includes("localhost") ? undefined : { rejectUnauthorized: false },
    });
    this.pool.on("error", (err) => {
      console.error("[NeonPostgresStorage pool idle error]", err.message);
    });
  }

  async init(): Promise<void> {
    await this.pool.query("SELECT 1");
  }

  async getStats(): Promise<KnowledgeStats> {
    const totalsRes = await this.pool.query(`
      SELECT
        (SELECT COUNT(*)::int FROM doc_pages) AS "totalPages",
        (SELECT COUNT(*)::int FROM doc_chunks) AS "totalChunks",
        (SELECT COUNT(*)::int FROM doc_chunks WHERE embedding IS NOT NULL) AS "embeddedChunks"
    `);
    const totals = totalsRes.rows[0] ?? { totalPages: 0, totalChunks: 0, embeddedChunks: 0 };

    const colRes = await this.pool.query(`
      SELECT
        p.collection AS collection,
        COUNT(DISTINCT p.id)::int AS pages,
        COUNT(c.id)::int AS chunks,
        SUM(CASE WHEN c.embedding IS NOT NULL THEN 1 ELSE 0 END)::int AS "embeddedChunks"
      FROM doc_pages p
      LEFT JOIN doc_chunks c ON c.page_id = p.id
      GROUP BY p.collection
    `);
    const runs = await this.listSyncRuns(1);

    return {
      driver: "neon",
      totalPages: Number(totals.totalPages ?? 0),
      totalChunks: Number(totals.totalChunks ?? 0),
      embeddedChunks: Number(totals.embeddedChunks ?? 0),
      collectionCounts: colRes.rows.map((r) => ({
        collection: r.collection as CollectionId,
        pages: Number(r.pages ?? 0),
        chunks: Number(r.chunks ?? 0),
        embeddedChunks: Number(r.embeddedChunks ?? 0),
      })),
      lastSync: runs[0] ?? null,
    };
  }

  async listPages(options?: {
    collection?: CollectionId | "all";
    limit?: number;
  }): Promise<StoredPageSummary[]> {
    const collection = options?.collection ?? "all";
    const limit = options?.limit ?? 300;
    const whereClause = collection === "all" ? "" : "WHERE p.collection = $2";
    const params: unknown[] = collection === "all" ? [limit] : [limit, collection];

    const res = await this.pool.query(
      `
      SELECT
        p.id::int, p.slug, p.title, p.description,
        p.top_section AS "topSection", p.sub_section AS "subSection",
        p.collection, p.source_md_url AS "sourceMdUrl",
        p.web_url AS "webUrl", p.local_path AS "localPath",
        p.content_hash AS "contentHash", p.raw_char_count AS "rawCharCount",
        p.last_synced_at AS "lastSyncedAt",
        COUNT(c.id)::int AS "chunkCount",
        SUM(CASE WHEN c.embedding IS NOT NULL THEN 1 ELSE 0 END)::int AS "embeddedChunkCount"
      FROM doc_pages p
      LEFT JOIN doc_chunks c ON c.page_id = p.id
      ${whereClause}
      GROUP BY p.id
      ORDER BY p.collection ASC, p.title ASC
      LIMIT $1
    `,
      params,
    );

    return res.rows.map((r) => ({
      ...r,
      lastSyncedAt: new Date(r.lastSyncedAt).toISOString(),
    }));
  }

  async getPageBySlug(slug: string): Promise<{
    page: StoredPageSummary;
    chunks: StoredChunkDetail[];
  } | null> {
    const pageRes = await this.pool.query(
      `
      SELECT id::int, slug, title, description,
        top_section AS "topSection", sub_section AS "subSection",
        collection, source_md_url AS "sourceMdUrl", web_url AS "webUrl",
        local_path AS "localPath", content_hash AS "contentHash",
        raw_char_count AS "rawCharCount", last_synced_at AS "lastSyncedAt"
      FROM doc_pages WHERE slug = $1
    `,
      [slug],
    );
    const pRow = pageRes.rows[0];
    if (!pRow) return null;

    const chunkRes = await this.pool.query(
      `
      SELECT id::int, page_id::int AS "pageId", chunk_index AS "chunkIndex",
        heading_path AS "headingPath", anchor_slug AS "anchorSlug",
        content, token_estimate AS "tokenEstimate", (embedding IS NOT NULL) AS "hasEmbedding"
      FROM doc_chunks WHERE page_id = $1 ORDER BY chunk_index ASC
    `,
      [pRow.id],
    );

    return {
      page: {
        ...pRow,
        lastSyncedAt: new Date(pRow.lastSyncedAt).toISOString(),
        chunkCount: chunkRes.rows.length,
        embeddedChunkCount: chunkRes.rows.filter((c) => c.hasEmbedding).length,
      },
      chunks: chunkRes.rows,
    };
  }

  async getPageHashes(): Promise<
    Map<string, { id: number; contentHash: string; embeddedCount: number; chunkCount: number }>
  > {
    const res = await this.pool.query(`
      SELECT
        p.id::int, p.slug, p.content_hash AS "contentHash",
        COUNT(c.id)::int AS "chunkCount",
        SUM(CASE WHEN c.embedding IS NOT NULL THEN 1 ELSE 0 END)::int AS "embeddedCount"
      FROM doc_pages p
      LEFT JOIN doc_chunks c ON c.page_id = p.id
      GROUP BY p.id
    `);
    const map = new Map<
      string,
      { id: number; contentHash: string; embeddedCount: number; chunkCount: number }
    >();
    for (const r of res.rows) {
      map.set(r.slug, {
        id: Number(r.id),
        contentHash: r.contentHash,
        chunkCount: Number(r.chunkCount ?? 0),
        embeddedCount: Number(r.embeddedCount ?? 0),
      });
    }
    return map;
  }

  async upsertPageWithChunks(payload: UpsertPagePayload): Promise<number> {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const upsertRes = await client.query(
        `
        INSERT INTO doc_pages (
          slug, title, description, top_section, sub_section,
          collection, source_md_url, web_url, local_path,
          content_hash, raw_char_count, last_synced_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, now())
        ON CONFLICT (slug) DO UPDATE SET
          title = EXCLUDED.title,
          description = EXCLUDED.description,
          top_section = EXCLUDED.top_section,
          sub_section = EXCLUDED.sub_section,
          collection = EXCLUDED.collection,
          source_md_url = EXCLUDED.source_md_url,
          web_url = EXCLUDED.web_url,
          local_path = EXCLUDED.local_path,
          content_hash = EXCLUDED.content_hash,
          raw_char_count = EXCLUDED.raw_char_count,
          last_synced_at = now()
        RETURNING id::int
      `,
        [
          payload.slug,
          payload.title,
          payload.description,
          payload.topSection,
          payload.subSection,
          payload.collection,
          payload.sourceMdUrl,
          payload.webUrl,
          payload.localPath,
          payload.contentHash,
          payload.rawCharCount,
        ],
      );
      const pageId = Number(upsertRes.rows[0].id);

      await client.query(`DELETE FROM doc_chunks WHERE page_id = $1`, [pageId]);

      for (const ch of payload.chunks) {
        const vectorLiteral =
          ch.embedding && ch.embedding.length > 0
            ? `[${ch.embedding.join(",")}]`
            : null;
        await client.query(
          `
          INSERT INTO doc_chunks (
            page_id, chunk_index, heading_path, anchor_slug,
            content, token_estimate, embedding
          ) VALUES ($1, $2, $3, $4, $5, $6, $7::vector)
        `,
          [
            pageId,
            ch.chunkIndex,
            ch.headingPath,
            ch.anchorSlug,
            ch.content,
            ch.tokenEstimate,
            vectorLiteral,
          ],
        );
      }

      await client.query("COMMIT");
      return pageId;
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  async deleteMissingPages(validSlugs: string[]): Promise<number> {
    if (validSlugs.length === 0) return 0;
    const res = await this.pool.query(
      `DELETE FROM doc_pages WHERE NOT (slug = ANY($1::text[]))`,
      [validSlugs],
    );
    return res.rowCount ?? 0;
  }

  async createSyncRun(mode: SyncRunRecord["mode"]): Promise<number> {
    const res = await this.pool.query(
      `INSERT INTO sync_runs (mode, status) VALUES ($1, 'running') RETURNING id::int`,
      [mode],
    );
    return Number(res.rows[0].id);
  }

  async finishSyncRun(
    id: number,
    patch: Omit<SyncRunRecord, "id" | "mode" | "startedAt">,
  ): Promise<void> {
    await this.pool.query(
      `
      UPDATE sync_runs
      SET status = $1, total_pages = $2, added_pages = $3, updated_pages = $4,
          unchanged_pages = $5, deleted_pages = $6, total_chunks = $7,
          error_message = $8, finished_at = now()
      WHERE id = $9
    `,
      [
        patch.status,
        patch.totalPages,
        patch.addedPages,
        patch.updatedPages,
        patch.unchangedPages,
        patch.deletedPages,
        patch.totalChunks,
        patch.errorMessage,
        id,
      ],
    );
  }

  async listSyncRuns(limit = 10): Promise<SyncRunRecord[]> {
    const res = await this.pool.query(
      `
      SELECT id::int, mode, status, total_pages AS "totalPages",
        added_pages AS "addedPages", updated_pages AS "updatedPages",
        unchanged_pages AS "unchangedPages", deleted_pages AS "deletedPages",
        total_chunks AS "totalChunks", error_message AS "errorMessage",
        started_at AS "startedAt", finished_at AS "finishedAt"
      FROM sync_runs ORDER BY id DESC LIMIT $1
    `,
      [limit],
    );
    return res.rows.map((r) => ({
      ...r,
      startedAt: new Date(r.startedAt).toISOString(),
      finishedAt: r.finishedAt ? new Date(r.finishedAt).toISOString() : null,
    }));
  }

  async hybridSearch(params: {
    queryText: string;
    queryEmbedding: number[] | null;
    collection?: CollectionId | "all";
    limit?: number;
  }): Promise<HybridSearchCandidate[]> {
    const collection = params.collection ?? "all";
    const finalLimit = params.limit ?? 12;
    const tokens = extractSearchTokens(params.queryText);
    const webSearchQuery = tokens.join(" OR ");
    const vectorLiteral =
      params.queryEmbedding && params.queryEmbedding.length > 0
        ? `[${params.queryEmbedding.join(",")}]`
        : null;

    if (!vectorLiteral && !webSearchQuery) return [];

    const res = await this.pool.query(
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
      [vectorLiteral, webSearchQuery, collection, finalLimit],
    );

    return res.rows;
  }

  async listSessions(workspaceKey: string): Promise<ChatSessionRecord[]> {
    const res = await this.pool.query(
      `
      SELECT
        s.id::text, s.workspace_key AS "workspaceKey", s.title,
        s.audience_mode AS "audienceMode", s.created_at AS "createdAt",
        s.updated_at AS "updatedAt", COUNT(m.id)::int AS "messageCount"
      FROM chat_sessions s
      LEFT JOIN chat_messages m ON m.session_id = s.id
      WHERE s.workspace_key = $1
      GROUP BY s.id
      ORDER BY s.updated_at DESC
      LIMIT 60
    `,
      [workspaceKey],
    );
    return res.rows.map((r) => ({
      ...r,
      createdAt: new Date(r.createdAt).toISOString(),
      updatedAt: new Date(r.updatedAt).toISOString(),
    }));
  }

  async createSession(params: {
    id: string;
    workspaceKey: string;
    title: string;
    audienceMode: AudienceMode;
  }): Promise<ChatSessionRecord> {
    const res = await this.pool.query(
      `
      INSERT INTO chat_sessions (id, workspace_key, title, audience_mode)
      VALUES ($1, $2, $3, $4)
      RETURNING created_at AS "createdAt", updated_at AS "updatedAt"
    `,
      [params.id, params.workspaceKey, params.title, params.audienceMode],
    );
    const row = res.rows[0];
    return {
      ...params,
      createdAt: new Date(row.createdAt).toISOString(),
      updatedAt: new Date(row.updatedAt).toISOString(),
      messageCount: 0,
    };
  }

  async getSessionWithMessages(id: string): Promise<{
    session: ChatSessionRecord;
    messages: ChatMessageRecord[];
  } | null> {
    const sRes = await this.pool.query(
      `
      SELECT id::text, workspace_key AS "workspaceKey", title,
        audience_mode AS "audienceMode", created_at AS "createdAt", updated_at AS "updatedAt"
      FROM chat_sessions WHERE id = $1
    `,
      [id],
    );
    const sRow = sRes.rows[0];
    if (!sRow) return null;

    const mRes = await this.pool.query(
      `
      SELECT id::text, session_id::text AS "sessionId", role, content,
        sources_json AS sources, rag_meta_json AS "ragMeta", created_at AS "createdAt"
      FROM chat_messages WHERE session_id = $1 ORDER BY created_at ASC
    `,
      [id],
    );

    return {
      session: {
        ...sRow,
        createdAt: new Date(sRow.createdAt).toISOString(),
        updatedAt: new Date(sRow.updatedAt).toISOString(),
        messageCount: mRes.rows.length,
      },
      messages: mRes.rows.map((m) => ({
        ...m,
        createdAt: new Date(m.createdAt).toISOString(),
      })),
    };
  }

  async updateSession(
    id: string,
    patch: Partial<Pick<ChatSessionRecord, "title" | "audienceMode">>,
  ): Promise<void> {
    await this.pool.query(
      `
      UPDATE chat_sessions
      SET title = COALESCE($1, title),
          audience_mode = COALESCE($2, audience_mode),
          updated_at = now()
      WHERE id = $3
    `,
      [patch.title ?? null, patch.audienceMode ?? null, id],
    );
  }

  async deleteSession(id: string): Promise<void> {
    await this.pool.query(`DELETE FROM chat_sessions WHERE id = $1`, [id]);
  }

  async appendMessage(
    message: Omit<ChatMessageRecord, "createdAt">,
  ): Promise<ChatMessageRecord> {
    const res = await this.pool.query(
      `
      INSERT INTO chat_messages (id, session_id, role, content, sources_json, rag_meta_json)
      VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb)
      RETURNING created_at AS "createdAt"
    `,
      [
        message.id,
        message.sessionId,
        message.role,
        message.content,
        JSON.stringify(message.sources ?? []),
        message.ragMeta ? JSON.stringify(message.ragMeta) : null,
      ],
    );
    await this.pool.query(`UPDATE chat_sessions SET updated_at = now() WHERE id = $1`, [
      message.sessionId,
    ]);
    return {
      ...message,
      createdAt: new Date(res.rows[0].createdAt).toISOString(),
    };
  }

  async logSecurityEvent(
    event: Omit<SecurityEventRecord, "id" | "createdAt">,
  ): Promise<void> {
    await this.pool.query(
      `
      INSERT INTO security_events (event_type, severity, input_excerpt, matched_rules_json)
      VALUES ($1, $2, $3, $4::jsonb)
    `,
      [
        event.eventType,
        event.severity,
        event.inputExcerpt.slice(0, 300),
        JSON.stringify(event.matchedRules),
      ],
    );
  }

  async listSecurityEvents(limit = 20): Promise<SecurityEventRecord[]> {
    const res = await this.pool.query(
      `
      SELECT id::int, event_type AS "eventType", severity,
        input_excerpt AS "inputExcerpt", matched_rules_json AS "matchedRules",
        created_at AS "createdAt"
      FROM security_events ORDER BY id DESC LIMIT $1
    `,
      [limit],
    );
    return res.rows.map((r) => ({
      ...r,
      createdAt: new Date(r.createdAt).toISOString(),
    }));
  }

  async saveEvalRun(run: Omit<EvalRunRecord, "id" | "createdAt">): Promise<number> {
    const res = await this.pool.query(
      `
      INSERT INTO eval_runs (suite_name, passed_count, total_count, results_json)
      VALUES ($1, $2, $3, $4::jsonb) RETURNING id::int
    `,
      [run.suiteName, run.passedCount, run.totalCount, JSON.stringify(run.results)],
    );
    return Number(res.rows[0].id);
  }

  async listEvalRuns(limit = 5): Promise<EvalRunRecord[]> {
    const res = await this.pool.query(
      `
      SELECT id::int, suite_name AS "suiteName", passed_count AS "passedCount",
        total_count AS "totalCount", results_json AS results, created_at AS "createdAt"
      FROM eval_runs ORDER BY id DESC LIMIT $1
    `,
      [limit],
    );
    return res.rows.map((r) => ({
      ...r,
      createdAt: new Date(r.createdAt).toISOString(),
    }));
  }
}
