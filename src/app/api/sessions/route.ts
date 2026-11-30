import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getStorage } from "@/lib/storage";
import type { AudienceMode } from "@/lib/storage/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const workspaceKey = (searchParams.get("workspaceKey") ?? "default-workspace").slice(0, 120);
  const storage = await getStorage();
  const sessions = await storage.listSessions(workspaceKey);
  return NextResponse.json({ sessions });
}

export async function POST(request: Request) {
  let body: { workspaceKey?: string; title?: string; audienceMode?: AudienceMode } = {};
  try {
    body = await request.json();
  } catch {
    // allow empty POST
  }

  const storage = await getStorage();
  const session = await storage.createSession({
    id: crypto.randomUUID(),
    workspaceKey: (body.workspaceKey ?? "default-workspace").slice(0, 120),
    title: (body.title ?? "Новый диалог").slice(0, 120),
    audienceMode:
      body.audienceMode === "beginner" || body.audienceMode === "pro"
        ? body.audienceMode
        : "auto",
  });
  return NextResponse.json({ session }, { status: 201 });
}
