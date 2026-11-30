import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { CollectionId, resolveCollection } from "./docs-collections";

export const OFFICIAL_RU_INDEX_URL = "https://code.claude.com/docs/_llms/ru.txt";
export const KNOWLEDGE_DIR = path.join(process.cwd(), "knowledge");
export const MANIFEST_PATH = path.join(KNOWLEDGE_DIR, "manifest.json");

export interface DocCatalogEntry {
  slug: string;
  title: string;
  description: string;
  topSection: string;
  subSection: string;
  collection: CollectionId;
  sourceMdUrl: string;
  webUrl: string;
}

export interface LocalDocManifestItem extends DocCatalogEntry {
  localPath: string;
  contentHash: string;
  rawCharCount: number;
  downloadedAt: string;
}

const LINK_REGEX = /^-\s+\[([^\]]+)\]\((https:\/\/code\.claude\.com\/docs\/ru\/([^\s)]+)\.md)\)(?::\s*(.*))?$/;

export function parseRuDocsIndex(indexMarkdown: string): DocCatalogEntry[] {
  const lines = indexMarkdown.split(/\r?\n/);
  let topSection = "Начало работы";
  let subSection = "Начало работы";
  const seen = new Set<string>();
  const entries: DocCatalogEntry[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith("### ")) {
      topSection = line.slice(4).trim();
      subSection = topSection;
      continue;
    }

    if (line.startsWith("#### ")) {
      subSection = line.slice(5).trim();
      continue;
    }

    const match = line.match(LINK_REGEX);
    if (!match) continue;

    const title = match[1].trim();
    const sourceMdUrl = match[2].trim();
    const slug = match[3].trim();
    const description = (match[4] ?? "").trim();

    if (seen.has(slug)) continue;
    seen.add(slug);

    const collection = resolveCollection(topSection, subSection, slug);
    const webUrl = `https://code.claude.com/docs/ru/${slug}`;

    entries.push({
      slug,
      title,
      description,
      topSection,
      subSection,
      collection,
      sourceMdUrl,
      webUrl,
    });
  }

  return entries;
}

export async function fetchRuDocsIndex(): Promise<DocCatalogEntry[]> {
  const response = await fetch(OFFICIAL_RU_INDEX_URL, {
    headers: { "User-Agent": "ClaudeGuideRAG/1.0" },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(
      `Failed to fetch official docs index (${response.status} ${response.statusText})`,
    );
  }
  const text = await response.text();
  const entries = parseRuDocsIndex(text);
  if (entries.length === 0) {
    throw new Error("Official docs index returned 0 parseable documentation links");
  }
  return entries;
}

export async function fetchMarkdownPage(
  url: string,
  fallbackUrl?: string,
): Promise<{ markdown: string; fetchedUrl: string; usedFallback: boolean }> {
  const tryUrl = async (targetUrl: string): Promise<string> => {
    let lastErr: unknown;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const response = await fetch(targetUrl, {
          headers: {
            "User-Agent": "ClaudeGuideRAG/1.0",
            Accept: "text/markdown, text/plain, */*",
          },
          cache: "no-store",
          signal: AbortSignal.timeout(20_000),
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status} fetching ${targetUrl}`);
        }
        return await response.text();
      } catch (error) {
        lastErr = error;
        if (attempt < 3) {
          await new Promise((r) => setTimeout(r, attempt * 500));
        }
      }
    }
    throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
  };

  try {
    const markdown = await tryUrl(url);
    return { markdown, fetchedUrl: url, usedFallback: false };
  } catch (primaryErr) {
    if (fallbackUrl && fallbackUrl !== url) {
      const markdown = await tryUrl(fallbackUrl);
      return { markdown, fetchedUrl: fallbackUrl, usedFallback: true };
    }
    throw primaryErr;
  }
}

export function computeSha256(text: string): string {
  return crypto.createHash("sha256").update(text, "utf8").digest("hex");
}

export function getLocalDocAbsolutePath(collection: CollectionId, slug: string): string {
  const safeParts = slug.split("/").filter((seg) => seg && seg !== "." && seg !== "..");
  return path.join(KNOWLEDGE_DIR, collection, `${safeParts.join(path.sep)}.md`);
}

function isReadOnlyFsError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = (error as { code?: string }).code;
  return code === "EROFS" || code === "EACCES" || code === "EPERM";
}

export async function writeLocalDocFile(
  entry: DocCatalogEntry,
  markdown: string,
): Promise<{ relativePath: string; contentHash: string }> {
  const absPath = getLocalDocAbsolutePath(entry.collection, entry.slug);
  const relativePath = path.relative(process.cwd(), absPath).replace(/\\/g, "/");
  const contentHash = computeSha256(markdown);

  if (process.env.VERCEL === "1") {
    return { relativePath, contentHash };
  }

  try {
    await fs.mkdir(path.dirname(absPath), { recursive: true });
    await fs.writeFile(absPath, markdown, "utf8");
  } catch (error) {
    if (!isReadOnlyFsError(error)) {
      throw error;
    }
  }

  return {
    relativePath,
    contentHash,
  };
}

export async function readLocalManifest(): Promise<LocalDocManifestItem[]> {
  try {
    const raw = await fs.readFile(MANIFEST_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed.items) ? parsed.items : [];
  } catch {
    return [];
  }
}

export async function writeLocalManifest(items: LocalDocManifestItem[]): Promise<void> {
  if (process.env.VERCEL === "1") {
    return;
  }

  const payload = {
    sourceIndex: OFFICIAL_RU_INDEX_URL,
    updatedAt: new Date().toISOString(),
    totalPages: items.length,
    items,
  };

  try {
    await fs.mkdir(KNOWLEDGE_DIR, { recursive: true });
    await fs.writeFile(MANIFEST_PATH, JSON.stringify(payload, null, 2), "utf8");
  } catch (error) {
    if (!isReadOnlyFsError(error)) {
      throw error;
    }
  }
}

export async function readLocalDocMarkdown(
  collection: CollectionId,
  slug: string,
): Promise<string | null> {
  try {
    const absPath = getLocalDocAbsolutePath(collection, slug);
    return await fs.readFile(absPath, "utf8");
  } catch {
    return null;
  }
}
