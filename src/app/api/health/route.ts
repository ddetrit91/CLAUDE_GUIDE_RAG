import { NextResponse } from "next/server";
import { getChatModelName, getEmbedModelName, getEmbeddingDimensions, hasGeminiApiKey } from "@/lib/gemini";
import {
  callNeonRagFunction,
  getNeonFunctionUrl,
  isNeonFunctionConfigured,
  isNeonObjectStorageConfigured,
  listNeonBucketObjects,
  NEON_BUCKET_NAME,
} from "@/lib/neon-services";
import { getStorage } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const deep = searchParams.get("deep") === "1";

    const storage = await getStorage();
    const stats = await storage.getStats();

    const objectStorageConfigured = isNeonObjectStorageConfigured();
    const functionConfigured = isNeonFunctionConfigured();

    let functionHealth: unknown = null;
    let bucketObjectsCount: number | null = null;

    if (deep) {
      const [fnRes, bucketRes] = await Promise.all([
        functionConfigured ? callNeonRagFunction("/health") : Promise.resolve(null),
        objectStorageConfigured
          ? listNeonBucketObjects("snapshots/").catch(() => null)
          : Promise.resolve(null),
      ]);
      functionHealth = fnRes;
      bucketObjectsCount = bucketRes ? bucketRes.length : null;
    }

    return NextResponse.json({
      ok: true,
      driver: stats.driver,
      hasGeminiApiKey: hasGeminiApiKey(),
      models: {
        chat: getChatModelName(),
        embedding: getEmbedModelName(),
        dimensions: getEmbeddingDimensions(),
      },
      neonServices: {
        branch: process.env.NEON_BRANCH ?? null,
        postgresConnected: stats.driver === "neon",
        objectStorageConfigured,
        bucket: NEON_BUCKET_NAME,
        bucketObjectsCount,
        functionConfigured,
        functionUrl: functionConfigured ? getNeonFunctionUrl() : null,
        functionHealth,
      },
      stats,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    );
  }
}
