import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { CollectionId } from "../docs-collections";
import { buildSqliteFtsQuery, cosineDot, fuseWithRrf, normalizeVector } from "./rrf";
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

interface CachedVectorRow {
  chunkId: number;
  pageId: number;
  slug: string;
  title: string;
  collection: CollectionId;
  webUrl: string;
  headingPath: string;
  anchorSlug: string;
  content: string;
  vector: Float32Array;
}

export class LocalSqliteStorage implements RagStorageAdapter {
  readonly driver = "local" as const;
  private dbPath: string;
  private db: DatabaseSync | null = null;
  private vectorCache: CachedVectorRow[] | null = null;
  private cachedDataVersion = -1;

  constructor(dbPath?: string) {
    this.dbPath = dbPath ?? path.join(process.cwd(), "data", "claude-guide.db");
  }

  private getDb(): DatabaseSync {
    if (this.db) return this.db;
    fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });
    const db = new DatabaseSync(this.dbPath);
    db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;
      PRAGMA synchronous = NORMAL;
    `);
    this.db = db;
    this.ensureSchema(db);
    return db;
  }

  private ensureSchema(db: DatabaseSync): void {
    db.exec(`
      CREATE TABLE IF NOT EXISTS doc_pages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slug TEXT NOT NULL UNIQUE,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        top_section TEXT NOT NULL DEFAULT '',
        sub_section TEXT NOT NULL DEFAULT '',
        collection TEXT NOT NULL,
        source_md_url TEXT NOT NULL,
        web_url TEXT NOT NULL,
        local_path TEXT NOT NULL,
        content_hash TEXT NOT NULL,
        raw_char_count INTEGER NOT NULL DEFAULT 0,
        last_synced_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS doc_chunks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        page_id INTEGER NOT NULL REFERENCES doc_pages(id) ON DELETE CASCADE,
        chunk_index INTEGER NOT NULL,
        heading_path TEXT NOT NULL,
        anchor_slug TEXT NOT NULL DEFAULT '',
        content TEXT NOT NULL,
        token_estimate INTEGER NOT NULL DEFAULT 0,
        embedding BLOB,
        embedding_dim INTEGER NOT NULL DEFAULT 0
      );

      CREATE INDEX IF NOT EXISTS idx_doc_chunks_page ON doc_chunks(page_id);
      CREATE INDEX IF NOT EXISTS idx_doc_pages_collection ON doc_pages(collection);

      CREATE VIRTUAL TABLE IF NOT EXISTS doc_chunks_fts USING fts5(
        title,
        heading_path,
        content,
        tokenize="unicode61 tokenchars '-_./'"
      );

      CREATE TABLE IF NOT EXISTS sync_runs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        mode TEXT NOT NULL,
        status TEXT NOT NULL,
        total_pages INTEGER NOT NULL DEFAULT 0,
        added_pages INTEGER NOT NULL DEFAULT 0,
        updated_pages INTEGER NOT NULL DEFAULT 0,
        unchanged_pages INTEGER NOT NULL DEFAULT 0,
        deleted_pages INTEGER NOT NULL DEFAULT 0,
        total_chunks INTEGER NOT NULL DEFAULT 0,
        error_message TEXT,
        started_at TEXT NOT NULL,
        finished_at TEXT
      );

      CREATE TABLE IF NOT EXISTS chat_sessions (
        id TEXT PRIMARY KEY,
        workspace_key TEXT NOT NULL,
        title TEXT NOT NULL,
        audience_mode TEXT NOT NULL DEFAULT 'auto',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_chat_sessions_ws ON chat_sessions(workspace_key, updated_at DESC);

      CREATE TABLE IF NOT EXISTS chat_messages (
        id TEXT PRIMARY KEY,
        session_id TEXT NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        sources_json TEXT NOT NULL DEFAULT '[]',
        rag_meta_json TEXT,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_chat_messages_session ON chat_messages(session_id, created_at ASC);

      CREATE TABLE IF NOT EXISTS security_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        event_type TEXT NOT NULL,
        severity TEXT NOT NULL,
        input_excerpt TEXT NOT NULL,
        matched_rules_json TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS eval_runs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        suite_name TEXT NOT NULL,
        passed_count INTEGER NOT NULL,
        total_count INTEGER NOT NULL,
        results_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
    `);
  }

  async init(): Promise<void> {
    this.getDb();
  }

  close(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
      this.vectorCache = null;
    }
  }

  private invalidateCache(): void {
    this.vectorCache = null;
  }

  private loadVectorCache(): CachedVectorRow[] {
    const db = this.getDb();
    const versionRow = db.prepare("PRAGMA data_version").get() as { data_version: number } | undefined;
    const currentVersion = Number(versionRow?.data_version ?? 0);
    if (this.vectorCache && this.cachedDataVersion === currentVersion) {
      return this.vectorCache;
    }
    this.cachedDataVersion = currentVersion;
    const rows = db
      .prepare(
        `
      SELECT
        c.id AS chunkId,
        c.page_id AS pageId,
        p.slug AS slug,
        p.title AS title,
        p.collection AS collection,
        p.web_url AS webUrl,
        c.heading_path AS headingPath,
        c.anchor_slug AS anchorSlug,
        c.content AS content,
        c.embedding AS embedding
      FROM doc_chunks c
      JOIN doc_pages p ON p.id = c.page_id
      WHERE c.embedding IS NOT NULL
    `,
      )
      .all() as Array<{
      chunkId: number;
      pageId: number;
      slug: string;
      title: string;
      collection: CollectionId;
      webUrl: string;
      headingPath: string;
      anchorSlug: string;
      content: string;
      embedding: Uint8Array;
    }>;

    this.vectorCache = rows.map((row) => {
      const alignedBuffer = new ArrayBuffer(row.embedding.byteLength);
      new Uint8Array(alignedBuffer).set(row.embedding);
      const floatVec = new Float32Array(alignedBuffer);
      return {
        chunkId: row.chunkId,
        pageId: row.pageId,
        slug: row.slug,
        title: row.title,
        collection: row.collection,
        webUrl: row.webUrl,
        headingPath: row.headingPath,
        anchorSlug: row.anchorSlug,
        content: row.content,
        vector: floatVec,
      };
    });

    return this.vectorCache;
  }

  async getStats(): Promise<KnowledgeStats> {
    const db = this.getDb();
    const totals = db
      .prepare(
        `
      SELECT
        (SELECT COUNT(*) FROM doc_pages) AS totalPages,
        (SELECT COUNT(*) FROM doc_chunks) AS totalChunks,
        (SELECT COUNT(*) FROM doc_chunks WHERE embedding IS NOT NULL) AS embeddedChunks
    `,
      )
      .get() as { totalPages: number; totalChunks: number; embeddedChunks: number };

    const colRows = db
      .prepare(
        `
      SELECT
        p.collection AS collection,
        COUNT(DISTINCT p.id) AS pages,
        COUNT(c.id) AS chunks,
        SUM(CASE WHEN c.embedding IS NOT NULL THEN 1 ELSE 0 END) AS embeddedChunks
      FROM doc_pages p
      LEFT JOIN doc_chunks c ON c.page_id = p.id
      GROUP BY p.collection
    `,
      )
      .all() as Array<{
      collection: CollectionId;
      pages: number;
      chunks: number;
      embeddedChunks: number;
    }>;

    const runs = await this.listSyncRuns(1);

    return {
      driver: "local",
      totalPages: totals.totalPages ?? 0,
      totalChunks: totals.totalChunks ?? 0,
      embeddedChunks: totals.embeddedChunks ?? 0,
      collectionCounts: colRows.map((r) => ({
        collection: r.collection,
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
    const db = this.getDb();
    const limit = options?.limit ?? 300;
    const collection = options?.collection ?? "all";
    const whereSql = collection === "all" ? "" : "WHERE p.collection = ?";
    const params = collection === "all" ? [limit] : [collection, limit];

    const rows = db
      .prepare(
        `
      SELECT
        p.id,
        p.slug,
        p.title,
        p.description,
        p.top_section AS topSection,
        p.sub_section AS subSection,
        p.collection,
        p.source_md_url AS sourceMdUrl,
        p.web_url AS webUrl,
        p.local_path AS localPath,
        p.content_hash AS contentHash,
        p.raw_char_count AS rawCharCount,
        p.last_synced_at AS lastSyncedAt,
        COUNT(c.id) AS chunkCount,
        SUM(CASE WHEN c.embedding IS NOT NULL THEN 1 ELSE 0 END) AS embeddedChunkCount
      FROM doc_pages p
      LEFT JOIN doc_chunks c ON c.page_id = p.id
      ${whereSql}
      GROUP BY p.id
      ORDER BY p.collection ASC, p.title ASC
      LIMIT ?
    `,
      )
      .all(...params) as Array<Record<string, unknown>>;

    return rows.map((r) => ({
      id: Number(r.id),
      slug: String(r.slug),
      title: String(r.title),
      description: String(r.description ?? ""),
      topSection: String(r.topSection ?? ""),
      subSection: String(r.subSection ?? ""),
      collection: r.collection as CollectionId,
      sourceMdUrl: String(r.sourceMdUrl),
      webUrl: String(r.webUrl),
      localPath: String(r.localPath),
      contentHash: String(r.contentHash),
      rawCharCount: Number(r.rawCharCount ?? 0),
      chunkCount: Number(r.chunkCount ?? 0),
      embeddedChunkCount: Number(r.embeddedChunkCount ?? 0),
      lastSyncedAt: String(r.lastSyncedAt),
    }));
  }

  async getPageBySlug(slug: string): Promise<{
    page: StoredPageSummary;
    chunks: StoredChunkDetail[];
  } | null> {
    const db = this.getDb();
    const row = db
      .prepare(
        `
      SELECT
        p.id,
        p.slug,
        p.title,
        p.description,
        p.top_section AS topSection,
        p.sub_section AS subSection,
        p.collection,
        p.source_md_url AS sourceMdUrl,
        p.web_url AS webUrl,
        p.local_path AS localPath,
        p.content_hash AS contentHash,
        p.raw_char_count AS rawCharCount,
        p.last_synced_at AS lastSyncedAt
      FROM doc_pages p
      WHERE p.slug = ?
    `,
      )
      .get(slug) as Record<string, unknown> | undefined;

    if (!row) return null;

    const chunkRows = db
      .prepare(
        `
      SELECT
        id,
        page_id AS pageId,
        chunk_index AS chunkIndex,
        heading_path AS headingPath,
        anchor_slug AS anchorSlug,
        content,
        token_estimate AS tokenEstimate,
        (embedding IS NOT NULL) AS hasEmbedding
      FROM doc_chunks
      WHERE page_id = ?
      ORDER BY chunk_index ASC
    `,
      )
      .all(Number(row.id)) as Array<Record<string, unknown>>;

    const chunks: StoredChunkDetail[] = chunkRows.map((c) => ({
      id: Number(c.id),
      pageId: Number(c.pageId),
      chunkIndex: Number(c.chunkIndex),
      headingPath: String(c.headingPath),
      anchorSlug: String(c.anchorSlug ?? ""),
      content: String(c.content),
      tokenEstimate: Number(c.tokenEstimate ?? 0),
      hasEmbedding: Boolean(c.hasEmbedding),
    }));

    return {
      page: {
        id: Number(row.id),
        slug: String(row.slug),
        title: String(row.title),
        description: String(row.description ?? ""),
        topSection: String(row.topSection ?? ""),
        subSection: String(row.subSection ?? ""),
        collection: row.collection as CollectionId,
        sourceMdUrl: String(row.sourceMdUrl),
        webUrl: String(row.webUrl),
        localPath: String(row.localPath),
        contentHash: String(row.contentHash),
        rawCharCount: Number(row.rawCharCount ?? 0),
        chunkCount: chunks.length,
        embeddedChunkCount: chunks.filter((c) => c.hasEmbedding).length,
        lastSyncedAt: String(row.lastSyncedAt),
      },
      chunks,
    };
  }

  async getPageHashes(): Promise<
    Map<string, { id: number; contentHash: string; embeddedCount: number; chunkCount: number }>
  > {
    const db = this.getDb();
    const rows = db
      .prepare(
        `
      SELECT
        p.id,
        p.slug,
        p.content_hash AS contentHash,
        COUNT(c.id) AS chunkCount,
        SUM(CASE WHEN c.embedding IS NOT NULL THEN 1 ELSE 0 END) AS embeddedCount
      FROM doc_pages p
      LEFT JOIN doc_chunks c ON c.page_id = p.id
      GROUP BY p.id
    `,
      )
      .all() as Array<{
      id: number;
      slug: string;
      contentHash: string;
      chunkCount: number;
      embeddedCount: number;
    }>;

    const map = new Map<
      string,
      { id: number; contentHash: string; embeddedCount: number; chunkCount: number }
    >();
    for (const r of rows) {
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
    const db = this.getDb();
    const now = new Date().toISOString();

    db.exec("BEGIN");
    try {
      const existing = db
        .prepare(`SELECT id FROM doc_pages WHERE slug = ?`)
        .get(payload.slug) as { id: number } | undefined;

      let pageId: number;
      if (existing) {
        pageId = Number(existing.id);
        db.prepare(
          `
          UPDATE doc_pages
          SET title = ?, description = ?, top_section = ?, sub_section = ?,
              collection = ?, source_md_url = ?, web_url = ?, local_path = ?,
              content_hash = ?, raw_char_count = ?, last_synced_at = ?
          WHERE id = ?
        `,
        ).run(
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
          now,
          pageId,
        );

        const oldChunkIds = db
          .prepare(`SELECT id FROM doc_chunks WHERE page_id = ?`)
          .all(pageId) as Array<{ id: number }>;
        const delFts = db.prepare(`DELETE FROM doc_chunks_fts WHERE rowid = ?`);
        for (const ch of oldChunkIds) {
          delFts.run(ch.id);
        }
        db.prepare(`DELETE FROM doc_chunks WHERE page_id = ?`).run(pageId);
      } else {
        const res = db
          .prepare(
            `
          INSERT INTO doc_pages (
            slug, title, description, top_section, sub_section,
            collection, source_md_url, web_url, local_path,
            content_hash, raw_char_count, last_synced_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
          )
          .run(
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
            now,
          );
        pageId = Number(res.lastInsertRowid);
      }

      const insertChunk = db.prepare(
        `
        INSERT INTO doc_chunks (
          page_id, chunk_index, heading_path, anchor_slug,
          content, token_estimate, embedding, embedding_dim
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
      );
      const insertFts = db.prepare(
        `INSERT INTO doc_chunks_fts (rowid, title, heading_path, content) VALUES (?, ?, ?, ?)`,
      );

      for (const ch of payload.chunks) {
        let blob: Uint8Array | null = null;
        let dim = 0;
        if (ch.embedding && ch.embedding.length > 0) {
          const normalized = normalizeVector(ch.embedding);
          blob = new Uint8Array(
            normalized.buffer,
            normalized.byteOffset,
            normalized.byteLength,
          );
          dim = normalized.length;
        }

        const chunkRes = insertChunk.run(
          pageId,
          ch.chunkIndex,
          ch.headingPath,
          ch.anchorSlug,
          ch.content,
          ch.tokenEstimate,
          blob,
          dim,
        );
        insertFts.run(
          Number(chunkRes.lastInsertRowid),
          payload.title,
          ch.headingPath,
          ch.content,
        );
      }

      db.exec("COMMIT");
      this.invalidateCache();
      return pageId;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }

  async deleteMissingPages(validSlugs: string[]): Promise<number> {
    const db = this.getDb();
    const validSet = new Set(validSlugs);
    const allPages = db
      .prepare(`SELECT id, slug FROM doc_pages`)
      .all() as Array<{ id: number; slug: string }>;

    const toDelete = allPages.filter((p) => !validSet.has(p.slug));
    if (toDelete.length === 0) return 0;

    db.exec("BEGIN");
    try {
      const selectChunkIds = db.prepare(`SELECT id FROM doc_chunks WHERE page_id = ?`);
      const delFts = db.prepare(`DELETE FROM doc_chunks_fts WHERE rowid = ?`);
      const delPage = db.prepare(`DELETE FROM doc_pages WHERE id = ?`);

      for (const page of toDelete) {
        const chunkIds = selectChunkIds.all(page.id) as Array<{ id: number }>;
        for (const c of chunkIds) delFts.run(c.id);
        delPage.run(page.id);
      }
      db.exec("COMMIT");
      this.invalidateCache();
      return toDelete.length;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }

  async createSyncRun(mode: SyncRunRecord["mode"]): Promise<number> {
    const db = this.getDb();
    const res = db
      .prepare(
        `INSERT INTO sync_runs (mode, status, started_at) VALUES (?, 'running', ?)`,
      )
      .run(mode, new Date().toISOString());
    return Number(res.lastInsertRowid);
  }

  async finishSyncRun(
    id: number,
    patch: Omit<SyncRunRecord, "id" | "mode" | "startedAt">,
  ): Promise<void> {
    const db = this.getDb();
    db.prepare(
      `
      UPDATE sync_runs
      SET status = ?, total_pages = ?, added_pages = ?, updated_pages = ?,
          unchanged_pages = ?, deleted_pages = ?, total_chunks = ?,
          error_message = ?, finished_at = ?
      WHERE id = ?
    `,
    ).run(
      patch.status,
      patch.totalPages,
      patch.addedPages,
      patch.updatedPages,
      patch.unchangedPages,
      patch.deletedPages,
      patch.totalChunks,
      patch.errorMessage,
      patch.finishedAt,
      id,
    );
  }

  async listSyncRuns(limit = 10): Promise<SyncRunRecord[]> {
    const db = this.getDb();
    const rows = db
      .prepare(
        `
      SELECT
        id, mode, status,
        total_pages AS totalPages,
        added_pages AS addedPages,
        updated_pages AS updatedPages,
        unchanged_pages AS unchangedPages,
        deleted_pages AS deletedPages,
        total_chunks AS totalChunks,
        error_message AS errorMessage,
        started_at AS startedAt,
        finished_at AS finishedAt
      FROM sync_runs
      ORDER BY id DESC
      LIMIT ?
    `,
      )
      .all(limit) as Array<Record<string, unknown>>;

    return rows.map((r) => ({
      id: Number(r.id),
      mode: r.mode as SyncRunRecord["mode"],
      status: r.status as SyncRunRecord["status"],
      totalPages: Number(r.totalPages ?? 0),
      addedPages: Number(r.addedPages ?? 0),
      updatedPages: Number(r.updatedPages ?? 0),
      unchangedPages: Number(r.unchangedPages ?? 0),
      deletedPages: Number(r.deletedPages ?? 0),
      totalChunks: Number(r.totalChunks ?? 0),
      errorMessage: r.errorMessage ? String(r.errorMessage) : null,
      startedAt: String(r.startedAt),
      finishedAt: r.finishedAt ? String(r.finishedAt) : null,
    }));
  }

  async hybridSearch(params: {
    queryText: string;
    queryEmbedding: number[] | null;
    collection?: CollectionId | "all";
    limit?: number;
  }): Promise<HybridSearchCandidate[]> {
    const db = this.getDb();
    const collection = params.collection ?? "all";
    const finalLimit = params.limit ?? 12;

    const vectorRanked: HybridSearchCandidate[] = [];
    if (params.queryEmbedding && params.queryEmbedding.length > 0) {
      const qVec = normalizeVector(params.queryEmbedding);
      const cache = this.loadVectorCache();
      const scored: HybridSearchCandidate[] = [];
      for (const row of cache) {
        if (collection !== "all" && row.collection !== collection) continue;
        const sim = cosineDot(qVec, row.vector);
        scored.push({
          chunkId: row.chunkId,
          pageId: row.pageId,
          slug: row.slug,
          title: row.title,
          collection: row.collection,
          webUrl: row.webUrl,
          headingPath: row.headingPath,
          anchorSlug: row.anchorSlug,
          content: row.content,
          vectorScore: sim,
          keywordScore: 0,
          rrfScore: 0,
        });
      }
      scored.sort((a, b) => b.vectorScore - a.vectorScore);
      vectorRanked.push(...scored.slice(0, 35));
    }

    const keywordRanked: HybridSearchCandidate[] = [];
    const ftsQuery = buildSqliteFtsQuery(params.queryText);
    if (ftsQuery) {
      try {
        const colClause = collection === "all" ? "" : "AND p.collection = ?";
        const sqlParams = collection === "all" ? [ftsQuery, 35] : [ftsQuery, collection, 35];
        const ftsRows = db
          .prepare(
            `
          SELECT
            c.id AS chunkId,
            c.page_id AS pageId,
            p.slug AS slug,
            p.title AS title,
            p.collection AS collection,
            p.web_url AS webUrl,
            c.heading_path AS headingPath,
            c.anchor_slug AS anchorSlug,
            c.content AS content,
            bm25(doc_chunks_fts, 4.0, 2.5, 1.0) AS bm25Rank
          FROM doc_chunks_fts
          JOIN doc_chunks c ON c.id = doc_chunks_fts.rowid
          JOIN doc_pages p ON p.id = c.page_id
          WHERE doc_chunks_fts MATCH ?
          ${colClause}
          ORDER BY bm25Rank ASC
          LIMIT ?
        `,
          )
          .all(...sqlParams) as Array<Record<string, unknown>>;

        for (const r of ftsRows) {
          const rawBm25 = Number(r.bm25Rank ?? 0);
          const normalizedKeywordScore = Math.max(0, -rawBm25);
          keywordRanked.push({
            chunkId: Number(r.chunkId),
            pageId: Number(r.pageId),
            slug: String(r.slug),
            title: String(r.title),
            collection: r.collection as CollectionId,
            webUrl: String(r.webUrl),
            headingPath: String(r.headingPath),
            anchorSlug: String(r.anchorSlug ?? ""),
            content: String(r.content),
            vectorScore: 0,
            keywordScore: normalizedKeywordScore,
            rrfScore: 0,
          });
        }
      } catch {
        // Fallback silently to vector-only if FTS query syntax encounters unexpected characters
      }
    }

    return fuseWithRrf({
      vectorRanked,
      keywordRanked,
      queryText: params.queryText,
    }).slice(0, finalLimit);
  }

  async listSessions(workspaceKey: string): Promise<ChatSessionRecord[]> {
    const db = this.getDb();
    const rows = db
      .prepare(
        `
      SELECT
        s.id,
        s.workspace_key AS workspaceKey,
        s.title,
        s.audience_mode AS audienceMode,
        s.created_at AS createdAt,
        s.updated_at AS updatedAt,
        COUNT(m.id) AS messageCount
      FROM chat_sessions s
      LEFT JOIN chat_messages m ON m.session_id = s.id
      WHERE s.workspace_key = ?
      GROUP BY s.id
      ORDER BY s.updated_at DESC
      LIMIT 60
    `,
      )
      .all(workspaceKey) as Array<Record<string, unknown>>;

    return rows.map((r) => ({
      id: String(r.id),
      workspaceKey: String(r.workspaceKey),
      title: String(r.title),
      audienceMode: (r.audienceMode as AudienceMode) ?? "auto",
      createdAt: String(r.createdAt),
      updatedAt: String(r.updatedAt),
      messageCount: Number(r.messageCount ?? 0),
    }));
  }

  async createSession(params: {
    id: string;
    workspaceKey: string;
    title: string;
    audienceMode: AudienceMode;
  }): Promise<ChatSessionRecord> {
    const db = this.getDb();
    const now = new Date().toISOString();
    db.prepare(
      `
      INSERT INTO chat_sessions (id, workspace_key, title, audience_mode, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `,
    ).run(params.id, params.workspaceKey, params.title, params.audienceMode, now, now);

    return {
      ...params,
      createdAt: now,
      updatedAt: now,
      messageCount: 0,
    };
  }

  async getSessionWithMessages(id: string): Promise<{
    session: ChatSessionRecord;
    messages: ChatMessageRecord[];
  } | null> {
    const db = this.getDb();
    const sRow = db
      .prepare(
        `
      SELECT id, workspace_key AS workspaceKey, title, audience_mode AS audienceMode,
             created_at AS createdAt, updated_at AS updatedAt
      FROM chat_sessions WHERE id = ?
    `,
      )
      .get(id) as Record<string, unknown> | undefined;
    if (!sRow) return null;

    const mRows = db
      .prepare(
        `
      SELECT id, session_id AS sessionId, role, content,
             sources_json AS sourcesJson, rag_meta_json AS ragMetaJson,
             created_at AS createdAt
      FROM chat_messages
      WHERE session_id = ?
      ORDER BY created_at ASC
    `,
      )
      .all(id) as Array<Record<string, unknown>>;

    return {
      session: {
        id: String(sRow.id),
        workspaceKey: String(sRow.workspaceKey),
        title: String(sRow.title),
        audienceMode: (sRow.audienceMode as AudienceMode) ?? "auto",
        createdAt: String(sRow.createdAt),
        updatedAt: String(sRow.updatedAt),
        messageCount: mRows.length,
      },
      messages: mRows.map((m) => ({
        id: String(m.id),
        sessionId: String(m.sessionId),
        role: m.role as "user" | "assistant",
        content: String(m.content),
        sources: JSON.parse(String(m.sourcesJson || "[]")),
        ragMeta: m.ragMetaJson ? JSON.parse(String(m.ragMetaJson)) : null,
        createdAt: String(m.createdAt),
      })),
    };
  }

  async updateSession(
    id: string,
    patch: Partial<Pick<ChatSessionRecord, "title" | "audienceMode">>,
  ): Promise<void> {
    const db = this.getDb();
    const sets: string[] = ["updated_at = ?"];
    const values: Array<string> = [new Date().toISOString()];
    if (patch.title !== undefined) {
      sets.push("title = ?");
      values.push(patch.title);
    }
    if (patch.audienceMode !== undefined) {
      sets.push("audience_mode = ?");
      values.push(patch.audienceMode);
    }
    values.push(id);
    db.prepare(`UPDATE chat_sessions SET ${sets.join(", ")} WHERE id = ?`).run(...values);
  }

  async deleteSession(id: string): Promise<void> {
    const db = this.getDb();
    db.prepare(`DELETE FROM chat_sessions WHERE id = ?`).run(id);
  }

  async appendMessage(
    message: Omit<ChatMessageRecord, "createdAt">,
  ): Promise<ChatMessageRecord> {
    const db = this.getDb();
    const now = new Date().toISOString();
    db.prepare(
      `
      INSERT INTO chat_messages (id, session_id, role, content, sources_json, rag_meta_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `,
    ).run(
      message.id,
      message.sessionId,
      message.role,
      message.content,
      JSON.stringify(message.sources ?? []),
      message.ragMeta ? JSON.stringify(message.ragMeta) : null,
      now,
    );
    db.prepare(`UPDATE chat_sessions SET updated_at = ? WHERE id = ?`).run(now, message.sessionId);
    return { ...message, createdAt: now };
  }

  async logSecurityEvent(
    event: Omit<SecurityEventRecord, "id" | "createdAt">,
  ): Promise<void> {
    const db = this.getDb();
    db.prepare(
      `
      INSERT INTO security_events (event_type, severity, input_excerpt, matched_rules_json, created_at)
      VALUES (?, ?, ?, ?, ?)
    `,
    ).run(
      event.eventType,
      event.severity,
      event.inputExcerpt.slice(0, 300),
      JSON.stringify(event.matchedRules),
      new Date().toISOString(),
    );
  }

  async listSecurityEvents(limit = 20): Promise<SecurityEventRecord[]> {
    const db = this.getDb();
    const rows = db
      .prepare(
        `
      SELECT id, event_type AS eventType, severity, input_excerpt AS inputExcerpt,
             matched_rules_json AS matchedRulesJson, created_at AS createdAt
      FROM security_events
      ORDER BY id DESC
      LIMIT ?
    `,
      )
      .all(limit) as Array<Record<string, unknown>>;

    return rows.map((r) => ({
      id: Number(r.id),
      eventType: r.eventType as SecurityEventRecord["eventType"],
      severity: r.severity as SecurityEventRecord["severity"],
      inputExcerpt: String(r.inputExcerpt),
      matchedRules: JSON.parse(String(r.matchedRulesJson || "[]")),
      createdAt: String(r.createdAt),
    }));
  }

  async saveEvalRun(run: Omit<EvalRunRecord, "id" | "createdAt">): Promise<number> {
    const db = this.getDb();
    const res = db
      .prepare(
        `
      INSERT INTO eval_runs (suite_name, passed_count, total_count, results_json, created_at)
      VALUES (?, ?, ?, ?, ?)
    `,
      )
      .run(
        run.suiteName,
        run.passedCount,
        run.totalCount,
        JSON.stringify(run.results),
        new Date().toISOString(),
      );
    return Number(res.lastInsertRowid);
  }

  async listEvalRuns(limit = 5): Promise<EvalRunRecord[]> {
    const db = this.getDb();
    const rows = db
      .prepare(
        `
      SELECT id, suite_name AS suiteName, passed_count AS passedCount,
             total_count AS totalCount, results_json AS resultsJson, created_at AS createdAt
      FROM eval_runs
      ORDER BY id DESC
      LIMIT ?
    `,
      )
      .all(limit) as Array<Record<string, unknown>>;

    return rows.map((r) => ({
      id: Number(r.id),
      suiteName: String(r.suiteName),
      passedCount: Number(r.passedCount),
      totalCount: Number(r.totalCount),
      results: JSON.parse(String(r.resultsJson || "[]")),
      createdAt: String(r.createdAt),
    }));
  }
}
