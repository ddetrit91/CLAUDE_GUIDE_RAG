import { NextResponse } from "next/server";
import type { CollectionId } from "@/lib/docs-collections";
import { embedQueryText, hasGeminiApiKey } from "@/lib/gemini";
import { getStorage } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") ?? "").trim();
  const collection = (searchParams.get("collection") ?? "all") as CollectionId | "all";
  const limit = Math.min(40, Math.max(1, Number(searchParams.get("limit") ?? 18)));

  const storage = await getStorage();

  if (!query) {
    const pages = await storage.listPages({ collection, limit: 300 });
    return NextResponse.json({
      mode: "browse",
      pages,
      results: [],
    });
  }

  const stats = await storage.getStats();
  let queryEmbedding: number[] | null = null;
  let searchMode: "hybrid" | "keyword" = "keyword";

  if (stats.embeddedChunks > 0 && hasGeminiApiKey()) {
    try {
      queryEmbedding = await embedQueryText(query);
      searchMode = "hybrid";
    } catch {
      searchMode = "keyword";
    }
  }

  const results = await storage.hybridSearch({
    queryText: query,
    queryEmbedding,
    collection,
    limit,
  });

  return NextResponse.json({
    mode: searchMode,
    results,
  });
}
