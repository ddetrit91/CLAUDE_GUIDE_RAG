import { NextResponse } from "next/server";
import {
  isNeonObjectStorageConfigured,
  NEON_BUCKET_NAME,
  uploadToNeonBucket,
} from "@/lib/neon-services";
import { getStorage } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const storage = await getStorage();
  const data = await storage.getSessionWithMessages(id);
  if (!data) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }

  const lines: string[] = [
    `# Экспорт диалога CLAUDE GUIDE: ${data.session.title}`,
    "",
    `- **ID сессии:** \`${data.session.id}\``,
    `- **Режим:** ${data.session.audienceMode}`,
    `- **Экспортировано:** ${new Date().toISOString()}`,
    "",
    "---",
    "",
  ];

  for (const msg of data.messages) {
    lines.push(msg.role === "user" ? "## Пользователь" : "## CLAUDE GUIDE");
    lines.push("");
    lines.push(msg.content);
    if (msg.sources && msg.sources.length > 0) {
      lines.push("");
      lines.push("**Источники:**");
      for (const s of msg.sources) {
        lines.push(`- [${s.citationId}] [${s.title} — ${s.headingPath}](${s.deepUrl})`);
      }
    }
    lines.push("");
    lines.push("---");
    lines.push("");
  }

  const markdown = lines.join("\n");

  if (!isNeonObjectStorageConfigured()) {
    return NextResponse.json({
      ok: true,
      uploadedToStorage: false,
      markdown,
    });
  }

  const key = `exports/session-${id}.md`;
  const uploaded = await uploadToNeonBucket({
    key,
    body: markdown,
    contentType: "text/markdown; charset=utf-8",
  });

  return NextResponse.json({
    ok: true,
    uploadedToStorage: true,
    bucket: NEON_BUCKET_NAME,
    key: uploaded.key,
    presignedUrl: uploaded.url,
    markdown,
  });
}
