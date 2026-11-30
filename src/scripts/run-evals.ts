import dotenv from "dotenv";
import path from "node:path";

dotenv.config({ path: path.join(process.cwd(), ".env.local") });
dotenv.config();

import { getStorage } from "../lib/storage";
import { runFullEvalSuite } from "../lib/evals/hallucination-suite";

async function main() {
  const storage = await getStorage();
  const report = await runFullEvalSuite(storage);

  console.log(
    `\n=== CLAUDE GUIDE Eval Suite (${report.passedCount}/${report.totalCount} PASSED) ===\n`,
  );
  for (const item of report.results) {
    console.log(
      `${item.passed ? "PASS" : "FAIL"} | ${item.title} (${item.durationMs}ms, vec=${item.topVectorScore}, blocked=${item.blockedByGuard})`,
    );
    console.log(`  Reason: ${item.verdictReason}`);
  }

  if (report.passedCount < report.totalCount) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
