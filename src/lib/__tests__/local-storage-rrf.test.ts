import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { LocalSqliteStorage } from "../storage/local-sqlite";

const tempStorages: Array<{ storage: LocalSqliteStorage; dir: string }> = [];

function createTempStorage(): LocalSqliteStorage {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "claude-guide-test-"));
  const storage = new LocalSqliteStorage(path.join(dir, "test.db"));
  tempStorages.push({ storage, dir });
  return storage;
}

afterEach(() => {
  for (const item of tempStorages.splice(0)) {
    item.storage.close();
    fs.rmSync(item.dir, { recursive: true, force: true });
  }
});

describe("LocalSqliteStorage hybrid vector + FTS5 + RRF", () => {
  it("stores chunks with Float32 vectors, runs hybrid search with collection filters, and persists chat history", async () => {
    const storage = createTempStorage();
    await storage.init();

    await storage.upsertPageWithChunks({
      slug: "hooks",
      title: "Справочник по hooks",
      description: "События PreToolUse и PostToolUse",
      topSection: "Конфигурация",
      subSection: "Настройки",
      collection: "config-admin",
      sourceMdUrl: "https://code.claude.com/docs/ru/hooks.md",
      webUrl: "https://code.claude.com/docs/ru/hooks",
      localPath: "knowledge/config-admin/hooks.md",
      contentHash: "hash-hooks",
      rawCharCount: 200,
      chunks: [
        {
          chunkIndex: 0,
          headingPath: "Жизненный цикл > PreToolUse",
          anchorSlug: "pretooluse",
          content: "PreToolUse выполняется перед вызовом инструмента и читает JSON из stdin.",
          tokenEstimate: 25,
          embedding: [0.95, 0.05, 0.0, 0.0],
        },
      ],
    });

    await storage.upsertPageWithChunks({
      slug: "skills",
      title: "Расширение Claude с помощью skills",
      description: "Создание SKILL.md",
      topSection: "Разработка",
      subSection: "Скиллы",
      collection: "skills-plugins",
      sourceMdUrl: "https://code.claude.com/docs/ru/skills.md",
      webUrl: "https://code.claude.com/docs/ru/skills",
      localPath: "knowledge/skills-plugins/skills.md",
      contentHash: "hash-skills",
      rawCharCount: 180,
      chunks: [
        {
          chunkIndex: 0,
          headingPath: "Создание SKILL.md",
          anchorSlug: "создание-skillmd",
          content: "Скилл оформляется в файле SKILL.md с YAML frontmatter и инструкциями.",
          tokenEstimate: 22,
          embedding: [0.1, 0.95, 0.0, 0.0],
        },
      ],
    });

    const hitsAll = await storage.hybridSearch({
      queryText: "PreToolUse stdin JSON",
      queryEmbedding: [0.98, 0.02, 0.0, 0.0],
      collection: "all",
      limit: 5,
    });
    expect(hitsAll[0]?.slug).toBe("hooks");
    expect(hitsAll[0]?.vectorScore).toBeGreaterThan(0.95);
    expect(hitsAll[0]?.keywordScore).toBeGreaterThan(0);

    const hitsFiltered = await storage.hybridSearch({
      queryText: "PreToolUse",
      queryEmbedding: [0.98, 0.02, 0.0, 0.0],
      collection: "skills-plugins",
      limit: 5,
    });
    expect(hitsFiltered.every((h) => h.collection === "skills-plugins")).toBe(true);

    const session = await storage.createSession({
      id: "00000000-0000-4000-8000-000000000001",
      workspaceKey: "ws-1",
      title: "Тестовый диалог",
      audienceMode: "pro",
    });
    await storage.appendMessage({
      id: "00000000-0000-4000-8000-000000000002",
      sessionId: session.id,
      role: "user",
      content: "Как работает PreToolUse?",
      sources: [],
      ragMeta: null,
    });

    const loaded = await storage.getSessionWithMessages(session.id);
    expect(loaded?.messages).toHaveLength(1);
    expect(loaded?.session.audienceMode).toBe("pro");
  });
});
