> ## Documentation Index
> Fetch the complete documentation index at: https://code.claude.com/docs/llms.txt
> Use this file to discover all available pages before exploring further.

# Использование функций Claude Code в SDK

> Загружайте инструкции проекта, skills, hooks и другие функции Claude Code в ваши SDK-агентов.

Agent SDK построен на той же основе, что и Claude Code, что означает, что ваши SDK-агенты имеют доступ к тем же функциям на основе файловой системы: инструкции проекта (`CLAUDE.md` и правила), skills, hooks и многое другое.

Когда вы опускаете `settingSources`, `query()` читает те же настройки файловой системы, что и Claude Code CLI: пользовательские, проектные и локальные настройки, файлы CLAUDE.md, а также скиллы, агенты и команды в `.claude/`. Чтобы запустить без них, передайте `settingSources: []`. Такие входные данные, как настройки управляемой политики и глобальная конфигурация `~/.claude.json`, по-прежнему читаются. Дополнительную информацию см. в разделе [Что settingSources не контролирует](#what-settingsources-does-not-control).

## Управление параметрами файловой системы с помощью settingSources

Параметр источников параметров ([`setting_sources`](https://code.claude.com/docs/ru/agent-sdk/python#claudeagentoptions) в Python, [`settingSources`](https://code.claude.com/docs/ru/agent-sdk/typescript#settingsource) в TypeScript) контролирует, какие параметры на основе файловой системы загружает SDK. Передайте явный список для включения определённых источников или передайте пустой массив для отключения пользовательских, проектных и локальных параметров.

Этот пример загружает как пользовательские, так и проектные параметры, устанавливая `settingSources` на `["user", "project"]`:

```python Python theme={null}
from claude_agent_sdk import query, ClaudeAgentOptions, AssistantMessage, ResultMessage
import asyncio


async def main():
    async for message in query(
        prompt="Help me refactor the auth module",
        options=ClaudeAgentOptions(
            # "user" loads from ~/.claude/, "project" loads from ./.claude/ in cwd.
            # Together they give the agent access to CLAUDE.md, skills, hooks, and
            # permissions from both locations.
            setting_sources=["user", "project"],
            allowed_tools=["Read", "Edit", "Bash"],
        ),
    ):
        if isinstance(message, AssistantMessage):
            for block in message.content:
                if hasattr(block, "text"):
                    print(block.text)
        if isinstance(message, ResultMessage) and message.subtype == "success":
            print(f"\nResult: {message.result}")


asyncio.run(main())
```

```typescript TypeScript theme={null}
import { query } from "@anthropic-ai/claude-agent-sdk";

for await (const message of query({
  prompt: "Help me refactor the auth module",
  options: {
    // "user" loads from ~/.claude/, "project" loads from ./.claude/ in cwd.
    // Together they give the agent access to CLAUDE.md, skills, hooks, and
    // permissions from both locations.
    settingSources: ["user", "project"],
    allowedTools: ["Read", "Edit", "Bash"]
  }
})) {
  if (message.type === "assistant") {
    for (const block of message.message.content) {
      if (block.type === "text") console.log(block.text);
    }
  }
  if (message.type === "result" && message.subtype === "success") {
    console.log(`\nResult: ${message.result}`);
  }
}
```

Когда это выполняется, ответ ассистента выводится в stdout, а затем выводится финальная строка результата после завершения запуска.

Каждый источник загружает параметры из определённого местоположения, где `<cwd>` — это рабочий каталог, который вы передаёте через параметр `cwd`, или текущий каталог процесса, если он не установлен. Для полного определения типа см. [`SettingSource`](https://code.claude.com/docs/ru/agent-sdk/typescript#settingsource) (TypeScript) или [`SettingSource`](https://code.claude.com/docs/ru/agent-sdk/python#settingsource) (Python).

| Источник | Что он загружает | Местоположение |
| :- | :- | :- |
| `"project"` | Project `settings.json` и hooks; project CLAUDE.md и `.claude/rules/*.md`; project skills, commands и subagents | `<cwd>/.claude/` для `settings.json` и hooks; `<cwd>` и каждый родительский каталог для CLAUDE.md и rules; `<cwd>` и каждый родительский каталог вверх до корня репозитория для skills, commands и subagents, плюс папки `.claude/skills/`, `.claude/commands/` и `.claude/agents/` каждого каталога, который вы передаёте через параметр `additionalDirectories` или `add_dirs`, который SDK передаёт Claude Code как [`--add-dir`](https://code.claude.com/docs/ru/permissions#additional-directories-grant-file-access-not-configuration) |
| `"user"` | User `settings.json`; user CLAUDE.md и `~/.claude/rules/*.md`; user skills, commands и subagents | `~/.claude/` для `settings.json`, CLAUDE.md и rules; `~/.claude/skills/`, `~/.claude/commands/` и `~/.claude/agents/` для skills, commands и subagents |
| `"local"` | CLAUDE.local.md, `.claude/settings.local.json` | `<cwd>/.claude/` для `settings.local.json`, который [также может загружаться из корня репозитория](https://code.claude.com/docs/ru/settings.md#where-claude-code-keeps-the-local-file-in-a-git-repository), когда `<cwd>` находится внутри Git-репозитория; `<cwd>` и каждый родительский каталог для CLAUDE.local.md |

Опускание `settingSources` эквивалентно `["user", "project", "local"]`.

Параметр `cwd` определяет, где SDK ищет входные данные уровня проекта. Project `settings.json` загружается из `<cwd>/.claude/` без резервного варианта для родительского каталога.

### Что settingSources не контролирует

`settingSources` охватывает пользовательские, проектные и локальные параметры. Несколько входов читаются независимо от его значения:

| Вход | Поведение | Для отключения |
| :- | :- | :- |
| Параметры управляемой политики | Политика, управляемая конечной точкой, такая как MDM plist, политика реестра или файл управляемых параметров, загружается с хоста. [Параметры, управляемые сервером](https://code.claude.com/docs/ru/server-managed-settings.md) загружаются при [подходящей конфигурации](https://code.claude.com/docs/ru/server-managed-settings.md#platform-availability) когда сеанс аутентифицируется с помощью подходящих учётных данных, таких как вход OAuth организации, напрямую настроенный ключ API или `user_oauth` [профиль Anthropic](https://code.claude.com/docs/ru/authentication.md#anthropic-profiles-and-federation-credentials) | Политика конечной точки: удалите файл управляемых параметров, plist или политику реестра с хоста. Параметры, управляемые сервером: [Owner](https://code.claude.com/docs/ru/server-managed-settings.md#access-control) в вашей организации Claude контролирует их; вы не можете отключить их из SDK |
| `~/.claude.json` глобальная конфигурация | Всегда читается | Переместите с помощью `CLAUDE_CONFIG_DIR` в `env` |
| Автоматическая память в `~/.claude/projects/<project>/memory/` | Загружается в системный запрос при запуске сеанса. Агент записывает новые воспоминания туда с помощью стандартных инструментов `Write` и `Edit` вместо специального инструмента памяти, поэтому эти инструменты должны быть включены, чтобы агент мог сохранять воспоминания | Установите `autoMemoryEnabled: false` в параметрах или `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1` в `env` |
| [claude.ai MCP connectors](https://code.claude.com/docs/ru/mcp.md#use-mcp-servers-from-claude-ai) | Загружаются, когда сессия аутентифицируется с помощью вашего входа claude.ai. Не загружаются, когда `CLAUDE_CODE_OAUTH_TOKEN` содержит токен из [`claude setup-token`](https://code.claude.com/docs/ru/authentication#generate-a-long-lived-token). Передача `mcpServers: {}` не подавляет коннекторы | Установите `strictMcpConfig: true`, [`disableClaudeAiConnectors: true`](https://code.claude.com/docs/ru/mcp#disable-claude-ai-connectors) в параметрах или `ENABLE_CLAUDEAI_MCP_SERVERS=false` в `env` |
| [`sandbox.credentials`](https://code.claude.com/docs/ru/sandboxing#protect-credentials) записи `deny` и записи файла `mask` в `~/.claude/settings.json` | Когда запускается [command sandbox](https://code.claude.com/docs/ru/sandboxing.md), Claude Code применяет записи `deny` и сохраняет записи `mask` в `credentials.files` как ограничения даже когда `settingSources` исключает пользовательские параметры. Claude Code использует эти записи только для сужения того, к чему могут получить доступ изолированные команды | Удалите записи из `~/.claude/settings.json` |

> [!WARNING]
>
> Не полагайтесь на параметры `query()` по умолчанию для изоляции в многопользовательской среде. Поскольку входы выше читаются независимо от `settingSources`, процесс SDK может подхватить конфигурацию уровня хоста и память для каждого каталога. Для развёртываний в многопользовательской среде запустите каждого пользователя в собственной файловой системе и установите `settingSources: []` плюс `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1` в `env`. [Параметры, управляемые сервером](https://code.claude.com/docs/ru/server-managed-settings.md), загружаются при аутентификации процесса с помощью учётных данных организации; изоляция файловой системы их не удаляет. См. [Безопасное развёртывание](https://code.claude.com/docs/ru/agent-sdk/secure-deployment.md).

## Инструкции проекта (CLAUDE.md и правила)

Файлы `CLAUDE.md` и файлы `.claude/rules/*.md` дают вашему агенту постоянный контекст о вашем проекте: соглашения кодирования, команды сборки, архитектурные решения и инструкции. Когда `settingSources` включает `"project"`, как в примере [`settingSources`](#control-filesystem-settings-with-settingsources), SDK загружает эти файлы в контекст при запуске сессии. Затем агент следует вашим соглашениям проекта без необходимости повторять их в каждом промпте.

### Местоположения загрузки CLAUDE.md

| Уровень | Местоположение | Когда загружается |
| :- | :- | :- |
| Project (root) | `<cwd>/CLAUDE.md` или `<cwd>/.claude/CLAUDE.md` | `settingSources` включает `"project"` |
| Project rules | `<cwd>/.claude/rules/*.md` и `.claude/rules/*.md` в каждом родительском каталоге | `settingSources` включает `"project"` |
| Project (parent dirs) | Файлы `CLAUDE.md` в каталогах выше `cwd` | `settingSources` включает `"project"`, загружается при запуске сессии |
| Project (child dirs) | Файлы `CLAUDE.md` в подкаталогах `cwd` | `settingSources` включает `"project"`, загружается [по требованию](https://code.claude.com/docs/ru/memory.md#how-claude-md-files-load) |
| Local | `<cwd>/CLAUDE.local.md` и `CLAUDE.local.md` в каждом родительском каталоге | `settingSources` включает `"local"` |
| User | `~/.claude/CLAUDE.md` | `settingSources` включает `"user"` |
| User rules | `~/.claude/rules/*.md` | `settingSources` включает `"user"` |

Все уровни являются аддитивными: если существуют как проектные, так и пользовательские файлы `CLAUDE.md`, агент видит оба. Между уровнями нет жёсткого правила приоритета; если инструкции конфликтуют, результат зависит от того, как Claude их интерпретирует. Напишите неконфликтующие правила или явно укажите приоритет в более специфичном файле («Эти инструкции проекта переопределяют любые конфликтующие пользовательские значения по умолчанию»).

> [!TIP]
>
> Вы также можете внедрить контекст непосредственно через `systemPrompt` без использования файлов `CLAUDE.md`. См. [Изменение системных промптов](https://code.claude.com/docs/ru/agent-sdk/modifying-system-prompts.md). Используйте `CLAUDE.md`, когда вы хотите, чтобы один и тот же контекст был общим между интерактивными сессиями Claude Code и вашими SDK-агентами.

О том, как структурировать и организовать содержимое `CLAUDE.md`, см. [Управление памятью Claude](https://code.claude.com/docs/ru/memory.md).

## Skills

Skills — это файлы markdown, которые дают вашему агенту специализированные знания и вызываемые рабочие процессы. В отличие от `CLAUDE.md` (который загружается каждый сеанс), skills загружаются по требованию. Агент получает описания skills при запуске и загружает полное содержимое при необходимости.

Skills обнаруживаются из файловой системы через `settingSources`. Когда параметр `skills` в `query()` опущен, обнаруженные пользовательские и проектные skills включены и инструмент Skill доступен, что соответствует поведению CLI. Чтобы управлять тем, какие skills может вызывать основной агент, передайте `skills` как `"all"`, список имён skills или `[]` для отключения всех. Если вы также передаёте список `tools`, включите в него `"Skill"`, чтобы Claude мог вызывать skills.

```python Python theme={null}
from claude_agent_sdk import query, ClaudeAgentOptions, ResultMessage
import asyncio


# Skills in .claude/skills/ are discovered automatically
# when settingSources includes "project"
async def main():
    async for message in query(
        prompt="Review this PR using our code review checklist",
        options=ClaudeAgentOptions(
            setting_sources=["user", "project"],
            skills="all",
            allowed_tools=["Read", "Grep", "Glob"],
        ),
    ):
        if isinstance(message, ResultMessage) and message.subtype == "success":
            print(message.result)


asyncio.run(main())
```

```typescript TypeScript theme={null}
import { query } from "@anthropic-ai/claude-agent-sdk";

// Skills in .claude/skills/ are discovered automatically
// when settingSources includes "project"
for await (const message of query({
  prompt: "Review this PR using our code review checklist",
  options: {
    settingSources: ["user", "project"],
    skills: "all",
    allowedTools: ["Read", "Grep", "Glob"]
  }
})) {
  if (message.type === "result" && message.subtype === "success") {
    console.log(message.result);
  }
}
```

> [!NOTE]
>
> Skills должны быть созданы как артефакты файловой системы (`.claude/skills/<name>/SKILL.md`). SDK не имеет программного API для регистрации skills. См. [Agent Skills в SDK](https://code.claude.com/docs/ru/agent-sdk/skills.md) для полных деталей.

## Hooks

SDK поддерживает два способа определения hooks, и они работают рядом:

* **Filesystem hooks:** команды оболочки, определённые в `settings.json`, загружаются, когда `settingSources` включает соответствующий источник. Это те же hooks, которые вы бы настроили для [интерактивных сеансов Claude Code](https://code.claude.com/docs/ru/hooks-guide.md).
* **Programmatic hooks:** функции обратного вызова, передаваемые непосредственно в `query()`. Они выполняются в процессе вашего приложения и могут возвращать структурированные решения. См. [Управление выполнением с помощью hooks](https://code.claude.com/docs/ru/agent-sdk/hooks.md).

Обратные вызовы хуков получают входные данные инструмента и возвращают словарь решения. Для `PreToolUse` верните `{}`, чтобы не принимать решения; в этом случае применяется обычный [процесс проверки разрешений](https://code.claude.com/docs/ru/agent-sdk/permissions.md#how-permissions-are-evaluated). Чтобы заблокировать выполнение, верните объект `hookSpecificOutput` с `permissionDecision: "deny"` и `permissionDecisionReason`. Причина отправляется Claude как результат инструмента. См. [руководство по хукам](https://code.claude.com/docs/ru/agent-sdk/hooks.md) для полной сигнатуры обратного вызова и типов возврата.

```python Python theme={null}
from claude_agent_sdk import query, ClaudeAgentOptions, HookMatcher, ResultMessage
import asyncio


# PreToolUse hook callback. Positional args:
#   input_data: HookInput dict with tool_name, tool_input, hook_event_name
#   tool_use_id: str | None, the ID of the tool call being intercepted
#   context: HookContext, reserved for future abort-signal support
async def audit_bash(input_data, tool_use_id, context):
    command = input_data.get("tool_input", {}).get("command", "")
    if "rm -rf" in command:
        return {
            "hookSpecificOutput": {
                "hookEventName": "PreToolUse",
                "permissionDecision": "deny",
                "permissionDecisionReason": "Destructive command blocked",
            }
        }
    return {}  # Empty dict: no decision, normal permissions apply


# Filesystem hooks from .claude/settings.json run automatically
# when settingSources loads them. You can also add programmatic hooks:
async def main():
    async for message in query(
        prompt="Refactor the auth module",
        options=ClaudeAgentOptions(
            setting_sources=["project"],  # Loads hooks from .claude/settings.json
            hooks={
                "PreToolUse": [
                    HookMatcher(matcher="Bash", hooks=[audit_bash]),
                ]
            },
        ),
    ):
        if isinstance(message, ResultMessage) and message.subtype == "success":
            print(message.result)


asyncio.run(main())
```

```typescript TypeScript theme={null}
import { query, type HookInput, type HookJSONOutput } from "@anthropic-ai/claude-agent-sdk";

// PreToolUse hook callback. HookInput is a discriminated union on
// hook_event_name, so narrowing on it gives TypeScript the right
// tool_input shape for this event.
const auditBash = async (input: HookInput): Promise<HookJSONOutput> => {
  if (input.hook_event_name !== "PreToolUse") return {};
  const toolInput = input.tool_input as { command?: string };
  if (toolInput.command?.includes("rm -rf")) {
    return {
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: "Destructive command blocked",
      },
    };
  }
  return {}; // Empty object: no decision, normal permissions apply
};

// Filesystem hooks from .claude/settings.json run automatically
// when settingSources loads them. You can also add programmatic hooks:
for await (const message of query({
  prompt: "Refactor the auth module",
  options: {
    settingSources: ["project"], // Loads hooks from .claude/settings.json
    hooks: {
      PreToolUse: [{ matcher: "Bash", hooks: [auditBash] }]
    }
  }
})) {
  if (message.type === "result" && message.subtype === "success") {
    console.log(message.result);
  }
}
```

### Когда использовать какой тип hook

| Тип hook | Лучше всего для |
| :- | :- |
| **Filesystem** (`settings.json`) | Совместное использование hooks между сеансами CLI и SDK. Поддерживает `"command"` (shell-скрипты), `"http"` (POST на конечную точку), `"mcp_tool"` (вызов инструмента подключённого MCP-сервера), `"prompt"` (LLM оценивает запрос) и `"agent"` (порождает агента-верификатора). Они срабатывают в основном агенте и любых подагентах, которые он порождает. |
| **Programmatic** (обратные вызовы в `query()`) | Логика, специфичная для приложения, структурированные решения и интеграция в процессе. Эти обратные вызовы также срабатывают внутри подагентов. Входные данные hook, первый аргумент обратного вызова, содержат поля `agent_id` и `agent_type`, которые определяют, какой агент запустил hook. |

> [!NOTE]
>
> TypeScript SDK поддерживает дополнительные события hook помимо Python, включая `SessionStart`, `SessionEnd`, `TeammateIdle` и `TaskCompleted`. См. [руководство hooks](https://code.claude.com/docs/ru/agent-sdk/hooks.md) для полной таблицы совместимости событий.

Для полных деталей о programmatic hooks см. [Управление выполнением с помощью hooks](https://code.claude.com/docs/ru/agent-sdk/hooks.md). Для синтаксиса filesystem hook см. [Hooks](https://code.claude.com/docs/ru/hooks.md).

## Выбор правильной функции

Agent SDK предоставляет вам доступ к нескольким способам расширения поведения вашего агента. Если вы не уверены, какой использовать, эта таблица отображает общие цели на правильный подход.

| Вы хотите... | Используйте | Поверхность SDK |
| :- | :- | :- |
| Установить соглашения проекта, которые ваш агент всегда соблюдает | [CLAUDE.md](https://code.claude.com/docs/ru/memory.md) | `settingSources: ["project"]` загружает его автоматически |
| Дать агенту справочный материал, который он загружает при необходимости | [Skills](https://code.claude.com/docs/ru/agent-sdk/skills.md) | `settingSources` + `skills` опция |
| Запустить повторно используемый рабочий процесс (развёртывание, проверка, выпуск) | [User-invocable skills](https://code.claude.com/docs/ru/agent-sdk/skills.md) | `settingSources` + `skills` опция |
| Делегировать изолированную подзадачу свежему контексту (исследование, проверка) | [Subagents](https://code.claude.com/docs/ru/agent-sdk/subagents.md) | параметр `agents` + `allowedTools: ["Agent"]` |
| Координировать несколько экземпляров Claude Code с общими списками задач и прямой передачей сообщений между агентами | [Agent teams](https://code.claude.com/docs/ru/agent-teams.md) | Не настраивается напрямую через параметры SDK. Agent teams — это функция CLI, где один сеанс действует как лидер команды, координируя работу независимых товарищей по команде |
| Запустить детерминированную логику на вызовах инструментов (аудит, блокировка, преобразование) | [Hooks](https://code.claude.com/docs/ru/agent-sdk/hooks.md) | параметр `hooks` с обратными вызовами или shell-скрипты, загруженные через `settingSources` |
| Дать Claude структурированный доступ к инструменту для внешнего сервиса | [MCP](https://code.claude.com/docs/ru/agent-sdk/mcp.md) | параметр `mcpServers` |

Каждая функция, которую вы включаете, добавляет к контекстному окну вашего агента. Для затрат на функцию и того, как эти функции слоятся вместе, см. [Расширение Claude Code](https://code.claude.com/docs/ru/features-overview.md#understand-context-costs).

## Связанные ресурсы

* [Расширение Claude Code](https://code.claude.com/docs/ru/features-overview.md): Концептуальный обзор всех функций расширения с таблицами сравнения и анализом затрат контекста
* [Skills в SDK](https://code.claude.com/docs/ru/agent-sdk/skills.md): Полное руководство по использованию skills программно
* [Subagents](https://code.claude.com/docs/ru/agent-sdk/subagents.md): Определение и вызов subagents для изолированных подзадач
* [Hooks](https://code.claude.com/docs/ru/agent-sdk/hooks.md): Перехват и управление поведением агента в ключевых точках выполнения
* [Permissions](https://code.claude.com/docs/ru/agent-sdk/permissions.md): Управление доступом к инструментам с помощью режимов, правил и обратных вызовов
* [System prompts](https://code.claude.com/docs/ru/agent-sdk/modifying-system-prompts.md): Внедрение контекста без файлов CLAUDE.md
