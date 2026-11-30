import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import {
  isNeonObjectStorageConfigured,
  listNeonBucketObjects,
  uploadToNeonBucket,
  NEON_BUCKET_NAME,
} from "@/lib/neon-services";
import { getStorage } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!isNeonObjectStorageConfigured()) {
    return NextResponse.json({
      configured: false,
      bucket: NEON_BUCKET_NAME,
      objects: [],
    });
  }

  try {
    const objects = await listNeonBucketObjects("snapshots/");
    return NextResponse.json({
      configured: true,
      bucket: NEON_BUCKET_NAME,
      objects,
    });
  } catch (err) {
    return NextResponse.json(
      {
        configured: true,
        bucket: NEON_BUCKET_NAME,
        objects: [],
        error: err instanceof Error ? err.message : String(err),
      },
      { status: 500 },
    );
  }
}

export async function POST() {
  if (!isNeonObjectStorageConfigured()) {
    return NextResponse.json(
      { error: "Neon Object Storage is not configured" },
      { status: 400 },
    );
  }

  try {
    const storage = await getStorage();
    const stats = await storage.getStats();
    const manifestPath = path.join(process.cwd(), "knowledge", "manifest.json");
    let manifestBody = "";
    try {
      manifestBody = await fs.readFile(manifestPath, "utf8");
    } catch {
      manifestBody = JSON.stringify({ stats, generatedAt: new Date().toISOString() }, null, 2);
    }

    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const archiveKey = `snapshots/manifest-${stamp}.json`;
    const [timestamped, latest] = await Promise.all([
      uploadToNeonBucket({
        key: archiveKey,
        body: manifestBody,
        contentType: "application/json",
      }),
      uploadToNeonBucket({
        key: "snapshots/manifest-latest.json",
        body: manifestBody,
        contentType: "application/json",
      }),
    ]);

    return NextResponse.json({
      ok: true,
      bucket: NEON_BUCKET_NAME,
      snapshotKey: timestamped.key,
      presignedUrl: timestamped.url,
      latestKey: latest.key,
      stats,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 },
    );
  }
}
