import dotenv from "dotenv";
import path from "node:path";

dotenv.config({ path: path.join(process.cwd(), ".env.local") });
dotenv.config();

import { getStorage } from "../lib/storage";
import { syncOfficialKnowledgeBase } from "../lib/sync-service";

async function main() {
  const args = process.argv.slice(2);
  const argSet = new Set(args);
  const mode = argSet.has("--download-only")
    ? "download-only"
    : argSet.has("--full")
      ? "full"
      : "incremental";

  const skipFetch = argSet.has("--skip-fetch");
  const limitArg = args.find((a) => a.startsWith("--embed-limit="));
  const maxEmbedPages = limitArg ? Number(limitArg.split("=")[1]) : undefined;

  const storage = await getStorage();
  console.log(
    `Starting docs sync (driver=${storage.driver}, mode=${mode}, skipFetch=${skipFetch}, maxEmbedPages=${maxEmbedPages ?? "unlimited"})...`,
  );

  const run = await syncOfficialKnowledgeBase(storage, {
    mode,
    skipFetch,
    maxEmbedPages: Number.isFinite(maxEmbedPages) ? maxEmbedPages : undefined,
    onProgress: (ev) => {
      if (
        ev.phase === "index" ||
        ev.phase === "cleanup" ||
        ev.phase === "done" ||
        ev.phase === "error" ||
        ev.phase === "embedding"
      ) {
        console.log(`[${ev.processed}/${ev.total || "?"}] ${ev.message}`);
      } else if (ev.processed % 25 === 0 || ev.processed === ev.total) {
        console.log(
          `[${ev.processed}/${ev.total}] +${ev.added} ~${ev.updated} =${ev.unchanged} (chunks: ${ev.totalChunks})`,
        );
      }
    },
  });

  console.log("Sync summary:", run);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
