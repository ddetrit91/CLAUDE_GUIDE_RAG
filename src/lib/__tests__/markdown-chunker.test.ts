import { describe, expect, it } from "vitest";
import {
  chunkMarkdownDocument,
  cleanMintlifyMarkdown,
  slugifyHeading,
} from "../markdown-chunker";

describe("markdown-chunker", () => {
  it("strips Mintlify Documentation Index banner and theme={null}", () => {
    const raw = [
      "> ## Documentation Index",
      "> Fetch the complete documentation index at: https://code.claude.com/docs/llms.txt",
      "",
      "# Быстрый старт",
      "",
      "```bash theme={null}",
      "claude --version",
      "```",
    ].join("\n");

    const cleaned = cleanMintlifyMarkdown(raw);
    expect(cleaned).not.toContain("Documentation Index");
    expect(cleaned).not.toContain("theme={null}");
    expect(cleaned).toContain("```bash\nclaude --version\n```");
  });

  it("slugifies Cyrillic and Latin headings cleanly", () => {
    expect(slugifyHeading("Жизненный цикл `PreToolUse` hook")).toBe(
      "жизненный-цикл-pretooluse-hook",
    );
  });

  it("preserves heading hierarchy and keeps code fences intact across chunks", () => {
    const longCode = Array.from({ length: 24 }, (_, i) => `  "rule_${i}": "allow"`).join(",\n");
    const longIntro =
      "Введение в систему жизненных циклов и автоматизации перехватчиков Claude Code. ".repeat(12);
    const raw = [
      "# Справочник по hooks",
      "",
      longIntro,
      "",
      "## Конфигурация settings.json",
      "",
      "Ниже приведён пример файла настроек с правилами разрешения и командными обработчиками:",
      "",
      "```json theme={null}",
      "{",
      longCode,
      "}",
      "```",
      "",
      "### Обработка PreToolUse",
      "",
      "Срабатывает перед вызовом любого инструмента агента. " + longIntro,
    ].join("\n");

    const chunks = chunkMarkdownDocument({
      title: "Справочник по hooks",
      collection: "config-admin",
      rawMarkdown: raw,
      maxChars: 800,
    });

    expect(chunks.length).toBeGreaterThanOrEqual(2);
    for (const chunk of chunks) {
      const fenceCount = (chunk.content.match(/```/g) ?? []).length;
      expect(fenceCount % 2).toBe(0);
    }
    expect(chunks.some((c) => c.headingPath.includes("Обработка PreToolUse"))).toBe(true);
    expect(chunks[0].embeddingText).toContain("Коллекция: Конфиг, CLI и Админ");
  });
});
