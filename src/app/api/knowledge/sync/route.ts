import { syncOfficialKnowledgeBase } from "@/lib/sync-service";
import { getStorage } from "@/lib/storage";
import type { SyncRunRecord } from "@/lib/storage/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function encodeSse(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

export async function POST(request: Request) {
  const adminSecret = process.env.SYNC_ADMIN_SECRET?.trim();
  if (adminSecret) {
    const provided = request.headers.get("x-admin-secret")?.trim();
    if (provided !== adminSecret) {
      return new Response(JSON.stringify({ error: "Unauthorized sync attempt" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }
  }

  let mode: SyncRunRecord["mode"] = "incremental";
  try {
    const body = (await request.json()) as { mode?: SyncRunRecord["mode"] };
    if (body.mode === "download-only" || body.mode === "full" || body.mode === "incremental") {
      mode = body.mode;
    }
  } catch {
    // default to incremental
  }

  const storage = await getStorage();
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(encoder.encode(encodeSse(event, data)));
      };

      try {
        const result = await syncOfficialKnowledgeBase(storage, {
          mode,
          onProgress: (ev) => send("progress", ev),
        });
        send("complete", result);
      } catch (err) {
        send("error", {
          error: err instanceof Error ? err.message : String(err),
        });
      } finally {
        try {
          controller.close();
        } catch {
          // ignore if client closed connection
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
