import type { CollectionId } from "../docs-collections";
import { embedQueryText, hasGeminiApiKey } from "../gemini";
import { extractSearchTokens } from "../storage/rrf";
import type {
  HybridSearchCandidate,
  RagStorageAdapter,
  SourceCitation,
} from "../storage/types";

export const MIN_VECTOR_SIMILARITY = 0.48;
export const MAX_CITATIONS = 6;
export const MAX_CHUNKS_PER_PAGE = 2;

export interface RetrievalOutcome {
  sources: SourceCitation[];
  chunkTextsById: Map<number, HybridSearchCandidate>;
  rawCandidatesCount: number;
  topVectorScore: number;
  topRrfScore: number;
  retrievalMs: number;
  kbEmpty: boolean;
  wasAbstention: boolean;
  abstentionReason: string | null;
}

function buildDeepUrl(webUrl: string, anchorSlug: string): string {
  if (!anchorSlug) return webUrl;
  return `${webUrl}#${encodeURIComponent(anchorSlug)}`;
}

function makeExcerpt(content: string, maxLen = 280): string {
  const compact = content.replace(/\s+/g, " ").trim();
  if (compact.length <= maxLen) return compact;
  return `${compact.slice(0, maxLen - 1).trimEnd()}…`;
}

function countQueryTokenHits(queryText: string, candidates: HybridSearchCandidate[]): number {
  const tokens = extractSearchTokens(queryText)
    .map((t) => t.toLowerCase())
    .filter((t) => t.length >= 3);
  if (tokens.length === 0 || candidates.length === 0) return 0;

  const topBlob = candidates
    .slice(0, 4)
    .map((c) => `${c.title} ${c.headingPath} ${c.content}`.toLowerCase())
    .join("\n");

  let hits = 0;
  for (const tok of tokens) {
    if (topBlob.includes(tok)) hits++;
  }
  return hits;
}

/**
 * Executes Hybrid Vector + BM25/FTS retrieval with diversity cap and Confidence Gate.
 */
export async function retrieveRelevantContext(params: {
  storage: RagStorageAdapter;
  queryText: string;
  collection?: CollectionId | "all";
  requireEmbeddings?: boolean;
}): Promise<RetrievalOutcome> {
  const started = performance.now();
  const stats = await params.storage.getStats();

  if (stats.totalChunks === 0) {
    return {
      sources: [],
      chunkTextsById: new Map(),
      rawCandidatesCount: 0,
      topVectorScore: 0,
      topRrfScore: 0,
      retrievalMs: Math.round(performance.now() - started),
      kbEmpty: true,
      wasAbstention: true,
      abstentionReason:
        "База знаний ещё не проиндексирована. Перейдите в раздел «База знаний» и запустите синхронизацию документации.",
    };
  }

  let queryEmbedding: number[] | null = null;
  if (stats.embeddedChunks > 0 && hasGeminiApiKey()) {
    queryEmbedding = await embedQueryText(params.queryText);
  } else if (params.requireEmbeddings && stats.embeddedChunks === 0) {
    return {
      sources: [],
      chunkTextsById: new Map(),
      rawCandidatesCount: 0,
      topVectorScore: 0,
      topRrfScore: 0,
      retrievalMs: Math.round(performance.now() - started),
      kbEmpty: true,
      wasAbstention: true,
      abstentionReason:
        "Скачано документов: " +
        stats.totalPages +
        ", но векторные эмбеддинги ещё не сгенерированы. Добавьте GEMINI_API_KEY и нажмите «Запустить векторизацию» в разделе «База знаний».",
    };
  }

  const candidates = await params.storage.hybridSearch({
    queryText: params.queryText,
    queryEmbedding,
    collection: params.collection ?? "all",
    limit: 18,
  });

  // Diversity cap: avoid saturating all 6 slots with chunks from a single giant reference file
  const selected: HybridSearchCandidate[] = [];
  const perSlugCount = new Map<string, number>();

  for (const cand of candidates) {
    const count = perSlugCount.get(cand.slug) ?? 0;
    if (count >= MAX_CHUNKS_PER_PAGE) continue;
    perSlugCount.set(cand.slug, count + 1);
    selected.push(cand);
    if (selected.length >= MAX_CITATIONS) break;
  }

  const topVectorScore = selected.reduce(
    (max, item) => Math.max(max, item.vectorScore),
    0,
  );
  const topKeywordScore = selected.reduce(
    (max, item) => Math.max(max, item.keywordScore),
    0,
  );
  const topRrfScore = selected[0]?.rrfScore ?? 0;
  const tokenHits = countQueryTokenHits(params.queryText, selected);

  // Confidence Gate: prevent hallucinating when neither vector similarity nor exact keyword evidence holds
  let wasAbstention = false;
  let abstentionReason: string | null = null;

  if (selected.length === 0) {
    wasAbstention = true;
    abstentionReason =
      "В загруженной официальной документации Anthropic Claude Code не найдено фрагментов, релевантных вашему запросу.";
  } else if (queryEmbedding !== null) {
    const lowSemantic = topVectorScore < MIN_VECTOR_SIMILARITY;
    const weakKeywords = topKeywordScore < 1.25 && tokenHits < 2;
    if (lowSemantic && weakKeywords) {
      wasAbstention = true;
      abstentionReason =
        "В загруженной официальной документации Claude Code нет подтверждённых сведений по этой теме (релевантность найденных фрагментов ниже порога достоверности).";
    }
  }

  const sources: SourceCitation[] = selected.map((item, idx) => ({
    citationId: `S${idx + 1}`,
    chunkId: item.chunkId,
    pageId: item.pageId,
    slug: item.slug,
    title: item.title,
    collection: item.collection,
    headingPath: item.headingPath,
    anchorSlug: item.anchorSlug,
    webUrl: item.webUrl,
    deepUrl: buildDeepUrl(item.webUrl, item.anchorSlug),
    excerpt: makeExcerpt(item.content),
    vectorScore: Number(item.vectorScore.toFixed(4)),
    keywordScore: Number(item.keywordScore.toFixed(4)),
    rrfScore: Number(item.rrfScore.toFixed(5)),
  }));

  const chunkTextsById = new Map<number, HybridSearchCandidate>(
    selected.map((item) => [item.chunkId, item]),
  );

  return {
    sources,
    chunkTextsById,
    rawCandidatesCount: candidates.length,
    topVectorScore: Number(topVectorScore.toFixed(4)),
    topRrfScore: Number(topRrfScore.toFixed(5)),
    retrievalMs: Math.round(performance.now() - started),
    kbEmpty: false,
    wasAbstention,
    abstentionReason,
  };
}
