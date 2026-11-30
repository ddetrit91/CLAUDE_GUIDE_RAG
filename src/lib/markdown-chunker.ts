import { CollectionId, getCollectionLabel } from "./docs-collections";

export interface DocChunkInput {
  chunkIndex: number;
  headingPath: string;
  anchorSlug: string;
  content: string;
  tokenEstimate: number;
  embeddingText: string;
}

interface SectionBlock {
  headingPath: string;
  anchorSlug: string;
  body: string;
}

const DEFAULT_MAX_CHARS = 2400;
const DEFAULT_OVERLAP_CHARS = 200;

/**
 * Strips Mintlify llms boilerplate banner and normalizes code fence metadata & callout tags.
 */
export function cleanMintlifyMarkdown(rawMarkdown: string): string {
  let text = rawMarkdown.replace(/\r\n/g, "\n");

  // Strip the top Documentation Index blockquote injected on every code.claude.com .md file
  text = text.replace(
    /^>\s*##\s*Documentation Index\n(?:>.*\n)*\n*/i,
    "",
  );

  // Clean code block fence attributes like ```bash theme={null} or ```json theme={null}
  text = text.replace(/^(`{3,}[a-zA-Z0-9_-]*)\s+theme=\{[^}]+\}.*$/gm, "$1");

  // Normalize Mintlify callout directives while keeping their content readable
  text = text.replace(/^>\s*\[(tab|accordion)\]\s*(.+)$/gm, "**$2**");
  text = text.replace(/^>\s*\[!(NOTE|TIP|WARNING|IMPORTANT|CAUTION)\]\s*$/gm, "> **$1:**");

  return text.trim();
}

/**
 * Generates GitHub/Mintlify-compatible anchor slugs supporting Cyrillic and Latin characters.
 */
export function slugifyHeading(heading: string): string {
  return heading
    .toLowerCase()
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

/**
 * Estimates tokens roughly for bilingual Russian + English code markdown (~3.2 chars/token).
 */
export function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 3.2));
}

function splitMarkdownSections(cleanedMarkdown: string, fallbackTitle: string): SectionBlock[] {
  const lines = cleanedMarkdown.split("\n");
  const stack: Array<{ level: number; title: string; slug: string }> = [];
  const sections: SectionBlock[] = [];
  let currentLines: string[] = [];
  let inCodeFence = false;
  let activeFenceDelimiter = "";

  const flushSection = () => {
    const body = currentLines.join("\n").trim();
    if (!body) return;
    const headingPath =
      stack.length > 0 ? stack.map((item) => item.title).join(" > ") : fallbackTitle;
    const anchorSlug = stack.length > 0 ? stack[stack.length - 1].slug : "";
    sections.push({ headingPath, anchorSlug, body });
  };

  for (const line of lines) {
    const fenceMatch = line.match(/^(`{3,}|~{3,})/);
    if (fenceMatch) {
      const delimiter = fenceMatch[1].slice(0, 3);
      if (!inCodeFence) {
        inCodeFence = true;
        activeFenceDelimiter = delimiter;
      } else if (line.startsWith(activeFenceDelimiter)) {
        inCodeFence = false;
        activeFenceDelimiter = "";
      }
      currentLines.push(line);
      continue;
    }

    if (!inCodeFence) {
      const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
      if (headingMatch) {
        flushSection();
        currentLines = [];
        const level = headingMatch[1].length;
        const title = headingMatch[2].trim();
        const slug = slugifyHeading(title);

        while (stack.length > 0 && stack[stack.length - 1].level >= level) {
          stack.pop();
        }
        stack.push({ level, title, slug });
        continue;
      }
    }

    currentLines.push(line);
  }

  flushSection();
  return sections;
}

/**
 * Splits markdown into logical blocks keeping fenced code blocks intact so a code snippet is never severed.
 */
function splitAtomicUnits(text: string): string[] {
  const lines = text.split("\n");
  const units: string[] = [];
  let buffer: string[] = [];
  let inCodeFence = false;
  let fenceChar = "";

  const flushBuffer = () => {
    const joined = buffer.join("\n").trim();
    if (joined) units.push(joined);
    buffer = [];
  };

  for (const line of lines) {
    const fenceMatch = line.match(/^(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1][0];
      if (!inCodeFence) {
        flushBuffer();
        inCodeFence = true;
        fenceChar = marker;
        buffer.push(line);
      } else if (marker === fenceChar) {
        buffer.push(line);
        flushBuffer();
        inCodeFence = false;
        fenceChar = "";
      } else {
        buffer.push(line);
      }
      continue;
    }

    if (!inCodeFence && line.trim() === "") {
      flushBuffer();
      continue;
    }

    buffer.push(line);
  }

  flushBuffer();
  return units;
}

function splitLargeBlock(text: string, maxChars: number, overlapChars: number): string[] {
  if (text.length <= maxChars) return [text];

  const units = splitAtomicUnits(text);
  const parts: string[] = [];
  let current = "";

  for (const unit of units) {
    // If a single atomic unit (e.g. massive JSON/code block or large paragraph) exceeds maxChars,
    // split carefully on line boundaries so no data is dropped.
    if (unit.length > maxChars) {
      if (current.trim()) {
        parts.push(current.trim());
        current = "";
      }
      const subLines = unit.split("\n");
      let subBuf = "";
      for (const sLine of subLines) {
        if (subBuf && subBuf.length + sLine.length + 1 > maxChars) {
          parts.push(subBuf.trim());
          const tail = subBuf.slice(-Math.min(overlapChars, subBuf.length));
          subBuf = `${tail}\n${sLine}`;
        } else {
          subBuf = subBuf ? `${subBuf}\n${sLine}` : sLine;
        }
      }
      if (subBuf.trim()) parts.push(subBuf.trim());
      continue;
    }

    const candidate = current ? `${current}\n\n${unit}` : unit;
    if (candidate.length > maxChars && current.trim()) {
      parts.push(current.trim());
      const overlap =
        current.length > overlapChars && !current.trimEnd().endsWith("```")
          ? current.slice(-overlapChars).replace(/^\S*\s+/, "")
          : "";
      current = overlap ? `${overlap}\n\n${unit}` : unit;
    } else {
      current = candidate;
    }
  }

  if (current.trim()) {
    parts.push(current.trim());
  }

  return parts;
}

export function chunkMarkdownDocument(params: {
  title: string;
  collection: CollectionId;
  rawMarkdown: string;
  maxChars?: number;
  overlapChars?: number;
}): DocChunkInput[] {
  const maxChars = params.maxChars ?? DEFAULT_MAX_CHARS;
  const overlapChars = params.overlapChars ?? DEFAULT_OVERLAP_CHARS;
  const cleaned = cleanMintlifyMarkdown(params.rawMarkdown);
  if (!cleaned) return [];

  const sections = splitMarkdownSections(cleaned, params.title);
  const collectionName = getCollectionLabel(params.collection);
  const chunks: DocChunkInput[] = [];
  let idx = 0;

  // Merge tiny neighboring sibling sections when appropriate, or split large sections cleanly
  let pendingContent = "";
  let pendingHeading = "";
  let pendingAnchor = "";

  const pushChunk = (headingPath: string, anchorSlug: string, content: string) => {
    const trimmed = content.trim();
    if (!trimmed) return;
    const embeddingText = `Документ: ${params.title}\nКоллекция: ${collectionName}\nРаздел: ${headingPath}\n\n${trimmed}`;
    chunks.push({
      chunkIndex: idx++,
      headingPath,
      anchorSlug,
      content: trimmed,
      tokenEstimate: estimateTokens(trimmed),
      embeddingText,
    });
  };

  for (const section of sections) {
    const sectionText = section.body;
    if (sectionText.length <= 650) {
      // Combine very short sections if they fit comfortably together
      const combined = pendingContent
        ? `${pendingContent}\n\n### ${section.headingPath.split(" > ").pop()}\n\n${sectionText}`
        : sectionText;
      if (combined.length <= maxChars) {
        pendingContent = combined;
        if (!pendingHeading) {
          pendingHeading = section.headingPath;
          pendingAnchor = section.anchorSlug;
        }
        continue;
      }
    }

    if (pendingContent) {
      for (const part of splitLargeBlock(pendingContent, maxChars, overlapChars)) {
        pushChunk(pendingHeading, pendingAnchor, part);
      }
      pendingContent = "";
      pendingHeading = "";
      pendingAnchor = "";
    }

    for (const part of splitLargeBlock(sectionText, maxChars, overlapChars)) {
      pushChunk(section.headingPath, section.anchorSlug, part);
    }
  }

  if (pendingContent) {
    for (const part of splitLargeBlock(pendingContent, maxChars, overlapChars)) {
      pushChunk(pendingHeading, pendingAnchor, part);
    }
  }

  return chunks;
}
