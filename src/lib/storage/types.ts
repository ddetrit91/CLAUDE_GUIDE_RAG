import type { CollectionId } from "../docs-collections";

export type AudienceMode = "auto" | "beginner" | "pro";

export interface SourceCitation {
  citationId: string; // e.g. "S1"
  chunkId: number;
  pageId: number;
  slug: string;
  title: string;
  collection: CollectionId;
  headingPath: string;
  anchorSlug: string;
  webUrl: string;
  deepUrl: string;
  excerpt: string;
  vectorScore: number;
  keywordScore: number;
  rrfScore: number;
}

export interface RagMeta {
  driver: "local" | "neon";
  audienceMode: AudienceMode;
  collectionFilter: CollectionId | "all";
  retrievalMs: number;
  generationMs: number;
  candidateCount: number;
  selectedCount: number;
  topVectorScore: number;
  topRrfScore: number;
  wasAbstention: boolean;
  blockedByGuard: boolean;
  guardReasons: string[];
}

export interface UpsertPagePayload {
  slug: string;
  title: string;
  description: string;
  topSection: string;
  subSection: string;
  collection: CollectionId;
  sourceMdUrl: string;
  webUrl: string;
  localPath: string;
  contentHash: string;
  rawCharCount: number;
  chunks: Array<{
    chunkIndex: number;
    headingPath: string;
    anchorSlug: string;
    content: string;
    tokenEstimate: number;
    embedding: number[] | null;
  }>;
}

export interface StoredPageSummary {
  id: number;
  slug: string;
  title: string;
  description: string;
  topSection: string;
  subSection: string;
  collection: CollectionId;
  sourceMdUrl: string;
  webUrl: string;
  localPath: string;
  contentHash: string;
  rawCharCount: number;
  chunkCount: number;
  embeddedChunkCount: number;
  lastSyncedAt: string;
}

export interface StoredChunkDetail {
  id: number;
  pageId: number;
  chunkIndex: number;
  headingPath: string;
  anchorSlug: string;
  content: string;
  tokenEstimate: number;
  hasEmbedding: boolean;
}

export interface HybridSearchCandidate {
  chunkId: number;
  pageId: number;
  slug: string;
  title: string;
  collection: CollectionId;
  webUrl: string;
  headingPath: string;
  anchorSlug: string;
  content: string;
  vectorScore: number;
  keywordScore: number;
  rrfScore: number;
}

export interface SyncRunRecord {
  id: number;
  mode: "download-only" | "incremental" | "full";
  status: "running" | "completed" | "failed";
  totalPages: number;
  addedPages: number;
  updatedPages: number;
  unchangedPages: number;
  deletedPages: number;
  totalChunks: number;
  errorMessage: string | null;
  startedAt: string;
  finishedAt: string | null;
}

export interface ChatSessionRecord {
  id: string;
  workspaceKey: string;
  title: string;
  audienceMode: AudienceMode;
  createdAt: string;
  updatedAt: string;
  messageCount?: number;
}

export interface ChatMessageRecord {
  id: string;
  sessionId: string;
  role: "user" | "assistant";
  content: string;
  sources: SourceCitation[];
  ragMeta: RagMeta | null;
  createdAt: string;
}

export interface SecurityEventRecord {
  id: number;
  eventType: "prompt_injection" | "output_leak_guard" | "abstention";
  severity: "low" | "medium" | "high";
  inputExcerpt: string;
  matchedRules: string[];
  createdAt: string;
}

export interface EvalRunRecord {
  id: number;
  suiteName: string;
  passedCount: number;
  totalCount: number;
  results: unknown[];
  createdAt: string;
}

export interface KnowledgeStats {
  driver: "local" | "neon";
  totalPages: number;
  totalChunks: number;
  embeddedChunks: number;
  collectionCounts: Array<{
    collection: CollectionId;
    pages: number;
    chunks: number;
    embeddedChunks: number;
  }>;
  lastSync: SyncRunRecord | null;
}

export interface RagStorageAdapter {
  readonly driver: "local" | "neon";
  init(): Promise<void>;
  getStats(): Promise<KnowledgeStats>;
  listPages(options?: {
    collection?: CollectionId | "all";
    limit?: number;
  }): Promise<StoredPageSummary[]>;
  getPageBySlug(slug: string): Promise<{
    page: StoredPageSummary;
    chunks: StoredChunkDetail[];
  } | null>;
  getPageHashes(): Promise<Map<string, { id: number; contentHash: string; embeddedCount: number; chunkCount: number }>>;
  upsertPageWithChunks(payload: UpsertPagePayload): Promise<number>;
  deleteMissingPages(validSlugs: string[]): Promise<number>;
  createSyncRun(mode: SyncRunRecord["mode"]): Promise<number>;
  finishSyncRun(
    id: number,
    patch: Omit<SyncRunRecord, "id" | "mode" | "startedAt">,
  ): Promise<void>;
  listSyncRuns(limit?: number): Promise<SyncRunRecord[]>;

  hybridSearch(params: {
    queryText: string;
    queryEmbedding: number[] | null;
    collection?: CollectionId | "all";
    limit?: number;
  }): Promise<HybridSearchCandidate[]>;

  listSessions(workspaceKey: string): Promise<ChatSessionRecord[]>;
  createSession(params: {
    id: string;
    workspaceKey: string;
    title: string;
    audienceMode: AudienceMode;
  }): Promise<ChatSessionRecord>;
  getSessionWithMessages(id: string): Promise<{
    session: ChatSessionRecord;
    messages: ChatMessageRecord[];
  } | null>;
  updateSession(
    id: string,
    patch: Partial<Pick<ChatSessionRecord, "title" | "audienceMode">>,
  ): Promise<void>;
  deleteSession(id: string): Promise<void>;
  appendMessage(message: Omit<ChatMessageRecord, "createdAt">): Promise<ChatMessageRecord>;

  logSecurityEvent(event: Omit<SecurityEventRecord, "id" | "createdAt">): Promise<void>;
  listSecurityEvents(limit?: number): Promise<SecurityEventRecord[]>;

  saveEvalRun(run: Omit<EvalRunRecord, "id" | "createdAt">): Promise<number>;
  listEvalRuns(limit?: number): Promise<EvalRunRecord[]>;
}
