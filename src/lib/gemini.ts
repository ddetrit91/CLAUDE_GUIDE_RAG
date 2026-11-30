import { GoogleGenAI } from "@google/genai";

const DEFAULT_CHAT_MODEL = "gemini-2.5-flash";
const DEFAULT_EMBED_MODEL = "gemini-embedding-001";
const DEFAULT_DIMENSIONS = 1536;

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey = "";

export function hasGeminiApiKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

export function getChatModelName(): string {
  return process.env.GEMINI_CHAT_MODEL?.trim() || DEFAULT_CHAT_MODEL;
}

export function getEmbedModelName(): string {
  return process.env.GEMINI_EMBED_MODEL?.trim() || DEFAULT_EMBED_MODEL;
}

export function getEmbeddingDimensions(): number {
  const parsed = Number(process.env.EMBEDDING_DIMENSIONS ?? DEFAULT_DIMENSIONS);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_DIMENSIONS;
}

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY не задан. Добавьте ключ в .env.local для генерации эмбеддингов и ответов AI.",
    );
  }
  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new GoogleGenAI({ apiKey });
    cachedApiKey = apiKey;
  }
  return cachedClient;
}

function isRetryableGeminiError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /429|503|500|RESOURCE_EXHAUSTED|UNAVAILABLE|rate limit/i.test(msg);
}

function extractRetryDelayMs(err: unknown): number | null {
  const msg = err instanceof Error ? err.message : String(err);
  const secMatch = msg.match(/retry in\s+([\d.]+)s/i) ?? msg.match(/"retryDelay"\s*:\s*"(\d+)s"/i);
  if (!secMatch) return null;
  const parsed = Number(secMatch[1]);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return Math.min(68_000, Math.ceil(parsed * 1000) + 1500);
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 8): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (!isRetryableGeminiError(err) || attempt === maxAttempts) {
        throw err;
      }
      const hintedMs = extractRetryDelayMs(err);
      const backoffMs = Math.min(62_000, 1500 * Math.pow(2, attempt - 1));
      const delayMs = (hintedMs ?? backoffMs) + Math.floor(Math.random() * 400);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

/**
 * Generates document embeddings in safe batches using gemini-embedding-001 with MRL 1536 dims.
 */
export async function embedDocumentTexts(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];
  const ai = getClient();
  const model = getEmbedModelName();
  const outputDimensionality = getEmbeddingDimensions();
  const batchSize = 8;
  const allVectors: number[][] = [];

  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    const response = await withRetry(() =>
      ai.models.embedContent({
        model,
        contents: batch,
        config: {
          taskType: "RETRIEVAL_DOCUMENT",
          outputDimensionality,
        },
      }),
    );

    const embeddings = response.embeddings ?? [];
    if (embeddings.length !== batch.length) {
      throw new Error(
        `Gemini embedding batch mismatch: expected ${batch.length}, got ${embeddings.length}`,
      );
    }

    for (const item of embeddings) {
      if (!item.values || item.values.length === 0) {
        throw new Error("Gemini returned empty embedding vector");
      }
      allVectors.push(item.values);
    }

    if (i + batchSize < texts.length) {
      await new Promise((resolve) => setTimeout(resolve, 650));
    }
  }

  return allVectors;
}

/**
 * Generates a single query embedding optimized for document retrieval.
 */
export async function embedQueryText(query: string): Promise<number[]> {
  const ai = getClient();
  const response = await withRetry(() =>
    ai.models.embedContent({
      model: getEmbedModelName(),
      contents: [query],
      config: {
        taskType: "RETRIEVAL_QUERY",
        outputDimensionality: getEmbeddingDimensions(),
      },
    }),
  );

  const values = response.embeddings?.[0]?.values;
  if (!values || values.length === 0) {
    throw new Error("Failed to generate query embedding from Gemini");
  }
  return values;
}

export interface ChatTurnMessage {
  role: "user" | "assistant";
  content: string;
}

export async function* streamGroundedCompletion(params: {
  systemInstruction: string;
  history: ChatTurnMessage[];
  userPrompt: string;
}): AsyncGenerator<string> {
  const ai = getClient();

  const contents = [
    ...params.history.slice(-6).map((m) => ({
      role: m.role === "assistant" ? ("model" as const) : ("user" as const),
      parts: [{ text: m.content }],
    })),
    {
      role: "user" as const,
      parts: [{ text: params.userPrompt }],
    },
  ];

  const stream = await withRetry(() =>
    ai.models.generateContentStream({
      model: getChatModelName(),
      contents,
      config: {
        systemInstruction: params.systemInstruction,
        temperature: 0.1,
        topP: 0.9,
        maxOutputTokens: 2048,
      },
    }),
  );

  for await (const chunk of stream) {
    const text = chunk.text;
    if (text) yield text;
  }
}

export async function generateGroundedCompletion(params: {
  systemInstruction: string;
  history: ChatTurnMessage[];
  userPrompt: string;
}): Promise<string> {
  let full = "";
  for await (const delta of streamGroundedCompletion(params)) {
    full += delta;
  }
  return full;
}
