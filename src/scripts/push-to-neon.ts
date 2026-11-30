import dotenv from "dotenv";
import path from "node:path";

dotenv.config({ path: path.join(process.cwd(), ".env.local") });
dotenv.config();

import { runNeonMigrations } from "../db/migrate";
import { NeonPostgresStorage } from "../lib/storage/neon-postgres";
import { syncOfficialKnowledgeBase } from "../lib/sync-service";

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required in .env.local to push to Neon.");
  }
  await runNeonMigrations(process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL);
  const neonStorage = new NeonPostgresStorage(process.env.DATABASE_URL);
  await neonStorage.init();
  const res = await syncOfficialKnowledgeBase(neonStorage, {
    mode: "incremental",
    onProgress: (ev) => {
      if (ev.phase === "done" || ev.processed % 25 === 0) {
        console.log(`[Neon Sync ${ev.processed}/${ev.total}] ${ev.message}`);
      }
    },
  });
  console.log("Neon push completed:", res);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
