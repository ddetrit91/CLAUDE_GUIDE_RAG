import dotenv from "dotenv";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { Pool } from "pg";

dotenv.config({ path: path.join(process.cwd(), ".env.local") });
dotenv.config();

import { runNeonMigrations } from "../db/migrate";
import { isNeonObjectStorageConfigured, uploadToNeonBucket } from "../lib/neon-services";

function decodeFloat32Blob(blob: Uint8Array | null): number[] | null {
  if (!blob || blob.byteLength === 0) return null;
  const aligned = new ArrayBuffer(blob.byteLength);
  new Uint8Array(aligned).set(blob);
  const floats = new Float32Array(aligned);
  return Array.from(floats);
}

async function main() {
  const dbUrl = process.env.DATABASE_URL;
  const unpooledUrl = process.env.DATABASE_URL_UNPOOLED ?? dbUrl;
  if (!dbUrl || !unpooledUrl) {
    throw new Error("DATABASE_URL and DATABASE_URL_UNPOOLED must be set in .env.local");
  }

  console.log("1. Running Neon Postgres schema migrations...");
  await runNeonMigrations(unpooledUrl);

  const localDbPath = path.join(process.cwd(), "data", "claude-guide.db");
  if (!fs.existsSync(localDbPath)) {
    console.log("No local data/claude-guide.db found; schema initialized empty.");
    return;
  }

  const sqlite = new DatabaseSync(localDbPath);
  const pool = new Pool({
    connectionString: unpooledUrl,
    max: 5,
    ssl: { rejectUnauthorized: false },
  });
  const client = await pool.connect();

  try {
    console.log("2. Migrating doc_pages and doc_chunks (with embeddings) to Neon...");
    const pages = sqlite.prepare(`SELECT * FROM doc_pages ORDER BY id ASC`).all() as Array<
      Record<string, unknown>
    >;
    const chunksByPageStmt = sqlite.prepare(
      `SELECT * FROM doc_chunks WHERE page_id = ? ORDER BY chunk_index ASC`,
    );

    let totalPagesMigrated = 0;
    let totalChunksMigrated = 0;
    let totalVectorsMigrated = 0;

    for (const p of pages) {
      await client.query("BEGIN");
      const pageRes = await client.query(
        `
        INSERT INTO doc_pages (
          slug, title, description, top_section, sub_section,
          collection, source_md_url, web_url, local_path,
          content_hash, raw_char_count, last_synced_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::timestamptz)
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
          last_synced_at = EXCLUDED.last_synced_at
        RETURNING id::int
      `,
        [
          p.slug,
          p.title,
          p.description ?? "",
          p.top_section ?? "",
          p.sub_section ?? "",
          p.collection,
          p.source_md_url,
          p.web_url,
          p.local_path,
          p.content_hash,
          Number(p.raw_char_count ?? 0),
          String(p.last_synced_at),
        ],
      );
      const neonPageId = Number(pageRes.rows[0].id);

      await client.query(`DELETE FROM doc_chunks WHERE page_id = $1`, [neonPageId]);

      const chunks = chunksByPageStmt.all(Number(p.id)) as Array<Record<string, unknown>>;
      if (chunks.length > 0) {
        const batchSize = 100;
        for (let i = 0; i < chunks.length; i += batchSize) {
          const slice = chunks.slice(i, i + batchSize);
          const valuesSql: string[] = [];
          const params: unknown[] = [];
          let paramIdx = 1;

          for (const ch of slice) {
            const vec = decodeFloat32Blob(ch.embedding as Uint8Array | null);
            const vecLiteral = vec ? `[${vec.join(",")}]` : null;
            if (vecLiteral) totalVectorsMigrated++;
            valuesSql.push(
              `($${paramIdx++}, $${paramIdx++}, $${paramIdx++}, $${paramIdx++}, $${paramIdx++}, $${paramIdx++}, $${paramIdx++}::vector)`,
            );
            params.push(
              neonPageId,
              Number(ch.chunk_index),
              String(ch.heading_path),
              String(ch.anchor_slug ?? ""),
              String(ch.content),
              Number(ch.token_estimate ?? 0),
              vecLiteral,
            );
          }

          await client.query(
            `INSERT INTO doc_chunks (page_id, chunk_index, heading_path, anchor_slug, content, token_estimate, embedding) VALUES ${valuesSql.join(", ")}`,
            params,
          );
          totalChunksMigrated += slice.length;
        }
      }

      await client.query("COMMIT");
      totalPagesMigrated++;
      if (totalPagesMigrated % 40 === 0 || totalPagesMigrated === pages.length) {
        console.log(
          `   Migrated ${totalPagesMigrated}/${pages.length} pages (${totalChunksMigrated} chunks, ${totalVectorsMigrated} vectors)`,
        );
      }
    }

    console.log("3. Migrating chat sessions, messages, sync_runs, security_events, and eval_runs...");
    const sessions = sqlite.prepare(`SELECT * FROM chat_sessions`).all() as Array<
      Record<string, unknown>
    >;
    for (const s of sessions) {
      await client.query(
        `INSERT INTO chat_sessions (id, workspace_key, title, audience_mode, created_at, updated_at)
         VALUES ($1::uuid, $2, $3, $4, $5::timestamptz, $6::timestamptz)
         ON CONFLICT (id) DO NOTHING`,
        [s.id, s.workspace_key, s.title, s.audience_mode, s.created_at, s.updated_at],
      );
    }

    const messages = sqlite.prepare(`SELECT * FROM chat_messages`).all() as Array<
      Record<string, unknown>
    >;
    for (const m of messages) {
      await client.query(
        `INSERT INTO chat_messages (id, session_id, role, content, sources_json, rag_meta_json, created_at)
         VALUES ($1::uuid, $2::uuid, $3, $4, $5::jsonb, $6::jsonb, $7::timestamptz)
         ON CONFLICT (id) DO NOTHING`,
        [
          m.id,
          m.session_id,
          m.role,
          m.content,
          m.sources_json ?? "[]",
          m.rag_meta_json ?? null,
          m.created_at,
        ],
      );
    }

    const existingRuns = await client.query(`SELECT COUNT(*)::int AS cnt FROM sync_runs`);
    if (Number(existingRuns.rows[0].cnt) === 0) {
      const runs = sqlite
        .prepare(`SELECT * FROM sync_runs WHERE status = 'completed' ORDER BY id ASC`)
        .all() as Array<Record<string, unknown>>;
      for (const r of runs) {
        await client.query(
          `INSERT INTO sync_runs (mode, status, total_pages, added_pages, updated_pages, unchanged_pages, deleted_pages, total_chunks, error_message, started_at, finished_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::timestamptz, $11::timestamptz)`,
          [
            r.mode,
            r.status,
            Number(r.total_pages ?? 0),
            Number(r.added_pages ?? 0),
            Number(r.updated_pages ?? 0),
            Number(r.unchanged_pages ?? 0),
            Number(r.deleted_pages ?? 0),
            Number(r.total_chunks ?? 0),
            r.error_message ?? null,
            r.started_at,
            r.finished_at ?? null,
          ],
        );
      }

      const secEvents = sqlite.prepare(`SELECT * FROM security_events ORDER BY id ASC`).all() as Array<
        Record<string, unknown>
      >;
      for (const ev of secEvents) {
        await client.query(
          `INSERT INTO security_events (event_type, severity, input_excerpt, matched_rules_json, created_at)
           VALUES ($1, $2, $3, $4::jsonb, $5::timestamptz)`,
          [ev.event_type, ev.severity, ev.input_excerpt, ev.matched_rules_json ?? "[]", ev.created_at],
        );
      }

      const evalRuns = sqlite.prepare(`SELECT * FROM eval_runs ORDER BY id ASC`).all() as Array<
        Record<string, unknown>
      >;
      for (const er of evalRuns) {
        await client.query(
          `INSERT INTO eval_runs (suite_name, passed_count, total_count, results_json, created_at)
           VALUES ($1, $2, $3, $4::jsonb, $5::timestamptz)`,
          [
            er.suite_name,
            Number(er.passed_count),
            Number(er.total_count),
            er.results_json ?? "[]",
            er.created_at,
          ],
        );
      }
    }

    if (isNeonObjectStorageConfigured()) {
      const manifestPath = path.join(process.cwd(), "knowledge", "manifest.json");
      if (fs.existsSync(manifestPath)) {
        console.log("4. Archiving knowledge/manifest.json snapshot to Neon Object Storage...");
        const manifestRaw = fs.readFileSync(manifestPath, "utf8");
        const uploaded = await uploadToNeonBucket({
          key: "snapshots/manifest-latest.json",
          body: manifestRaw,
          contentType: "application/json",
        });
        console.log(`   Uploaded ${uploaded.key} to bucket "uploads"`);
      }
    }

    console.log(
      `Done! Neon Postgres now holds ${totalPagesMigrated} pages, ${totalChunksMigrated} chunks, and ${totalVectorsMigrated} vectors.`,
    );
  } catch (err) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // ignore
    }
    throw err;
  } finally {
    sqlite.close();
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Migration to Neon failed:", err);
  process.exit(1);
});
