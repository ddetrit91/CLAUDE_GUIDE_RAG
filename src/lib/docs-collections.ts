export type CollectionId =
  | "basics-faq"
  | "claude-code"
  | "skills-plugins"
  | "mcp-agents"
  | "config-admin";

export interface CollectionMeta {
  id: CollectionId;
  name: string;
  shortName: string;
  description: string;
  examples: string[];
}

export const DOC_COLLECTIONS: CollectionMeta[] = [
  {
    id: "basics-faq",
    name: "Основы и FAQ",
    shortName: "Основы / FAQ",
    description:
      "Установка, быстрый старт, базовые концепции, глоссарий, ошибки и устранение неполадок.",
    examples: ["Быстрый старт", "Как работает Claude Code", "Глоссарий", "Устранение неполадок"],
  },
  {
    id: "claude-code",
    name: "Claude Code в работе",
    shortName: "Workflows",
    description:
      "Память (CLAUDE.md), управление сеансами, IDE, облачные сессии, код-ревью, CI/CD и автоматизация.",
    examples: ["CLAUDE.md", "Управление сеансами", "VS Code", "Code Review"],
  },
  {
    id: "skills-plugins",
    name: "Скиллы и Плагины",
    shortName: "Скиллы",
    description:
      "Создание и использование Skills, разработка и установка Plugins, Mods и маркетплейсы.",
    examples: ["Skills", "Плагины", "Моды", "Маркетплейс"],
  },
  {
    id: "mcp-agents",
    name: "Агенты и MCP",
    shortName: "MCP / Агенты",
    description:
      "Субагенты, параллельные команды агентов, git worktrees, протокол MCP и Claude Agent SDK.",
    examples: ["MCP серверы", "Subagents", "Worktrees", "Agent SDK"],
  },
  {
    id: "config-admin",
    name: "Конфиг, CLI и Админ",
    shortName: "Конфиг / CLI",
    description:
      "settings.json, hooks, разрешения, песочница, справочник CLI, модели, безопасность и корпоративное внедрение.",
    examples: ["Hooks", "settings.json", "CLI флаги", "Разрешения"],
  },
];

export const COLLECTION_MAP = new Map<CollectionId, CollectionMeta>(
  DOC_COLLECTIONS.map((c) => [c.id, c]),
);

export function getCollectionLabel(id: string): string {
  return COLLECTION_MAP.get(id as CollectionId)?.name ?? id;
}

/**
 * Maps an official ru.txt section hierarchy and page slug into one of the 5 curated RAG collections.
 */
export function resolveCollection(
  topSection: string,
  subSection: string,
  slug: string,
): CollectionId {
  const top = topSection.toLowerCase();
  const sub = subSection.toLowerCase();
  const normSlug = slug.toLowerCase();

  if (
    sub.includes("устранение неполадок") ||
    sub.includes("глоссарий") ||
    sub === "начало работы" ||
    sub === "основные понятия" ||
    normSlug.includes("troubleshoot") ||
    normSlug === "errors" ||
    normSlug === "glossary" ||
    normSlug === "overview" ||
    normSlug === "quickstart"
  ) {
    return "basics-faq";
  }

  if (
    top.includes("плагин") ||
    sub.includes("скилл") ||
    normSlug.startsWith("plugins/") ||
    normSlug === "skills" ||
    normSlug === "plugin-evals"
  ) {
    return "skills-plugins";
  }

  if (
    top.includes("agent sdk") ||
    sub.includes("mcp") ||
    sub.includes("агент") ||
    normSlug.startsWith("agent-sdk/") ||
    normSlug.includes("mcp") ||
    normSlug.includes("agent") ||
    normSlug.includes("worktree") ||
    normSlug === "workflows"
  ) {
    return "mcp-agents";
  }

  if (
    top.includes("конфигурац") ||
    top.includes("администрир") ||
    top.includes("справочник") ||
    top.includes("ресурсы") ||
    normSlug.includes("hook") ||
    normSlug.includes("setting") ||
    normSlug.includes("permission") ||
    normSlug.includes("cli-reference") ||
    normSlug === "commands"
  ) {
    return "config-admin";
  }

  return "claude-code";
}
