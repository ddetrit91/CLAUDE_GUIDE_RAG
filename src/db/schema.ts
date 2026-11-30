import {
  bigint,
  customType,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
  vector,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

const tsvector = customType<{ data: string }>({
  dataType() {
    return "tsvector";
  },
});

export const docPages = pgTable(
  "doc_pages",
  {
    id: bigint("id", { mode: "number" }).generatedByDefaultAsIdentity().primaryKey(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    topSection: text("top_section").notNull().default(""),
    subSection: text("sub_section").notNull().default(""),
    collection: text("collection").notNull(),
    sourceMdUrl: text("source_md_url").notNull(),
    webUrl: text("web_url").notNull(),
    localPath: text("local_path").notNull(),
    contentHash: text("content_hash").notNull(),
    rawCharCount: integer("raw_char_count").notNull().default(0),
    lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("idx_doc_pages_collection").on(table.collection)],
);

export const docChunks = pgTable(
  "doc_chunks",
  {
    id: bigint("id", { mode: "number" }).generatedByDefaultAsIdentity().primaryKey(),
    pageId: bigint("page_id", { mode: "number" })
      .notNull()
      .references(() => docPages.id, { onDelete: "cascade" }),
    chunkIndex: integer("chunk_index").notNull(),
    headingPath: text("heading_path").notNull(),
    anchorSlug: text("anchor_slug").notNull().default(""),
    content: text("content").notNull(),
    tokenEstimate: integer("token_estimate").notNull().default(0),
    embedding: vector("embedding", { dimensions: 1536 }),
    searchTsv: tsvector("search_tsv").generatedAlwaysAs(
      sql`setweight(to_tsvector('russian', coalesce("heading_path", '')), 'A') || setweight(to_tsvector('russian', "content"), 'B') || setweight(to_tsvector('simple', coalesce("heading_path", '') || ' ' || "content"), 'C')`,
    ),
  },
  (table) => [
    index("idx_doc_chunks_page_id").on(table.pageId),
    index("idx_doc_chunks_embedding_hnsw").using(
      "hnsw",
      table.embedding.op("vector_cosine_ops"),
    ),
    index("idx_doc_chunks_tsv_gin").using("gin", table.searchTsv),
  ],
);

export const syncRuns = pgTable("sync_runs", {
  id: bigint("id", { mode: "number" }).generatedByDefaultAsIdentity().primaryKey(),
  mode: text("mode").notNull(),
  status: text("status").notNull(),
  totalPages: integer("total_pages").notNull().default(0),
  addedPages: integer("added_pages").notNull().default(0),
  updatedPages: integer("updated_pages").notNull().default(0),
  unchangedPages: integer("unchanged_pages").notNull().default(0),
  deletedPages: integer("deleted_pages").notNull().default(0),
  totalChunks: integer("total_chunks").notNull().default(0),
  errorMessage: text("error_message"),
  startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
});

export const chatSessions = pgTable(
  "chat_sessions",
  {
    id: uuid("id").primaryKey(),
    workspaceKey: text("workspace_key").notNull(),
    title: text("title").notNull(),
    audienceMode: text("audience_mode").notNull().default("auto"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("idx_chat_sessions_workspace").on(table.workspaceKey, table.updatedAt)],
);

export const chatMessages = pgTable(
  "chat_messages",
  {
    id: uuid("id").primaryKey(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => chatSessions.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
    content: text("content").notNull(),
    sourcesJson: jsonb("sources_json").notNull().default([]),
    ragMetaJson: jsonb("rag_meta_json"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("idx_chat_messages_session").on(table.sessionId, table.createdAt)],
);

export const securityEvents = pgTable("security_events", {
  id: bigint("id", { mode: "number" }).generatedByDefaultAsIdentity().primaryKey(),
  eventType: text("event_type").notNull(),
  severity: text("severity").notNull(),
  inputExcerpt: text("input_excerpt").notNull(),
  matchedRulesJson: jsonb("matched_rules_json").notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const evalRuns = pgTable("eval_runs", {
  id: bigint("id", { mode: "number" }).generatedByDefaultAsIdentity().primaryKey(),
  suiteName: text("suite_name").notNull(),
  passedCount: integer("passed_count").notNull(),
  totalCount: integer("total_count").notNull(),
  resultsJson: jsonb("results_json").notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
