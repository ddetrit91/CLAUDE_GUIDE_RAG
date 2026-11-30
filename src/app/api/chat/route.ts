import crypto from "node:crypto";
import type { CollectionId } from "@/lib/docs-collections";
import {
  hasAbstentionSignal,
  prepareRagTurn,
  sanitizeModelOutput,
  streamGroundedCompletion,
} from "@/lib/rag/pipeline";
import { getStorage } from "@/lib/storage";
import type { AudienceMode, RagMeta } from "@/lib/storage/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ChatRequestBody {
  sessionId?: string;
  workspaceKey?: string;
  message?: string;
  audienceMode?: AudienceMode;
  collectionFilter?: CollectionId | "all";
}

function encodeSse(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

export async function POST(request: Request) {
  let body: ChatRequestBody;
  try {
    body = (await request.json()) as ChatRequestBody;
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const query = (body.message ?? "").trim();
  if (!query) {
    return new Response(JSON.stringify({ error: "Message is required" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const storage = await getStorage();
  const workspaceKey = (body.workspaceKey ?? "default-workspace").slice(0, 120);
  const audienceMode: AudienceMode =
    body.audienceMode === "beginner" || body.audienceMode === "pro"
      ? body.audienceMode
      : "auto";
  const collectionFilter: CollectionId | "all" = body.collectionFilter ?? "all";

  let sessionId = body.sessionId;
  let history: Array<{ role: "user" | "assistant"; content: string }> = [];

  if (sessionId) {
    const existing = await storage.getSessionWithMessages(sessionId);
    if (existing) {
      history = existing.messages.map((m) => ({ role: m.role, content: m.content }));
    } else {
      sessionId = undefined;
    }
  }

  if (!sessionId) {
    sessionId = crypto.randomUUID();
    const title = query.length > 52 ? `${query.slice(0, 50).trimEnd()}…` : query;
    await storage.createSession({
      id: sessionId,
      workspaceKey,
      title,
      audienceMode,
    });
  }

  await storage.appendMessage({
    id: crypto.randomUUID(),
    sessionId,
    role: "user",
    content: query,
    sources: [],
    ragMeta: null,
  });

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: string, payload: unknown) => {
        controller.enqueue(encoder.encode(encodeSse(event, payload)));
      };

      try {
        send("stage", { stage: "guard", label: "Проверка защиты от Prompt Injection…" });

        const prepared = await prepareRagTurn({
          storage,
          query,
          audienceMode,
          collectionFilter,
        });

        send("session", { sessionId });

        if (prepared.blocked) {
          send("stage", { stage: "blocked", label: "Запрос заблокирован фильтром безопасности" });
          send("meta", prepared.meta);
          send("delta", { text: prepared.immediateAnswer });

          await storage.appendMessage({
            id: crypto.randomUUID(),
            sessionId: sessionId!,
            role: "assistant",
            content: prepared.immediateAnswer!,
            sources: [],
            ragMeta: prepared.meta,
          });
          send("done", { sessionId, meta: prepared.meta });
          return;
        }

        const sources = prepared.retrieval?.sources ?? [];
        send("stage", {
          stage: "retrieval",
          label: `Гибридный поиск (Vector + BM25): найдено ${sources.length} фрагментов`,
        });
        send("sources", {
          sources,
          chunks: Array.from(prepared.retrieval?.chunkTextsById.values() ?? []).map((c) => ({
            chunkId: c.chunkId,
            content: c.content,
          })),
        });

        if (prepared.immediateAnswer !== null) {
          send("meta", prepared.meta);
          send("delta", { text: prepared.immediateAnswer });

          await storage.appendMessage({
            id: crypto.randomUUID(),
            sessionId: sessionId!,
            role: "assistant",
            content: prepared.immediateAnswer,
            sources,
            ragMeta: prepared.meta,
          });
          send("done", { sessionId, meta: prepared.meta });
          return;
        }

        send("stage", { stage: "generation", label: "Генерация ответа строго по документации…" });
        send("meta", prepared.meta);

        const genStart = performance.now();
        let fullText = "";
        for await (const delta of streamGroundedCompletion({
          systemInstruction: prepared.systemInstruction,
          history,
          userPrompt: prepared.userPrompt,
        })) {
          fullText += delta;
          send("delta", { text: delta });
        }

        const checked = sanitizeModelOutput(fullText);
        if (checked.leakedDetected) {
          await storage.logSecurityEvent({
            eventType: "output_leak_guard",
            severity: "high",
            inputExcerpt: query.slice(0, 300),
            matchedRules: ["stream_output_leak_sanitized"],
          });
          fullText = checked.text;
          send("replace", { text: fullText });
        }

        const finalMeta: RagMeta = {
          ...prepared.meta,
          generationMs: Math.round(performance.now() - genStart),
          wasAbstention: hasAbstentionSignal(fullText),
        };

        await storage.appendMessage({
          id: crypto.randomUUID(),
          sessionId: sessionId!,
          role: "assistant",
          content: fullText,
          sources,
          ragMeta: finalMeta,
        });

        send("done", { sessionId, meta: finalMeta });
      } catch (error) {
        send("error", {
          error: error instanceof Error ? error.message : String(error),
        });
      } finally {
        try {
          controller.close();
        } catch {
          // ignore if stream already closed
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
