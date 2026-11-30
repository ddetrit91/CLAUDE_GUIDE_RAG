const STOPWORDS = new Set([
  "и", "в", "во", "не", "что", "он", "на", "я", "с", "со", "как", "а", "то", "все",
  "она", "так", "его", "но", "да", "ты", "к", "у", "же", "вы", "за", "бы", "по",
  "только", "ее", "мне", "было", "вот", "от", "меня", "еще", "нет", "о", "из",
  "ему", "теперь", "когда", "даже", "ну", "вдруг", "ли", "если", "уже", "или",
  "ни", "быть", "был", "него", "до", "вас", "нибудь", "опять", "уж", "вам",
  "ведь", "там", "потом", "себя", "ничего", "ей", "может", "они", "тут", "где",
  "есть", "надо", "ней", "для", "мы", "тебя", "их", "чем", "была", "сам", "чтоб",
  "без", "будто", "чего", "раз", "тоже", "себе", "под", "будет", "ж", "тогда",
  "кто", "этот", "того", "потому", "этого", "какой", "совсем", "ним", "здесь",
  "этом", "один", "почти", "мой", "тем", "чтобы", "нее", "сейчас", "были",
  "куда", "зачем", "всех", "никогда", "можно", "при", "наконец", "два", "об",
  "другой", "хоть", "после", "над", "больше", "тот", "через", "эти", "нас",
  "про", "всего", "них", "какая", "много", "разве", "три", "эту", "моя", "впрочем",
  "хорошо", "свою", "этой", "перед", "иногда", "лучше", "чуть", "том", "нельзя",
  "такой", "им", "более", "всегда", "конечно", "всю", "между", "the", "a", "an",
  "is", "are", "how", "what", "why", "in", "on", "for", "to", "with", "of",
]);

/**
 * Extracts normalized search tokens preserving CLI flags (--resume), slash commands (/compact),
 * and dotted filenames (CLAUDE.md, settings.json).
 */
export function extractSearchTokens(query: string): string[] {
  const rawTokens = query.match(/--?[a-zA-Z0-9_-]+|\/[a-zA-Z0-9_-]+|[\p{L}\p{N}._-]+/gu) ?? [];
  const unique: string[] = [];
  const seen = new Set<string>();

  for (const raw of rawTokens) {
    const cleaned = raw.replace(/^[.,;:!?()[\]{}"'`]+|[.,;:!?()[\]{}"'`]+$/g, "").trim();
    if (!cleaned || cleaned.length < 2) continue;
    const lower = cleaned.toLowerCase();
    if (STOPWORDS.has(lower)) continue;
    if (seen.has(lower)) continue;
    seen.add(lower);
    unique.push(cleaned);
    if (unique.length >= 16) break;
  }

  return unique;
}

/**
 * Builds a safe SQLite FTS5 MATCH query string joined with OR.
 */
export function buildSqliteFtsQuery(query: string): string {
  const tokens = extractSearchTokens(query);
  if (tokens.length === 0) return "";
  return tokens
    .map((t) => `"${t.replace(/"/g, '""')}"`)
    .join(" OR ");
}

/**
 * Computes unit-normalized Float32Array for fast exact cosine dot products.
 */
export function normalizeVector(vec: number[]): Float32Array {
  const out = new Float32Array(vec.length);
  let normSq = 0;
  for (let i = 0; i < vec.length; i++) {
    const v = vec[i];
    normSq += v * v;
  }
  const norm = Math.sqrt(normSq);
  if (norm === 0) return out;
  for (let i = 0; i < vec.length; i++) {
    out[i] = vec[i] / norm;
  }
  return out;
}

export function cosineDot(a: Float32Array, b: Float32Array): number {
  const len = Math.min(a.length, b.length);
  let sum = 0;
  for (let i = 0; i < len; i++) {
    sum += a[i] * b[i];
  }
  return sum;
}

/**
 * Combines ranked vector & keyword candidates using Reciprocal Rank Fusion (k = 60).
 */
export function fuseWithRrf<
  T extends {
    chunkId: number;
    title: string;
    headingPath: string;
    vectorScore: number;
    keywordScore: number;
  },
>(params: {
  vectorRanked: T[];
  keywordRanked: T[];
  queryText: string;
  k?: number;
}): Array<T & { rrfScore: number }> {
  const rrfK = params.k ?? 60;
  const merged = new Map<number, T & { rrfScore: number }>();
  const queryLower = params.queryText.toLowerCase();
  const tokens = extractSearchTokens(params.queryText).map((t) => t.toLowerCase());

  params.vectorRanked.forEach((item, index) => {
    const rank = index + 1;
    const prev = merged.get(item.chunkId);
    const contrib = 1.15 / (rrfK + rank); // slight semantic weight
    if (prev) {
      prev.vectorScore = Math.max(prev.vectorScore, item.vectorScore);
      prev.rrfScore += contrib;
    } else {
      merged.set(item.chunkId, { ...item, rrfScore: contrib });
    }
  });

  params.keywordRanked.forEach((item, index) => {
    const rank = index + 1;
    const prev = merged.get(item.chunkId);
    const contrib = 1.0 / (rrfK + rank);
    if (prev) {
      prev.keywordScore = Math.max(prev.keywordScore, item.keywordScore);
      prev.rrfScore += contrib;
    } else {
      merged.set(item.chunkId, { ...item, rrfScore: contrib });
    }
  });

  // Apply gentle structural boost when exact CLI token / title phrase appears in heading or title
  for (const item of merged.values()) {
    const headerBlob = `${item.title} ${item.headingPath}`.toLowerCase();
    let headerMatches = 0;
    for (const tok of tokens) {
      if (headerBlob.includes(tok)) headerMatches++;
    }
    if (headerMatches > 0) {
      item.rrfScore += Math.min(0.012, headerMatches * 0.003);
    }
    if (queryLower.length >= 6 && headerBlob.includes(queryLower)) {
      item.rrfScore += 0.01;
    }
  }

  return Array.from(merged.values()).sort((a, b) => b.rrfScore - a.rrfScore);
}
