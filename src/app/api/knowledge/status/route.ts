import { NextResponse } from "next/server";
import { DOC_COLLECTIONS } from "@/lib/docs-collections";
import { hasGeminiApiKey } from "@/lib/gemini";
import { getStorage } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const storage = await getStorage();
  const [stats, syncRuns, securityEvents, pages] = await Promise.all([
    storage.getStats(),
    storage.listSyncRuns(12),
    storage.listSecurityEvents(25),
    storage.listPages({ limit: 300 }),
  ]);

  return NextResponse.json({
    hasGeminiApiKey: hasGeminiApiKey(),
    hasDatabaseUrl: Boolean(process.env.DATABASE_URL?.trim()),
    collections: DOC_COLLECTIONS,
    stats,
    syncRuns,
    securityEvents,
    pages,
  });
}
