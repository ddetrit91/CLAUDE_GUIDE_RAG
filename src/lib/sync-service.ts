import {
  computeSha256,
  fetchMarkdownPage,
  fetchRuDocsIndex,
  readLocalDocMarkdown,
  readLocalManifest,
  writeLocalDocFile,
  writeLocalManifest,
  type DocCatalogEntry,
  type LocalDocManifestItem,
} from "./docs-fetcher";
import { embedDocumentTexts, hasGeminiApiKey } from "./gemini";
import { chunkMarkdownDocument } from "./markdown-chunker";
import { isNeonObjectStorageConfigured, uploadToNeonBucket } from "./neon-services";
import type { RagStorageAdapter, SyncRunRecord } from "./storage/types";

const PRIORITY_SLUGS = [
  "overview",
  "quickstart",
  "how-claude-code-works",
  "features-overview",
  "memory",
  "hooks-guide",
  "settings",
  "commands",
  "sub-agents",
  "skills",
  "mcp-quickstart",
  "troubleshooting",
  "plugins/overview",
  "agent-sdk/overview",
  "claude-directory",
  "sessions",
  "common-workflows",
  "best-practices",
  "platforms",
  "setup",
  "third-party-integrations",
  "permissions",
  "plugins/create",
  "mcp",
];

const DEFERRED_SLUGS = new Set(["changelog", "errors", "settings-reference"]);

function sortCatalogByPriority(entries: DocCatalogEntry[]): DocCatalogEntry[] {
  const priorityMap = new Map(PRIORITY_SLUGS.map((slug, idx) => [slug, idx]));
  return [...entries].sort((a, b) => {
    const aPri = priorityMap.get(a.slug);
    const bPri = priorityMap.get(b.slug);
    if (aPri !== undefined && bPri !== undefined) return aPri - bPri;
    if (aPri !== undefined) return -1;
    if (bPri !== undefined) return 1;
    const aDef = DEFERRED_SLUGS.has(a.slug) ? 1 : 0;
    const bDef = DEFERRED_SLUGS.has(b.slug) ? 1 : 0;
    return aDef - bDef;
  });
}

export interface SyncProgressEvent {
  phase: "index" | "fetching" | "embedding" | "cleanup" | "done" | "error";
  processed: number;
  total: number;
  currentTitle?: string;
  added: number;
  updated: number;
  unchanged: number;
  deleted: number;
  totalChunks: number;
  message: string;
}

export interface SyncOptions {
  mode?: SyncRunRecord["mode"];
  skipFetch?: boolean;
  maxEmbedPages?: number;
  onProgress?: (event: SyncProgressEvent) => void;
}

/**
 * Downloads official Russian Claude Code Markdown docs into knowledge/ collections,
 * chunks changed pages, and updates embeddings only for new or modified pages.
 */
export async function syncOfficialKnowledgeBase(
  storage: RagStorageAdapter,
  options?: SyncOptions,
): Promise<SyncRunRecord> {
  let mode: SyncRunRecord["mode"] = options?.mode ?? "incremental";
  if (mode !== "download-only" && !hasGeminiApiKey()) {
    mode = "download-only";
  }

  const emit = options?.onProgress ?? (() => {});
  const runId = await storage.createSyncRun(mode);

  let added = 0;
  let updated = 0;
  let unchanged = 0;
  let deleted = 0;
  let totalChunks = 0;
  let totalPages = 0;

  try {
    emit({
      phase: "index",
      processed: 0,
      total: 0,
      added: 0,
      updated: 0,
      unchanged: 0,
      deleted: 0,
      totalChunks: 0,
      message: "Загрузка индекса документации code.claude.com/docs/_llms/ru.txt…",
    });

    const rawCatalog = options?.skipFetch
      ? await readLocalManifest()
      : await fetchRuDocsIndex();
    const catalog = sortCatalogByPriority(
      rawCatalog.length > 0 ? rawCatalog : await fetchRuDocsIndex(),
    );
    totalPages = catalog.length;
    const existingHashes = await storage.getPageHashes();
    const manifestItems: LocalDocManifestItem[] = [];

    const concurrency = 5;
    let processed = 0;
    let embeddedPagesInRun = 0;
    const maxEmbedPages = options?.maxEmbedPages ?? Number.POSITIVE_INFINITY;
    const validSlugs: string[] = [];
    const skippedErrors: string[] = [];

    for (let i = 0; i < catalog.length; i += concurrency) {
      const slice = catalog.slice(i, i + concurrency);

      const downloadedSlice = await Promise.all(
        slice.map(async (entry) => {
          if (options?.skipFetch) {
            const localMd = await readLocalDocMarkdown(entry.collection, entry.slug);
            if (localMd !== null) {
              const localPath = `knowledge/${entry.collection}/${entry.slug}.md`;
              return {
                entry,
                markdown: localMd,
                relativePath: localPath,
                contentHash: computeSha256(localMd),
                usedFallback: false,
                error: null,
              };
            }
          }
          const enFallbackUrl = entry.sourceMdUrl.replace("/docs/ru/", "/docs/en/");
          try {
            const { markdown, usedFallback } = await fetchMarkdownPage(
              entry.sourceMdUrl,
              enFallbackUrl,
            );
            const { relativePath, contentHash } = await writeLocalDocFile(entry, markdown);
            return { entry, markdown, relativePath, contentHash, usedFallback, error: null };
          } catch (err) {
            return {
              entry,
              markdown: null,
              relativePath: "",
              contentHash: "",
              usedFallback: false,
              error: err instanceof Error ? err.message : String(err),
            };
          }
        }),
      );

      for (const item of downloadedSlice) {
        processed++;
        if (item.error || item.markdown === null) {
          skippedErrors.push(`${item.entry.slug}: ${item.error}`);
          emit({
            phase: "fetching",
            processed,
            total: totalPages,
            currentTitle: item.entry.title,
            added,
            updated,
            unchanged,
            deleted,
            totalChunks,
            message: `Пропущено (ошибка источника): ${item.entry.title} — ${item.error}`,
          });
          continue;
        }

        const { entry, markdown, relativePath, contentHash, usedFallback } = item;
        validSlugs.push(entry.slug);
        manifestItems.push({
          ...entry,
          localPath: relativePath,
          contentHash,
          rawCharCount: markdown.length,
          downloadedAt: new Date().toISOString(),
        });

        const existing = existingHashes.get(entry.slug);
        const alreadyEmbedded =
          existing && existing.chunkCount > 0 && existing.embeddedCount === existing.chunkCount;

        const isUnchanged =
          mode === "incremental" &&
          existing?.contentHash === contentHash &&
          alreadyEmbedded;

        const isUnchangedDownloadOnly =
          mode === "download-only" &&
          existing?.contentHash === contentHash &&
          existing.chunkCount > 0;

        if (isUnchanged || isUnchangedDownloadOnly) {
          unchanged++;
          totalChunks += existing.chunkCount;
          emit({
            phase: "fetching",
            processed,
            total: totalPages,
            currentTitle: entry.title,
            added,
            updated,
            unchanged,
            deleted,
            totalChunks,
            message: `Без изменений: ${entry.title}`,
          });
          continue;
        }

        const chunks = chunkMarkdownDocument({
          title: entry.title,
          collection: entry.collection,
          rawMarkdown: markdown,
        });

        let embeddings: Array<number[] | null> = chunks.map(() => null);
        const canEmbedMore =
          mode !== "download-only" &&
          chunks.length > 0 &&
          embeddedPagesInRun < maxEmbedPages;
        if (canEmbedMore) {
          emit({
            phase: "embedding",
            processed,
            total: totalPages,
            currentTitle: entry.title,
            added,
            updated,
            unchanged,
            deleted,
            totalChunks,
            message: `Генерация эмбеддингов (${chunks.length} чанков): ${entry.title}`,
          });
          const vectors = await embedDocumentTexts(chunks.map((c) => c.embeddingText));
          embeddings = vectors;
          embeddedPagesInRun++;
        } else if (
          mode === "incremental" &&
          existing?.contentHash === contentHash &&
          existing.chunkCount > 0 &&
          embeddedPagesInRun >= maxEmbedPages
        ) {
          // Preserve existing chunks without wiping if we simply reached maxEmbedPages cap
          unchanged++;
          totalChunks += existing.chunkCount;
          continue;
        }

        await storage.upsertPageWithChunks({
          slug: entry.slug,
          title: entry.title,
          description: entry.description,
          topSection: entry.topSection,
          subSection: entry.subSection,
          collection: entry.collection,
          sourceMdUrl: entry.sourceMdUrl,
          webUrl: entry.webUrl,
          localPath: relativePath,
          contentHash: computeSha256(markdown),
          rawCharCount: markdown.length,
          chunks: chunks.map((c, idx) => ({
            chunkIndex: c.chunkIndex,
            headingPath: c.headingPath,
            anchorSlug: c.anchorSlug,
            content: c.content,
            tokenEstimate: c.tokenEstimate,
            embedding: embeddings[idx] ?? null,
          })),
        });

        if (existing) updated++;
        else added++;
        totalChunks += chunks.length;

        emit({
          phase: mode === "download-only" ? "fetching" : "embedding",
          processed,
          total: totalPages,
          currentTitle: entry.title,
          added,
          updated,
          unchanged,
          deleted,
          totalChunks,
          message: `${existing ? "Обновлён" : "Добавлен"}${usedFallback ? " (EN fallback)" : ""}: ${entry.title} (${chunks.length} чанков)`,
        });
      }
    }

    emit({
      phase: "cleanup",
      processed: totalPages,
      total: totalPages,
      added,
      updated,
      unchanged,
      deleted,
      totalChunks,
      message: "Сохранение манифеста knowledge/manifest.json и очистка устаревших страниц…",
    });

    await writeLocalManifest(manifestItems);
    if (isNeonObjectStorageConfigured()) {
      try {
        await uploadToNeonBucket({
          key: "snapshots/manifest-latest.json",
          body: JSON.stringify(
            {
              updatedAt: new Date().toISOString(),
              totalPages: validSlugs.length,
              totalChunks,
              items: manifestItems,
            },
            null,
            2,
          ),
          contentType: "application/json",
        });
      } catch (err) {
        console.warn("[sync-service] Neon Object Storage snapshot skipped:", err);
      }
    }
    deleted = await storage.deleteMissingPages(validSlugs);

    const finishedAt = new Date().toISOString();
    const warningNote =
      skippedErrors.length > 0 ? `Пропущено ${skippedErrors.length}: ${skippedErrors[0]}` : null;
    await storage.finishSyncRun(runId, {
      status: "completed",
      totalPages: validSlugs.length,
      addedPages: added,
      updatedPages: updated,
      unchangedPages: unchanged,
      deletedPages: deleted,
      totalChunks,
      errorMessage: warningNote,
      finishedAt,
    });

    emit({
      phase: "done",
      processed: totalPages,
      total: totalPages,
      added,
      updated,
      unchanged,
      deleted,
      totalChunks,
      message:
        mode === "download-only"
          ? `Скачано ${validSlugs.length} документов (${totalChunks} чанков). Для расчёта векторных эмбеддингов добавьте GEMINI_API_KEY.`
          : `Синхронизация завершена: ${validSlugs.length} страниц, ${totalChunks} чанков с эмбеддингами.`,
    });

    return {
      id: runId,
      mode,
      status: "completed",
      totalPages: validSlugs.length,
      addedPages: added,
      updatedPages: updated,
      unchangedPages: unchanged,
      deletedPages: deleted,
      totalChunks,
      errorMessage: warningNote,
      startedAt: finishedAt,
      finishedAt,
    };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    const finishedAt = new Date().toISOString();
    await storage.finishSyncRun(runId, {
      status: "failed",
      totalPages,
      addedPages: added,
      updatedPages: updated,
      unchangedPages: unchanged,
      deletedPages: deleted,
      totalChunks,
      errorMessage: errMsg,
      finishedAt,
    });

    emit({
      phase: "error",
      processed: added + updated + unchanged,
      total: totalPages,
      added,
      updated,
      unchanged,
      deleted,
      totalChunks,
      message: `Ошибка синхронизации: ${errMsg}`,
    });
    throw error;
  }
}
