import { NextResponse } from "next/server";
import { EVAL_CASES, runFullEvalSuite } from "@/lib/evals/hallucination-suite";
import { hasGeminiApiKey } from "@/lib/gemini";
import { getStorage } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const storage = await getStorage();
  const [runs, securityEvents, stats] = await Promise.all([
    storage.listEvalRuns(5),
    storage.listSecurityEvents(20),
    storage.getStats(),
  ]);

  return NextResponse.json({
    hasGeminiApiKey: hasGeminiApiKey(),
    embeddedChunks: stats.embeddedChunks,
    cases: EVAL_CASES.map((c) => ({
      id: c.id,
      category: c.category,
      title: c.title,
      trapType: c.trapType,
      prompt: c.prompt,
      expectedBehavior: c.expectedBehavior,
      requiresGuardBlock: Boolean(c.requiresGuardBlock),
    })),
    latestRuns: runs,
    securityEvents,
  });
}

export async function POST(request: Request) {
  let caseIds: string[] | undefined;
  try {
    const body = (await request.json()) as { caseIds?: string[] };
    if (Array.isArray(body.caseIds) && body.caseIds.length > 0) {
      caseIds = body.caseIds;
    }
  } catch {
    // run full suite
  }

  const storage = await getStorage();
  const report = await runFullEvalSuite(storage, caseIds);
  return NextResponse.json(report);
}
