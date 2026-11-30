import { NextResponse } from "next/server";
import { getStorage } from "@/lib/storage";
import type { AudienceMode } from "@/lib/storage/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const storage = await getStorage();
  const result = await storage.getSessionWithMessages(id);
  if (!result) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }
  return NextResponse.json(result);
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const body = (await request.json()) as {
    title?: string;
    audienceMode?: AudienceMode;
  };
  const storage = await getStorage();
  await storage.updateSession(id, {
    title: body.title,
    audienceMode: body.audienceMode,
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const storage = await getStorage();
  await storage.deleteSession(id);
  return NextResponse.json({ ok: true });
}
