import { LocalSqliteStorage } from "./local-sqlite";
import { NeonPostgresStorage } from "./neon-postgres";
import type { RagStorageAdapter } from "./types";

let singletonStorage: RagStorageAdapter | null = null;

export function getActiveStorageDriver(): "local" | "neon" {
  const configured = (process.env.STORAGE_DRIVER ?? "local").toLowerCase();
  if (configured === "neon" && process.env.DATABASE_URL) {
    return "neon";
  }
  return "local";
}

export async function getStorage(): Promise<RagStorageAdapter> {
  if (singletonStorage) return singletonStorage;
  const driver = getActiveStorageDriver();
  singletonStorage =
    driver === "neon" ? new NeonPostgresStorage() : new LocalSqliteStorage();
  await singletonStorage.init();
  return singletonStorage;
}
