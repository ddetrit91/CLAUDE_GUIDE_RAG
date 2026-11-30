# Domain Context & Business Logic — CLAUDE GUIDE

## Product Identity
- **Name:** CLAUDE GUIDE
- **Purpose:** Intelligent RAG AI Consultant on official Anthropic Claude Code documentation (`https://code.claude.com/docs/ru/*`), tailored for both beginners (`Новичок`) and advanced users (`Опытный`).

## Knowledge Base Collections
1. `basics-faq` — Основы, Быстрый старт, Основные понятия, Глоссарий, Устранение неполадок (FAQ)
2. `claude-code` — Использование Claude Code, Платформы и интеграции, Код-ревью и PR, Артефакты, Автоматизация, Руководства
3. `skills-plugins` — Скиллы, Плагины, Моды, Ведение маркетплейса
4. `mcp-agents` — Агенты и параллельная работа, MCP, Agent SDK
5. `config-admin` — Конфигурация, Настройки, Разрешения и песочница, Окружения, Модель, Интерфейс, Администрирование, Справочник, Ресурсы

## RAG Grounding & Safety Rules
- **Strict Grounding:** Every affirmative statement must come from retrieved chunks `[S1]..[S6]`. If evidence is missing or below confidence threshold, AI must explicitly state it is not in the official documentation.
- **Audience Adaptation:**
  - `beginner` (Новичок): Clear step-by-step explanations, minimal jargon, safe examples.
  - `pro` (Опытный): Dense technical breakdown, CLI flags, JSON schema snippets, hooks/MCP nuances.
  - `auto` (Авто): Automatically infers depth from user's question complexity.
- **Security:** 3-layer Prompt Injection defense (input detector + XML tag isolation + output leak sanitizer).
