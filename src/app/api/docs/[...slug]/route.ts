import { NextResponse } from "next/server";
import { readLocalDocMarkdown } from "@/lib/docs-fetcher";
import { cleanMintlifyMarkdown } from "@/lib/markdown-chunker";
import { getStorage } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string[] }> },
) {
  const { slug: segments } = await context.params;
  const slug = segments.join("/");
  const storage = await getStorage();
  const record = await storage.getPageBySlug(slug);

  if (!record) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  const localRaw = await readLocalDocMarkdown(record.page.collection, record.page.slug);
  const markdown = localRaw ? cleanMintlifyMarkdown(localRaw) : null;

  return NextResponse.json({
    page: record.page,
    chunks: record.chunks,
    markdown,
  });
}
