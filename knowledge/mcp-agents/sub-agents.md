> ## Documentation Index
> Fetch the complete documentation index at: https://code.claude.com/docs/llms.txt
> Use this file to discover all available pages before exploring further.

# Создание пользовательских subagents

> Создавайте и используйте специализированные AI subagents в Claude Code для рабочих процессов, ориентированных на конкретные задачи, и улучшенного управления контекстом.

Subagents — это специализированные AI-помощники, которые обрабатывают определённые типы задач. Используйте один, когда побочная задача заполнит основной разговор результатами поиска, логами или содержимым файлов, на которые вы больше не будете ссылаться: subagent выполняет эту работу в собственном контексте и возвращает только резюме. Определите пользовательский subagent, когда вы постоянно порождаете одного и того же рабочего с одинаковыми инструкциями.

Каждый subagent работает в собственном контекстном окне с пользовательским системным приглашением, специфическим доступом к инструментам и независимыми разрешениями. Он также отправляет свои собственные запросы, которые учитываются в тех же [лимитах использования](https://code.claude.com/docs/ru/costs.md#plan-usage-breakdown), что и ваш основной разговор. Когда Claude встречает задачу, соответствующую описанию subagent, он делегирует её этому subagent, который работает независимо и возвращает результаты. Чтобы увидеть экономию контекста на практике, [визуализация контекстного окна](https://code.claude.com/docs/ru/context-window.md) проходит через сессию, где subagent обрабатывает исследование в собственном отдельном окне.

> [!NOTE]
>
> Subagents работают в рамках одной сессии. Чтобы запустить множество независимых сессий параллельно и отслеживать их из одного места, см. [background agents](https://code.claude.com/docs/ru/agent-view.md). Для отдельных сессий, которые передают сообщения друг другу, см. [cross-session messaging](https://code.claude.com/docs/ru/cross-session-messaging.md). Для скоординированной команды сессий, которые Claude порождает и контролирует, см. [agent teams](https://code.claude.com/docs/ru/agent-teams.md).

Subagents помогают вам:

* **Сохранять контекст**, отделяя исследование и реализацию от основного разговора
* **Применять ограничения**, ограничивая доступ subagent к определённым инструментам
* **Переиспользовать конфигурации** в проектах с помощью subagents уровня пользователя
* **Специализировать поведение** с помощью сфокусированных системных приглашений для конкретных областей
* **Контролировать затраты**, маршрутизируя задачи на более быстрые и дешёвые модели, такие как Haiku

Claude использует описание каждого subagent для решения о делегировании задач. Когда вы создаёте subagent, напишите чёткое описание, чтобы Claude знал, когда его использовать.

Эти описания занимают контекст, поэтому держите их краткими. Когда объединённые описания ваших subagents, кроме встроенных, превышают 15 000 токенов, Claude Code показывает [предупреждение при запуске с общим количеством токенов](https://code.claude.com/docs/ru/errors.md#agent-descriptions-are-over-the-15000-token-limit). Сократите поля `description` ваших subagents и переместите детали в системное приглашение каждого subagent, которое загружается только при запуске этого subagent.

## Встроенные subagents

Claude Code включает встроенные subagents, которые Claude автоматически использует при необходимости. Каждый наследует разрешения родительского разговора; большинство работают с ограниченным набором инструментов.

Explore и Plan запускаются без ваших файлов CLAUDE.md и снимка статуса git, чтобы исследование было быстрым и экономичным. Полный разбор того, что попадает в субагент, см. в разделе [что загружается при запуске](#what-loads-at-startup).

> [tab] Explore
>
> Быстрый агент, доступный только для чтения, оптимизированный для поиска и анализа кодовых баз.
>
> * **Model**: модель [родительского диалога](#which-model-a-nested-subagent-runs-on). Когда родительский диалог работает на Fable, Explore работает на Opus или остаётся на Fable в зависимости от способа подключения.
>   * С подпиской Claude, учётной записью Anthropic Console или [LLM-шлюзом](https://code.claude.com/docs/ru/llm-gateway), доступным через `ANTHROPIC_BASE_URL`, Explore работает на модели Opus, в которую разрешается [псевдоним `opus`](https://code.claude.com/docs/ru/model-config#model-aliases).
>   * На Amazon Bedrock, Google Cloud's Agent Platform, Microsoft Foundry, [Claude Platform on AWS](https://code.claude.com/docs/ru/claude-platform-on-aws.md) или [шлюзе Claude apps](https://code.claude.com/docs/ru/claude-apps-gateway) Explore остаётся на Fable.
> * **Tools**: инструменты только для чтения; Write и Edit запрещены
> * **Purpose**: обнаружение файлов, поиск кода, исследование кодовой базы
>
> [Пользовательский или проектный субагент](#choose-the-subagent-scope) с именем `Explore` переопределяет встроенный и сохраняет собственное поле `model`, поэтому определите его с `model: haiku`, чтобы запускать исследование на модели с более низкой стоимостью. Чтобы принудительно назначить одну модель каждому субагенту, включая Explore, см. [Запуск каждого субагента на одной модели](#run-every-subagent-on-one-model).
>
> Claude делегирует Explore, когда ему нужно искать или понимать кодовую базу без внесения изменений. Это сохраняет результаты исследования вне контекста основного разговора.
>
> При вызове Explore Claude указывает уровень тщательности: **quick** для целевых поисков, **medium** для сбалансированного исследования или **very thorough** для комплексного анализа.

> [tab] Plan
>
> Исследовательский агент, используемый во время [plan mode](https://code.claude.com/docs/ru/permission-modes.md#analyze-before-you-edit-with-plan-mode) для сбора контекста перед представлением плана.
>
> * **Model**: наследуется из [родительского диалога](#which-model-a-nested-subagent-runs-on), если только вы не установите `CLAUDE_CODE_SUBAGENT_MODEL` и не [назначите её принудительно каждому субагенту](#run-every-subagent-on-one-model)
> * **Tools**: инструменты только для чтения; Write и Edit запрещены
> * **Purpose**: исследование кодовой базы для планирования
>
> Когда вы находитесь в режиме плана и Claude нужно понять вашу кодовую базу, он делегирует исследование subagent Plan, чтобы результаты исследования оставались в отдельном окне контекста, а основной разговор оставался доступным только для чтения.

> [tab] General-purpose
>
> Способный агент для сложных многошаговых задач, требующих как исследования, так и действия.
>
> * **Model**: по умолчанию модель родительского диалога в соответствии с [порядком моделей](#choose-a-model)
> * **Tools**: каждый инструмент, [доступный для субагентов](#available-tools)
> * **Purpose**: сложное исследование, многошаговые операции, модификация кода
>
> Claude делегирует general-purpose, когда задача требует как исследования, так и модификации, сложного рассуждения для интерпретации результатов или нескольких зависимых шагов.

> [tab] Other
>
> Claude Code включает дополнительные вспомогательные агенты для конкретных задач.
>
> | Agent | Model | Когда Claude его использует |
> | :- | :- | :- |
> | claude | Нет собственной; следует [порядку моделей](#choose-a-model), когда Claude порождает его как subagent | Когда задача не подходит более специализированному агенту. Универсальный агент со всеми инструментами [доступными для subagents](#available-tools). Также агент по умолчанию для отправленной [фоновой сессии](https://code.claude.com/docs/ru/agent-view.md); [в каком режиме разрешений он запускается](https://code.claude.com/docs/ru/agent-view.md#permission-mode-model-and-effort) зависит от того, как была запущена сессия |
> | statusline-setup | Sonnet | Когда вы запускаете `/statusline` для настройки строки состояния |
> | claude-code-guide | Haiku | Когда вы задаёте вопросы о функциях Claude Code |
> | web-fetch | Haiku или модель диалога, который его запускает, [когда он не может использовать Haiku](https://code.claude.com/docs/ru/tools-reference.md#which-model-the-web-fetch-subagent-runs-on) | Когда Claude читает веб-страницу в [сессии, использующей этот субагент](https://code.claude.com/docs/ru/tools-reference.md#web-fetch-subagent) |

Встроенные subagents регистрируются по умолчанию в интерактивных сессиях. Чтобы ограничить их:

* Чтобы заблокировать определённый встроенный тип, добавьте его в `permissions.deny`, как показано в [Отключение определённых subagents](#disable-specific-subagents).
* Чтобы предотвратить делегирование Claude к любому subagent, запретите сам инструмент `Agent` с помощью [`permissions.deny`](https://code.claude.com/docs/ru/permissions#tool-specific-permission-rules).
* Чтобы удалить только встроенные subagents `Explore` и `Plan`, установите [`CLAUDE_CODE_DISABLE_EXPLORE_PLAN_AGENTS=1`](https://code.claude.com/docs/ru/env-vars). Claude читает и исследует файлы напрямую вместо делегирования им. Требуется Claude Code версии 2.1.198 или позже.
* В [неинтерактивном режиме](https://code.claude.com/docs/ru/headless.md) и [Agent SDK](https://code.claude.com/docs/ru/agent-sdk/overview.md) установите [`CLAUDE_AGENT_SDK_DISABLE_BUILTIN_AGENTS=1`](https://code.claude.com/docs/ru/env-vars) для удаления всех встроенных типов и предоставления только ваших собственных.

Вызов инструмента Agent, который опускает `subagent_type`, завершается ошибкой [`subagent_type is required`](https://code.claude.com/docs/ru/errors#subagent-type-is-required), когда сессия не имеет `general-purpose` subagent для отката.

Помимо этих встроенных субагентов, вы можете создавать свои собственные с пользовательскими промптами, ограничениями инструментов, режимами разрешений, хуками и скиллами.

## Быстрый старт: создание вашего первого субагента

Субагенты — это файлы Markdown с YAML frontmatter. Чтобы создать субагента, попросите Claude написать его для вас или [напишите файл самостоятельно](#write-subagent-files).

Это пошаговое руководство создаёт субагента уровня пользователя, который проверяет код и предлагает улучшения.

**1. Попросите Claude создать субагента**

В Claude Code опишите субагента, которого вы хотите создать, и где его сохранить:

```text wrap theme={null}
Create a personal code-improver subagent in ~/.claude/agents/ that scans
files and suggests improvements for readability, performance, and best
practices. It should explain each issue, show the current code, and
provide an improved version. Make it read-only and have it use Sonnet.
```

Claude создаёт файл с `name`, `description`, списком `tools`, `model` и системным промптом.

**2. Проверьте файл**

Откройте `~/.claude/agents/code-improver.md` и убедитесь, что frontmatter соответствует тому, что вы запросили. Результат выглядит так:

```markdown theme={null}
---
name: code-improver
description: Scans files and suggests improvements for readability, performance, and best practices. Use after writing or modifying code.
tools: Read, Grep, Glob
model: sonnet
---

You are a code improvement specialist. For each issue you find, explain
the problem, show the current code, and provide an improved version.
```

Поскольку файл находится в `~/.claude/agents/`, субагент доступен в каждом проекте на вашей машине. Чтобы ограничить его одним проектом, переместите его в каталог `.claude/agents/` этого проекта. [Выберите область действия субагента](#choose-the-subagent-scope) сравнивает эти два варианта.

**3. Попробуйте**

Попросите Claude делегировать задачу новому субагенту:

```text wrap theme={null}
Use the code-improver agent to suggest improvements in this project
```

Claude делегирует задачу вашему новому субагенту, который сканирует кодовую базу и возвращает предложения по улучшению. В транскрипте делегирование отображается как строка вызова инструмента, показывающая имя субагента, за которым следует краткое описание задачи, например `code-improver(Suggest code improvements)`.

Если Claude не может найти нового субагента, перезапустите Claude Code и попробуйте снова.

Теперь у вас есть субагент, которого вы можете использовать в любом проекте на вашей машине для анализа кодовых баз и предложения улучшений.

> [!NOTE]
>
> Запуск `/agents` выводит напоминание попросить Claude или отредактировать `.claude/agents/` и `~/.claude/agents/` напрямую.
> На Claude Code v2.1.197 и более ранних версиях `/agents` открывает интерактивный мастер с вкладкой **Running**, которая отображает активных субагентов, и вкладкой **Library** для их создания, редактирования и удаления.&#x20;

## Настройка subagents

Расположение файла субагента определяет, кому он доступен, а его frontmatter определяет, что он может делать.

### Выберите область subagent

Сохраняйте файлы subagent в разных местах в зависимости от области. Когда несколько subagents имеют одно и то же имя, Claude Code использует тот, который находится в местоположении с более высоким приоритетом.

| Location | Scope | Priority | Как создать |
| :- | :- | :- | :- |
| Managed settings | Организация | 1 (наивысший) | Развёрнуто через [managed settings](https://code.claude.com/docs/ru/settings.md) |
| `--agents` CLI flag | Текущая сессия | 2 | Передайте JSON при запуске Claude Code |
| `.claude/agents/` | Текущий проект | 3 | Попросите Claude или создайте файл вручную |
| `~/.claude/agents/` | Все ваши проекты | 4 | Попросите Claude или создайте файл вручную |
| Директория `agents/` plugin | Где включен plugin | 5 (наименьший) | Установлено с [plugins](https://code.claude.com/docs/ru/plugins/overview.md) |

**Project subagents** (`.claude/agents/`) идеальны для subagents, специфичных для кодовой базы. Проверьте их в систему контроля версий, чтобы ваша команда могла использовать и улучшать их совместно.

Project subagents обнаруживаются путём прохода вверх от текущей рабочей директории, поэтому каждый `.claude/agents/` между ней и корнем репозитория сканируется. Когда более одной из этих вложенных директорий определяет одно и то же `name`, Claude Code использует определение, ближайшее к рабочей директории.

Когда вы добавляете директорию с помощью `--add-dir` или `/add-dir`, Claude Code также загружает её папку `.claude/agents/` вместе с project subagents. См. [Additional directories](https://code.claude.com/docs/ru/permissions.md#additional-directories-grant-file-access-not-configuration) для того, какие другие типы конфигурации загружаются из `--add-dir`. Чтобы поделиться subagents в проектах без `--add-dir`, используйте `~/.claude/agents/` или [plugin](https://code.claude.com/docs/ru/plugins/overview.md).

**User subagents** (`~/.claude/agents/`) — это личные subagents, доступные во всех ваших проектах.

Claude Code сканирует `.claude/agents/` и `~/.claude/agents/` рекурсивно, поэтому вы можете организовать определения в подпапки, такие как `agents/review/` или `agents/research/`. Путь подпапки не влияет на то, как идентифицируется или вызывается subagent, потому что идентичность происходит только из поля `name` frontmatter.

> [!NOTE]
>
> Следите за уникальностью значений `name` во всех подпапках. Если два файла в одном каталоге `.claude/agents/` объявляют одно и то же имя, Claude Code загружает только один из них. Проверка настройки [`/doctor`](https://code.claude.com/docs/ru/commands#all-commands) сообщает о файлах в одном каталоге с одинаковыми именами и предлагает переименовать или удалить все, кроме одного.

Директории `agents/` plugin также сканируются рекурсивно. В отличие от областей проекта и пользователя, подпапка внутри директории `agents/` plugin становится частью [scoped identifier](#invoke-subagents-explicitly): файл в `agents/review/security.md` в plugin `my-plugin` регистрируется как `my-plugin:review:security`.

**CLI-определённые subagents** передаются как JSON при запуске Claude Code. Они существуют только для этой сессии и не сохраняются на диск, что делает их полезными для быстрого тестирования или скриптов автоматизации. Вы можете определить несколько subagents в одном вызове `--agents`:

> [tab] macOS, Linux, WSL
>
> ```bash theme={null}
> claude --agents '{
>   "code-reviewer": {
>     "description": "Expert code reviewer. Use proactively after code changes.",
>     "prompt": "You are a senior code reviewer. Focus on code quality, security, and best practices.",
>     "tools": ["Read", "Grep", "Glob", "Bash"],
>     "model": "sonnet"
>   },
>   "debugger": {
>     "description": "Debugging specialist for errors and test failures.",
>     "prompt": "You are an expert debugger. Analyze errors, identify root causes, and provide fixes."
>   }
> }'
> ```

> [tab] Windows PowerShell
>
> ```powershell theme={null}
> claude --agents @'
> {
>   "code-reviewer": {
>     "description": "Expert code reviewer. Use proactively after code changes.",
>     "prompt": "You are a senior code reviewer. Focus on code quality, security, and best practices.",
>     "tools": ["Read", "Grep", "Glob", "Bash"],
>     "model": "sonnet"
>   },
>   "debugger": {
>     "description": "Debugging specialist for errors and test failures.",
>     "prompt": "You are an expert debugger. Analyze errors, identify root causes, and provide fixes."
>   }
> }
> '@
> ```

В [non-interactive mode](https://code.claude.com/docs/ru/headless.md) `--agents` также принимает путь к файлу JSON, содержащему тот же объект, для определений, слишком больших для передачи в командной строке. Например, `claude -p --agents ./agents.json "Review my changes"` читает определения из этого файла. В интерактивной сессии Claude Code отказывает в пути к файлу. Форма файла требует Claude Code v2.1.281 или позже.

Каждый ключ верхнего уровня в JSON — это имя агента, и его значение — это определение этого агента. Не начинайте имя с `-`. Определение принимает эти поля:

* **`prompt`**: системное приглашение агента, эквивалентное телу markdown в файловых subagents. `prompt` может быть пустым. Если вы выбираете агента с пустым `prompt` и без поля `memory` в качестве агента сессии с помощью `--agent`, системное приглашение сессии остаётся неизменным. Пустой `prompt` требует Claude Code v2.1.281 или позже.
* **[Поля Frontmatter](#supported-frontmatter-fields)**: `description`, `tools`, `disallowedTools`, `model`, `permissionMode`, `mcpServers`, `hooks`, `maxTurns`, `autoCompactWindow`, `skills`, `initialPrompt`, `memory`, `effort`, `background`, `omitClaudeMd` и `isolation`.
* **Игнорируемые поля**: `color` и `experimental` не принимаются здесь и игнорируются, а не отклоняются.

Для того, что Claude Code делает со значением, которое он не может загрузить, и флагов и переменной окружения, которые пропускают эту проверку, см. [`Invalid --agents configuration`](https://code.claude.com/docs/ru/errors#invalid-agents-configuration).

**Managed subagents** развёртываются администраторами организации. Поместите файлы markdown в `.claude/agents/` внутри [директории managed settings](https://code.claude.com/docs/ru/managed-settings.md#delivery-mechanisms), используя тот же формат frontmatter, что и project и user subagents. Managed определения имеют приоритет над project и user subagents с тем же именем.

**Plugin subagents** поступают из [plugins](https://code.claude.com/docs/ru/plugins/overview.md), которые вы установили. Они загружаются автоматически вместе с вашими пользовательскими subagents и появляются в typeahead @-упоминания под их scoped name. См. [справку по компонентам plugin](https://code.claude.com/docs/ru/plugins/components.md#agents) для деталей создания plugin subagents.

> [!NOTE]
>
> По соображениям безопасности субагенты плагинов не поддерживают поля frontmatter `hooks`, `mcpServers` и `permissionMode`. Эти поля игнорируются при загрузке агентов из плагина. Если они вам нужны, скопируйте файл агента в `.claude/agents/` или `~/.claude/agents/`. Вы также можете добавить правила в [`permissions.allow`](https://code.claude.com/docs/ru/settings-reference#permissions-allow) в `settings.json` или `settings.local.json`, но эти правила применяются ко всей сессии, а не только к субагенту плагина.
>
> Если вы автор плагина, вместо этого поставляйте хуки в файле [`hooks/hooks.json`](https://code.claude.com/docs/ru/plugins/components#hooks) плагина, а MCP-серверы — в его [`.mcp.json`](https://code.claude.com/docs/ru/plugins/components#mcp-servers). Они применяются всякий раз, когда плагин включён, а не только внутри субагента.

Определение субагента можно также повторно использовать для участника [команды агентов](https://code.claude.com/docs/ru/agent-teams.md): укажите тип субагента, когда просите Claude создать участника команды, и Claude Code применит к нему части этого определения. В разделе [Использование определений субагентов для участников команды](https://code.claude.com/docs/ru/agent-teams.md#use-subagent-definitions-for-teammates) указано, какие области действия и какие части применяются в каждом режиме отображения.

### Напишите файлы subagent

Файлы subagent используют YAML frontmatter для конфигурации, за которым следует системное приглашение в Markdown:

> [!NOTE]
>
> Claude Code наблюдает за `~/.claude/agents/` и `.claude/agents/`. Когда вы добавляете или редактируете файл subagent на диск, или просите Claude написать его для вас, Claude Code обнаруживает изменение в течение нескольких секунд и следующее делегирование использует обновленное определение без необходимости перезагрузки.
>
> В некоторых случаях перезапуск всё же нужен:
>
> * Claude Code не наблюдает `.claude/agents/` внутри директорий, добавленных с помощью `--add-dir` или `/add-dir`, поэтому после добавления или редактирования subagent там, перезагрузитесь для загрузки изменения.
> * Сессии, запущенные с `--disable-slash-commands`, вообще не наблюдают эти директории.

```markdown .claude/agents/code-reviewer.md theme={null}
---
name: code-reviewer
description: Reviews code for quality and best practices
tools: Read, Glob, Grep
model: sonnet
---

You are a code reviewer. When invoked, analyze the code and provide
specific, actionable feedback on quality, security, and best practices.
```

Frontmatter определяет метаданные и конфигурацию субагента. Тело становится системным промптом, который направляет поведение субагента. Субагенты получают этот системный промпт и базовые сведения об окружении, такие как рабочий каталог, а не системный промпт Claude Code.

В [non-interactive mode](https://code.claude.com/docs/ru/headless.md) передайте [`--append-subagent-system-prompt`](https://code.claude.com/docs/ru/cli-reference#cli-flags) для добавления вашего текста в конец системного приглашения каждого subagent, включая вложенные subagents, кроме [forked subagent](#fork-the-current-conversation), который переиспользует приглашение разговора. Требует Claude Code v2.1.205 или позже. Если ваш текст слишком длинный для передачи в командной строке, сохраните его в файл и передайте путь с помощью `--append-subagent-system-prompt-file` вместо этого. Флаг файла требует Claude Code v2.1.261 или позже.

Subagent начинает работу в текущей рабочей директории основного разговора. В пределах subagent команды `cd` не сохраняются между вызовами инструментов Bash или PowerShell и не влияют на рабочую директорию основного разговора. Чтобы дать subagent изолированную копию репозитория вместо этого, установите [`isolation: worktree`](#supported-frontmatter-fields).

Субагент с `isolation: worktree` выполняет свои команды Bash и PowerShell внутри своего worktree. Команда, рабочий каталог которой вместо этого указывает на вашу основную рабочую копию, например потому что каталог worktree был удалён во время работы субагента, завершается с ошибкой.

Эта проверка рабочего каталога охватывает весь репозиторий, содержащий каталог, из которого вы запустили Claude Code. Если ваша сессия сама работает в связанном [worktree](https://code.claude.com/docs/ru/worktrees.md), проверка также охватывает основную рабочую копию, с которой связан этот worktree.

Для команд Bash Claude Code также проверяет саму команду двумя способами:

* Он блокирует команду, которая перенаправляет git в основную копию.
* Он отказывает в команде, когда он не может проверить из текста команды, что любой git, который команда запускает, остаётся внутри worktree, например когда имя команды вычисляется во время выполнения.

Векторы перенаправления и правила формы перечислены в разделе [How Claude Code enforces isolation](https://code.claude.com/docs/ru/worktrees.md#how-claude-code-enforces-isolation). Команды PowerShell получают только проверку рабочей директории.

Команды [Monitor](https://code.claude.com/docs/ru/tools-reference.md#monitor-tool) проходят через те же проверки рабочей директории и содержимого команды, что и команды Bash.

Когда основной разговор сам работает изолированно в worktree, Claude Code применяет те же проверки к сессии и к каждому subagent, который он порождает, включая subagents без `isolation: worktree`; см. [How Claude Code enforces isolation](https://code.claude.com/docs/ru/worktrees.md#how-claude-code-enforces-isolation).

### Справочник Frontmatter

Настройте subagent с помощью YAML [frontmatter](https://code.claude.com/docs/ru/glossary.md#frontmatter) между маркерами `---` в верхней части его файла, и напишите его системное приглашение как Markdown после закрывающего `---`. Требуются только `name` и `description`.

Многословные имена полей используют camelCase, такие как `maxTurns` и `disallowedTools`, и должны точно совпадать с таблицей: Claude Code игнорирует поле, которое он не распознаёт, без сообщения об ошибке.

* Чтобы найти поле с опечаткой в subagent, который загрузился, выполните [`claude --debug`](https://code.claude.com/docs/ru/cli-reference#cli-flags) в оболочке и найдите в логе отладки `~/.claude/debug/<session-id>.txt` строку `does not recognize or apply`. Лог отладки называет до пяти полей верхнего уровня в файле subagent, которые Claude Code не распознаёт, с вероятным задуманным именем, когда есть похожее поддерживаемое поле. Требует Claude Code v2.1.296 или позже.
* Чтобы узнать, почему файл subagent не загрузился, см. [Subagent files Claude Code skips](#subagent-files-claude-code-skips).

| Field | Требуется | Description |
| :- | :- | :- |
| `name` | Да | Уникальный идентификатор длиной не более 256 символов, например `code-reviewer` или `reviewer-v2`. [Хуки](https://code.claude.com/docs/ru/hooks.md#subagentstart) получают это значение как `agent_type`. Имя файла не обязано совпадать. Имена не могут содержать `:`, который зарезервирован для [идентификаторов с областью действия плагина](https://code.claude.com/docs/ru/plugins/overview.md), таких как `my-plugin:reviewer` |
| `description` | Да | Когда Claude должен делегировать этому subagent |
| `tools` | Нет | [Инструменты](#available-tools), которые может использовать subagent, как строка, разделённая запятыми, такая как `Read, Grep, Bash` или список YAML. Наследует каждый инструмент, доступный для subagents, если опущено. Если ни один элемент в списке не разрешается в инструмент, subagent обычно [не запускается](https://code.claude.com/docs/ru/errors.md#agent-would-be-spawned-with-zero-tools) с ошибкой, называющей элементы. Чтобы предварительно загрузить Skills в контекст, используйте поле `skills` вместо перечисления `Skill` здесь |
| `disallowedTools` | Нет | Запрещаемые инструменты, удаляемые из унаследованного или указанного списка. Формат тот же, что и у `tools`. Запись со спецификатором, например `Bash(git push *)`, всё равно [удаляет инструмент целиком](#restrict-which-tools-a-subagent-can-use) |
| `model` | Нет | [Модель](#choose-a-model) для использования: `sonnet`, `opus`, `haiku`, `fable`, полный ID модели, такой как `claude-opus-5-5`, или `inherit`. Когда вы опускаете его, Claude Code выбирает модель в [subagent model order](#choose-a-model) |
| `permissionMode` | Нет | [Режим разрешений](#permission-modes): `default`, `acceptEdits`, `auto`, `dontAsk`, `bypassPermissions`, `plan` или `manual` как псевдоним для `default`. Игнорируется для [субагентов плагинов](#choose-the-subagent-scope) |
| `maxTurns` | Нет | Максимальное количество агентских ходов перед остановкой subagent. Когда subagent достигает лимита, Claude Code возвращает его вывод, отмеченный как частичный, и Claude может [возобновить его](#resume-subagents) для продолжения. Частичная маркировка требует Claude Code v2.1.246 или позже |
| `autoCompactWindow` | Нет | Уменьшает [окно автосжатия](#subagent-auto-compact-window) для этого субагента до количества токенов не менее `100000`. Требуется Claude Code v2.1.296 или новее |
| `skills` | Нет | [Skills](https://code.claude.com/docs/ru/skills.md) для предварительной загрузки в контекст subagent при запуске. Полное содержимое skill инжектируется, а не просто описание. Subagents по-прежнему могут вызывать неперечисленные project, user и plugin skills через инструмент Skill |
| `mcpServers` | Нет | [MCP servers](https://code.claude.com/docs/ru/mcp.md) доступные этому subagent. Каждая запись — это либо имя сервера, ссылающееся на уже настроенный сервер (например, `"slack"`), либо встроенное определение с именем сервера в качестве ключа и полной [конфигурацией MCP server](https://code.claude.com/docs/ru/mcp.md#installing-mcp-servers) в качестве значения. Игнорируется для [plugin subagents](#choose-the-subagent-scope) |
| `hooks` | Нет | [Lifecycle hooks](#define-hooks-for-subagents) в области этого subagent. Игнорируется для [plugin subagents](#choose-the-subagent-scope) |
| `memory` | Нет | [Область постоянной памяти](#enable-persistent-memory): `user`, `project` или `local`. Включает кросс-сессионное обучение |
| `background` | Нет | Задайте `true`, чтобы этот субагент оставался в фоне, даже когда Claude просит дождаться его. По умолчанию пользовательские субагенты, которых Claude создаёт из основного диалога, уже [запускаются в фоне](#run-subagents-in-foreground-or-background) |
| `omitClaudeMd` | Нет | Задайте `true`, чтобы запускать этого субагента без пользовательских, проектных и локальных файлов CLAUDE.md в его [начальном контексте](#what-loads-at-startup); [файлы управляемых политик](https://code.claude.com/docs/ru/memory.md#how-claude-md-files-load) по-прежнему загружаются, кроме как для [управляемых субагентов](#choose-the-subagent-scope). Используйте для субагентов, которые берут всё необходимое из промпта делегирования. Игнорируется, когда агент работает как основной агент сессии через `--agent` или настройку `agent`. Требуется Claude Code v2.1.271 или новее |
| `effort` | Нет | Уровень effort, пока этот субагент активен. Переопределяет уровень effort сессии, но не переменную окружения [`CLAUDE_CODE_EFFORT_LEVEL`](https://code.claude.com/docs/ru/env-vars#variables). Варианты: `low`, `medium`, `high`, `xhigh`, `max`; доступные уровни зависят от модели. См. [Выбор уровня effort](#choose-an-effort-level) |
| `isolation` | Нет | Установите на `worktree`, чтобы запустить субагента во временном [git worktree](https://code.claude.com/docs/ru/worktrees.md) и дать ему изолированную копию репозитория. По умолчанию копия ответвляется от вашей [ветки по умолчанию](https://code.claude.com/docs/ru/worktrees.md#choose-the-base-branch), а не от `HEAD` родительской сессии. Claude Code [может удалить worktree](https://code.claude.com/docs/ru/worktrees.md#isolate-subagents-with-worktrees), если субагент не вносит изменений |
| `color` | Нет | Цвет отображения для subagent в списке задач и транскрипте. Принимает `red`, `blue`, `green`, `yellow`, `purple`, `orange`, `pink` или `cyan` |
| `initialPrompt` | Нет | Автоматически отправляется как первый ход пользователя, когда этот агент работает как основной агент сессии (через `--agent` или параметр `agent`). [Commands](https://code.claude.com/docs/ru/commands.md) и [skills](https://code.claude.com/docs/ru/skills.md) обрабатываются. Добавляется в начало любого предоставленного пользователем приглашения. Игнорируется для [plugin subagents](#choose-the-subagent-scope) |
| `experimental` | Нет | Карта экспериментальных опций. Установите её ключ `cacheTtl` на `5m` или `1h`, чтобы выбрать [время жизни кэша промптов](https://code.claude.com/docs/ru/prompt-caching.md#choose-the-ttl-yourself) для запросов этого subagent, на том месте, которое frontmatter занимает в [порядке приоритета времени жизни кэша](https://code.claude.com/docs/ru/prompt-caching.md#choose-the-ttl-yourself). Claude Code игнорирует любое другое значение, игнорирует `1h`, пока ваша подписка Claude использует кредиты использования, и читает поле только из файлов subagent. Требует Claude Code v2.1.248 или позже |

Напишите `cacheTtl` внутри карты `experimental`, а не на верхнем уровне frontmatter.

```yaml theme={null}
---
name: repo-auditor
description: Audits a large repository and reports what it finds
experimental:
  cacheTtl: 1h
---
```

#### Файлы subagent, которые Claude Code пропускает

Claude Code пропускает файл в каталоге `agents` проекта, пользователя или управляемых настроек, а также в таком каталоге внутри каталога, добавленного с помощью `--add-dir`, если во frontmatter есть любая из следующих проблем:

* **Нет `name`**: Claude Code рассматривает файл как документацию, хранящуюся рядом с вашими агентами.
* **Открывающий `---`, который не является первой строкой файла**: Claude Code читает файл как не имеющий frontmatter и рассматривает его как документацию.
* **`name` начинается с `-`, содержит `:` или длиннее 256 символов**: Claude Code пропускает файл и записывает ошибку в лог отладки.
* **`name`, но нет `description`**: Claude Code пропускает файл и записывает причину в журнал отладки.
* **YAML, который не парсится**: Claude Code не читает никакие поля из файла, пропускает его и записывает ошибку парсинга в журнал отладки.

Чтобы увидеть журнал отладки, запустите Claude Code с `--debug`.

[Plugin subagent](https://code.claude.com/docs/ru/plugins/components.md#agents), чей frontmatter не имеет `name` или не парсится, по-прежнему загружается под его именем файла.

##### Проверьте директорию `agents` перед сессией

Чтобы найти в каталоге `agents` файлы, frontmatter которых не разбирается, выполните `claude plugin validate` для этого каталога, например `.claude/agents` или `~/.claude/agents`. Claude Code проверяет только [указанный вами каталог](https://code.claude.com/docs/ru/plugins/cli-reference.md#validate-a-directory) и не помечает файл, frontmatter которого разбирается, но не содержит `name`.

### Выберите модель

По умолчанию определённый вами субагент работает на той же модели, что и диалог, который его запускает. Чтобы выбрать его модель самостоятельно, задайте в его определении поле [`model`](#supported-frontmatter-fields) с одним из следующих значений:

* **Псевдоним модели**: `sonnet`, `opus`, `haiku` или `fable`
* **Полный ID модели**: значение, которое принимает флаг [`--model`](https://code.claude.com/docs/ru/cli-reference#cli-flags), например `claude-opus-5-5` или `claude-sonnet-5`
* **`inherit`**: модель основного диалога или, для [вложенного субагента](#which-model-a-nested-subagent-runs-on), модель субагента, который его создал

Когда модель задают несколько источников, Claude Code использует первый из них в следующем порядке:

1. Параметр `model` для конкретного вызова, который Claude может передать при запуске субагента. В вызове инструмента Agent этот параметр принимает псевдоним модели, а не полный ID модели или `inherit`.
2. Поле `model` в определении субагента, включая `inherit`
3. Переменная окружения [`CLAUDE_CODE_SUBAGENT_MODEL`](https://code.claude.com/docs/ru/model-config#environment-variables)
4. Модель основного диалога или, для вложенного субагента, модель субагента, который его создал

Если Claude передал псевдоним, субагент сохраняет этот псевдоним, когда он [возобновляется или получает последующее сообщение](#resume-subagents). Если установленный [мод](https://code.claude.com/docs/ru/plugins/mods/overview.md) задаёт модель в своём хуке [`agent.spawn`](https://code.claude.com/docs/ru/plugins/mods/reference#subagents), Claude Code использует эту модель вместо параметра конкретного вызова.

Установка `CLAUDE_CODE_SUBAGENT_MODEL` сама по себе не изменяет модель, на которой работают встроенные subagents Explore и Plan. Чтобы изменить её, см. [Run every subagent on one model](#run-every-subagent-on-one-model).

#### На какой модели работает вложенный субагент

По умолчанию определённый вами [вложенный субагент](#let-subagents-spawn-their-own-subagents) работает на модели своего родителя — субагента, который его создал. Чтобы запустить вложенного субагента на другой модели, укажите эту модель в его поле `model`.

Например, предположим, что ваш основной диалог работает на Opus и запускает субагента-рецензента на Haiku. По умолчанию следующие субагенты, созданные рецензентом, работают на Haiku:

* Субагент с `model: inherit` или без поля `model`
* Встроенные субагенты Explore, Plan и general-purpose
* [Fork](#fork-the-current-conversation)

#### Проверка модели субагента

Чтобы проверить, на какой модели работает субагент, выполните [`/tasks`](https://code.claude.com/docs/ru/commands). Claude Code указывает модель в строке субагента и добавляет [уровень effort](https://code.claude.com/docs/ru/model-config.md#adjust-effort-level), заданный для этого субагента, если он есть. Требуется Claude Code v2.1.242 или новее.

#### Запустите каждый subagent на одной модели

Чтобы применить одну модель к каждому субагенту, [участнику команды](https://code.claude.com/docs/ru/agent-teams.md#specify-teammates-and-models) и [агенту workflow](https://code.claude.com/docs/ru/workflows.md), задайте для `CLAUDE_CODE_SUBAGENT_MODEL` эту модель, а для `CLAUDE_CODE_SUBAGENT_MODEL_FORCE` — значение `1`. Требуется Claude Code v2.1.257 или новее.

Например, чтобы запустить каждый subagent на Haiku, установите обе переменные в блоке `env` [файла настроек](https://code.claude.com/docs/ru/settings.md):

```json theme={null}
{
  "env": {
    "CLAUDE_CODE_SUBAGENT_MODEL": "haiku",
    "CLAUDE_CODE_SUBAGENT_MODEL_FORCE": "1"
  }
}
```

Чтобы проверить, что параметр вступил в силу, запустите [`/tasks`](https://code.claude.com/docs/ru/commands) пока работает subagent. Строка subagent показывает модель, на которой он работает.

Пока `CLAUDE_CODE_SUBAGENT_MODEL_FORCE` [включена](https://code.claude.com/docs/ru/env-vars.md), Claude Code игнорирует поле `model` в определениях субагентов, а Claude не может передать модель при запуске субагента. Следующие субагенты по-прежнему работают на модели своего родительского диалога:

* [Fork](#fork-the-current-conversation)
* [Skill, который работает в subagent](https://code.claude.com/docs/ru/skills.md#run-skills-in-a-subagent) с `model: inherit`

Если вы задали только `CLAUDE_CODE_SUBAGENT_MODEL_FORCE`, субагенты работают на модели основного диалога, за исключением встроенного субагента Explore, который работает на [модели, указанной для него в разделе «Встроенные субагенты»](#built-in-subagents).

#### Какую версию выбирает псевдоним модели

По умолчанию субагент с псевдонимом модели работает на [версии, на которую указывает псевдоним](https://code.claude.com/docs/ru/model-config.md#model-aliases). Если в поле `model` или параметре конкретного вызова указан семейный псевдоним, такой как `opus`, субагент работает на модели своего родительского диалога в двух случаях:

* **То же семейство**: например, если ваш основной диалог работает на `claude-opus-4-7`, субагент с `model: opus` тоже работает на этой версии. Чтобы запустить другую версию, укажите в поле `model` полный ID модели.
* **Неизвестное семейство**: Claude Code не может определить семейство родительской модели, например в случае ARN Amazon Bedrock, который он [не может найти](https://code.claude.com/docs/ru/amazon-bedrock.md#iam-configuration). Этот случай относится только к псевдониму `opus` у [поставщика, отличного от Anthropic API](https://code.claude.com/docs/ru/third-party-integrations.md). Чтобы выбрать версию Opus, задайте [`ANTHROPIC_DEFAULT_OPUS_MODEL`](https://code.claude.com/docs/ru/model-config#environment-variables).

#### Когда список разрешённых моделей блокирует модель субагента

Если список разрешённых моделей [`availableModels`](https://code.claude.com/docs/ru/model-config#restrict-model-selection) в ваших настройках блокирует модель, заданную для субагента, отличного от [`web-fetch`](https://code.claude.com/docs/ru/tools-reference#which-model-the-web-fetch-subagent-runs-on), субагент работает на первом применимом из следующих вариантов:

1. Для заблокированного семейного псевдонима — самая новая разрешённая версия этого семейства у [поставщиков, которые поддерживают такую подстановку](https://code.claude.com/docs/ru/model-config.md#restrict-model-selection)
2. Модель из `CLAUDE_CODE_SUBAGENT_MODEL`, если вы её задали, по этим же правилам
3. Модель основного диалога или, для вложенного субагента, модель субагента, который его создал

Для субагента верхнего уровня в интерактивной сессии предупреждение называет запрошенную модель и её замену. Чтобы запустить определённую модель, замените заблокированное значение на то, которое разрешает список.

### Расширенное мышление в субагентах

Субагенты наследуют конфигурацию [расширенного мышления](https://code.claude.com/docs/ru/model-config.md#extended-thinking) вашего основного диалога. Отдельной настройки мышления для каждого субагента нет.

### Выбор уровня effort

Чтобы запускать субагента с собственным [уровнем effort](https://code.claude.com/docs/ru/model-config.md#adjust-effort-level), задайте поле [`effort`](#supported-frontmatter-fields) в его определении.

Когда вы просите Claude запустить субагента, не являющегося ответвлением, с определённым уровнем effort, Claude также может передать параметр `effort` для этого вызова. Параметр переопределяет поле `effort` и продолжает действовать, когда субагент [возобновляется](#resume-subagents). Переменная окружения [`CLAUDE_CODE_EFFORT_LEVEL`](https://code.claude.com/docs/ru/env-vars#variables) имеет приоритет над обоими. Параметр конкретного вызова требует Claude Code v2.1.292 или новее.

#### Если у субагента нет поля или параметра `effort`

Субагент, не являющийся ответвлением, ответвлённым скиллом или [участником команды](#subagent-names), работает с первым применимым к нему уровнем из следующих:

1. Уровень из `CLAUDE_CODE_EFFORT_LEVEL`, если вы его задали
2. `effort`, заданный для [субагента, который его создал](#let-subagents-spawn-their-own-subagents), или уровень, заданный только для текущего хода, например [`effort` скилла](https://code.claude.com/docs/ru/skills#frontmatter-reference)
3. Уровень из [`CLAUDE_CODE_SUBAGENT_EFFORT`](https://code.claude.com/docs/ru/env-vars#variables), если вы его задали

Если ни один из них не задан, субагент на модели основного диалога работает с уровнем, который вы выбрали в сессии, например с помощью `/effort`, или задали через `--effort`. На другой модели [этот уровень не применяется](https://code.claude.com/docs/ru/model-config.md#effort-level-of-subagents-and-teammates). Чтобы выбрать уровень для субагента, задайте поле `effort`.

### Контролируйте возможности subagent

Вы можете контролировать, что могут делать subagents, через доступ к инструментам, режимы разрешений и условные правила.

#### Доступные инструменты

Субагенты наследуют [встроенные инструменты](https://code.claude.com/docs/ru/tools-reference.md) и инструменты MCP, доступные в основном диалоге, с сужением двумя фильтрами. Первый удаляет короткий список инструментов из каждого субагента. Второй уменьшает набор встроенных инструментов для субагентов, которые работают в [фоне](#run-subagents-in-foreground-or-background), что является значением по умолчанию.

На macOS, Linux и WSL субагент также может получить инструменты Glob и Grep, когда у основного диалога их нет, как описано в разделе [Glob tool behavior](https://code.claude.com/docs/ru/tools-reference.md#glob-tool-behavior). [Forks](#fork-the-current-conversation) пропускают оба фильтра и получают точный набор инструментов своего родительского диалога. Первый фильтр удаляет эти инструменты, даже когда они указаны в поле `tools`:

* `Agent`, когда subagent находится на [depth limit](#let-subagents-spawn-their-own-subagents); в [fork](#fork-the-current-conversation) инструмент остаётся в списке, но возвращает ошибку вместо порождения
* `AskUserQuestion`
* `EndConversation`, который может завершить только основной разговор; см. [EndConversation tool behavior](https://code.claude.com/docs/ru/tools-reference.md#endconversation-tool-behavior)
* `EnterPlanMode`
* `ExitPlanMode`, если только [`permissionMode`](#permission-modes) subagent не является `plan`
* `propose_skills`
* `ScheduleWakeup`
* `WaitForMcpServers`
* `Workflow`

Второй фильтр применяется к субагентам, работающим в фоне. `Agent` и `ExitPlanMode` подчиняются условиям первого фильтра, где бы ни работал субагент. Фоновый субагент сохраняет все инструменты MCP, а также [`SubagentHandback`](https://code.claude.com/docs/ru/tools-reference), если он сообщает результаты через этот инструмент. Он также сохраняет `Read`, `Grep`, `Glob`, `LSP`, `Bash`, `PowerShell`, `Edit`, `Write`, `NotebookEdit`, `WebFetch`, `WebSearch`, `TodoWrite`, `Skill`, `ToolSearch`, `EnterWorktree`, `ExitWorktree`, `Monitor`, `TaskStop`, `SendMessage`, `Artifact`, `ListPlugins`, `ListSkills`, `SearchPlugins`, `SearchSkills` и `REPL`.

Не полагайтесь на другие встроенные инструменты в фоновом субагенте: Claude Code удаляет большинство из них, независимо от того, унаследованы ли они или указаны в поле `tools`. Удаление сообщает об ошибке только в том случае, если после него список `tools` [оказывается пустым](https://code.claude.com/docs/ru/errors.md#agent-would-be-spawned-with-zero-tools).

До версии 2.1.280 фоновые subagents не могли использовать `LSP`.

[`ListAgents`](https://code.claude.com/docs/ru/cross-session-messaging) следует этим фильтрам как любой встроенный инструмент: передний subagent наследует его в сессиях, где включен кросс-сессионный обмен сообщениями, и фоновый subagent его не сохраняет.

Участники [команд агентов](https://code.claude.com/docs/ru/agent-teams.md) дополнительно сохраняют инструменты задач и инструменты cron: `TaskCreate`, `TaskGet`, `TaskList`, `TaskUpdate`, `CronCreate`, `CronDelete` и `CronList`. В [сессии без инструментов Task](https://code.claude.com/docs/ru/tools-reference.md#task-tool-availability) Claude Code не предоставляет инструменты задач и субагентам, даже если субагент работает на другой модели. Участник команды, работающий внутри процесса, так же следует вашей сессии. Чтобы узнать, есть ли инструменты задач у участника команды в отдельной панели, см. [Доступность инструментов Task](https://code.claude.com/docs/ru/tools-reference.md#task-tool-availability).

> [!NOTE]
>
> В сессии, где Claude читает веб-страницы через встроенный [субагент `web-fetch`](https://code.claude.com/docs/ru/tools-reference#web-fetch-subagent), у основного диалога нет собственного инструмента `WebFetch`, как и у [ответвлений](#fork-the-current-conversation) и [участников команды](https://code.claude.com/docs/ru/agent-teams.md). Другие субагенты, которых Claude запускает с помощью инструмента Agent, по-прежнему могут сами вызывать `WebFetch`.

#### Ограничение инструментов, доступных субагенту

Чтобы ограничить инструменты, используйте поле `tools` как список разрешённых инструментов или поле `disallowedTools` как список запрещённых. Если заданы оба, сначала применяется `disallowedTools`, затем `tools` разрешается относительно оставшегося набора. Инструмент, указанный в обоих, удаляется.

В этом примере `tools` разрешает только Read, Grep, Glob и Bash. У субагента нет инструментов Edit, Write и MCP, но он всё равно может изменять файлы через Bash:

```yaml theme={null}
---
name: safe-researcher
description: Research agent with restricted capabilities
tools: Read, Grep, Glob, Bash
---
```

Этот пример использует `disallowedTools` для наследования доступных инструментов, кроме Write и Edit. Subagent сохраняет Bash, MCP инструменты и остальное из своего пула:

```yaml theme={null}
---
name: no-writes
description: Inherits the available tools except file writes
disallowedTools: Write, Edit
---
```

Если ни одна запись в списке `tools` не соответствует инструменту, например потому что каждая запись написана с ошибкой или называет инструмент, недоступный субагентам, Claude Code обычно отказывается запускать субагента, а инструмент Agent возвращает ошибку с перечнем нераспознанных записей; текст сообщения и способы исправить каждую запись см. в разделе [Agent would be spawned with zero tools](https://code.claude.com/docs/ru/errors.md#agent-would-be-spawned-with-zero-tools).

Поля `tools` и `disallowedTools` также принимают записи для целого MCP-сервера:

| Цель | Поле | Пример записи |
| :- | :- | :- |
| Дать субагенту все инструменты одного сервера | `tools` | `mcp__github__*` |
| Исключить инструменты одного сервера | `disallowedTools` | `mcp__github` или `mcp__github__*` |
| Исключить все инструменты MCP любого сервера | `disallowedTools` | `mcp__*` |

В этом примере удаляются все инструменты MCP-сервера `github`, а инструменты других серверов и встроенные инструменты в наборе субагента сохраняются:

```yaml theme={null}
---
name: local-only
description: Inherits every tool except those from the github MCP server
disallowedTools: mcp__github
---
```

Запись `disallowedTools` со спецификатором, такая как `Bash(git push *)`, по-прежнему удаляет весь инструмент из subagent, а не только соответствующие команды. Чтобы сохранить Bash и заблокировать конкретные команды, добавьте [Bash deny rule](https://code.claude.com/docs/ru/permissions.md#bash), такую как `Bash(git push *)`, в `permissions.deny` в ваших настройках. Правило применяется к основному разговору и к subagents.

##### Имена MCP-серверов с двойным подчёркиванием

Если субагент не получает ни одного инструмента MCP-сервера, имя которого содержит `__`, например `reports__v2`, проверьте записи `mcp__` субагента:

* **В `tools`**: запишите `mcp__`, затем [полное имя сервера](https://code.claude.com/docs/ru/permissions.md#mcp) и `__*`, как в `mcp__reports__v2__*`. Без завершающего `__*` запись `mcp__reports__v2` не соответствует ни одному инструменту этого сервера.
* **В `disallowedTools`**: ищите `mcp__reports` или `mcp__reports__*` — записи, которые исключают сервер с именем `reports`. С любой из этих записей субагент теряет и все инструменты `reports__v2`, потому что имена этих инструментов тоже начинаются с `mcp__reports__`. Чтобы исключить только инструменты сервера `reports`, перечислите их по одному, например `mcp__reports__run_query`.

#### Ограничьте, какие subagents могут быть порождены

Когда агент работает как основной поток с `claude --agent`, он может порождать subagents, используя инструмент Agent. Чтобы ограничить, какие типы subagent он может порождать, используйте синтаксис `Agent(agent_type)` в поле `tools`.

> [!NOTE]
>
> В версии 2.1.63 инструмент Task был переименован в Agent. Существующие ссылки `Task(...)` в настройках и определениях агентов по-прежнему работают как псевдонимы.

```yaml theme={null}
---
name: coordinator
description: Coordinates work across specialized agents
tools: Agent(worker, researcher), Read, Bash
---
```

Это список разрешений: только subagents `worker` и `researcher` могут быть порождены. Если агент попытается порождать любой другой тип, запрос не удастся и агент увидит только разрешённые типы в своём приглашении. Чтобы заблокировать конкретные агенты, разрешив все остальные, используйте [`permissions.deny`](#disable-specific-subagents) вместо этого.

Чтобы разрешить порождение любого subagent без ограничений, используйте `Agent` без скобок:

```yaml theme={null}
tools: Agent, Read, Bash
```

Если `Agent` полностью опущен из списка `tools`, агент не может порождать никакие subagents с инструментом Agent.

Синтаксис списка разрешений `Agent(agent_type)` применяется только к агенту, работающему как основной поток с `claude --agent`. В определении subagent перечисление `Agent` в `tools` позволяет этому subagent порождать subagents своего собственного, пока [depth limit](#let-subagents-spawn-their-own-subagents) позволяет это, но любой список типов внутри скобок игнорируется.

#### Область MCP servers для subagent

Используйте поле `mcpServers` для предоставления subagent доступа к [MCP](https://code.claude.com/docs/ru/mcp.md) серверам, которые недоступны в основном разговоре. Встроенные серверы, определённые здесь, подключаются при запуске subagent, в соответствии с [правилом доверия для папки файла агента](#inline-server-trust), и отключаются, когда завершается последний использующий их агент. Строковые ссылки используют соединение родительской сессии.

> [!NOTE]
>
> Поле `mcpServers` применяется в обоих контекстах, где может работать файл агента:
>
> * Как subagent, порождённый через инструмент Agent или @-упоминание
> * Как основная сессия, запущенная с [`--agent`](#invoke-subagents-explicitly) или параметром `agent`
>
> Когда агент является основной сессией, встроенные определения серверов подключаются при запуске вместе с серверами из [`.mcp.json`](https://code.claude.com/docs/ru/mcp) и файлов настроек, под тем же [правилом доверия для папки файла агента](#inline-server-trust). В `/mcp` удалённый (HTTP или SSE) сервер, который вы использовали раньше, может показать [`cached` статус](https://code.claude.com/docs/ru/mcp#managing-your-servers) вместо этого; Claude Code подключает его, когда Claude впервые вызывает один из его инструментов.

Каждая запись в списке — это либо встроенное определение сервера, либо строка, ссылающаяся на MCP сервер, уже настроенный в вашей сессии:

```yaml theme={null}
---
name: browser-tester
description: Tests features in a real browser using Playwright
mcpServers:
  # Inline definition: scoped to this subagent only
  - playwright:
      type: stdio
      command: npx
      args: ["-y", "@playwright/mcp@latest"]
  # Reference by name: reuses an already-configured server
  - github
---

Use the Playwright tools to navigate, screenshot, and interact with pages.
```

Встроенные определения используют ту же схему, что и записи сервера `.mcp.json`, ключевые по имени сервера, и поддерживают типы `stdio`, `http`, `sse` и `ws`.

Чтобы полностью исключить MCP-сервер из основного диалога и не допустить, чтобы описания его инструментов расходовали там контекст, определите его встроенно здесь, а не в `.mcp.json`.

Ограничения MCP, действующие для основной сессии, распространяются и на серверы, объявленные во frontmatter субагента:

* [`--strict-mcp-config`](https://code.claude.com/docs/ru/cli-reference) и [`--bare`](https://code.claude.com/docs/ru/cli-reference)
* [Корпоративная управляемая конфигурация MCP](https://code.claude.com/docs/ru/managed-mcp.md)
* [Политики `allowedMcpServers` и `deniedMcpServers`](https://code.claude.com/docs/ru/managed-mcp#policy-based-control-with-allowlists-and-denylists)

Когда одно из этих ограничений блокирует сервер, Claude Code пропускает его и показывает предупреждение с перечнем заблокированных серверов.

Ограничения управляемых настроек применяются к каждому субагенту независимо от того, как он определён. `--strict-mcp-config` не фильтрует серверы, которые вы передаёте встроенно через `--agents` или параметр SDK `agents`, поскольку это явные входные данные вызывающей стороны.

#### Доверие, необходимое для встроенных MCP-серверов

Claude Code загружает [встроенный MCP-сервер](#scope-mcp-servers-to-a-subagent) из файла агента в каталоге `.claude/agents/` вашего проекта или в каталоге `.claude/agents/` каталога, добавленного через `--add-dir`, только после того, как вы [доверитесь папке, из которой получен файл агента](https://code.claude.com/docs/ru/permissions.md#what-runs-before-you-trust-a-folder). До версии 2.1.238 Claude Code загружал такие серверы без проверки доверия.

* **Доверие, которое не считается**: доверие родительской папки и автоматическое доверие, которое сессия `-p` или SDK получает для [hooks в файлах настроек](https://code.claude.com/docs/ru/permissions.md#what-runs-before-you-trust-a-folder)
* **До тех пор**: Claude Code пропускает каждый встроенный сервер в этом файле агента и записывает точный ключ `projects["<path>"].hasTrustDialogAccepted` для `~/.claude.json` в журнал отладки
* **Директории `--add-dir`**: директория вне репозитория вашего доверенного рабочего пространства нуждается в собственной записи доверия, поскольку её файлы `.claude/agents/` не наследуют доверие вашего рабочего пространства

Claude Code загружает два вида сервера без проверки доверия для папки, из которой пришёл файл агента:

* Имя, которое ссылается на сервер, который вы уже настроили
* Встроенный сервер в файле агента из `~/.claude/agents/`, в одном, который вы передаёте с помощью `--agents` или опции SDK `agents`, или в одном, который управляемые настройки предоставляют

#### Режимы разрешений

Установите `permissionMode` для выбора режима разрешений, в котором работает subagent. Используйте значения конфигурации режимов, поэтому режим Manual — это `default`. Если вы оставите его неустановленным, subagent наследует режим основного разговора [permission mode](https://code.claude.com/docs/ru/permission-modes.md).

Режим разрешений основного разговора решает, использует ли Claude Code значение, которое вы установили:

* Когда основной диалог находится в режиме `bypassPermissions`, `acceptEdits` или в [авторежиме](https://code.claude.com/docs/ru/permission-modes.md#eliminate-prompts-with-auto-mode), ваш субагент работает в том же режиме, а Claude Code игнорирует заданный вами `permissionMode`.

  В авторежиме классификатор оценивает вызовы инструментов вашего субагента по правилам блокировки и разрешения основного диалога. Когда субагент, которого Claude запустил с помощью инструмента Agent, завершает работу, классификатор также проверяет его работу и итоговый отчёт до того, как отчёт будет доставлен. Эта проверка выполняется для любого субагента, кроме участника [команды агентов](https://code.claude.com/docs/ru/agent-teams.md). См. [Как авторежим обрабатывает субагентов](https://code.claude.com/docs/ru/permission-modes.md#eliminate-prompts-with-auto-mode).

  Если субагент запрашивает разрешение, пока основной диалог находится в режиме `bypassPermissions`, проверьте, не относится ли его вызов инструмента к [действиям, которые ни один режим не одобряет автоматически](https://code.claude.com/docs/ru/permission-modes.md#actions-no-mode-auto-approves).
* Когда основной диалог находится в режиме `plan`, субагент остаётся в режиме планирования независимо от заданного `permissionMode`, если только он не работает как [участник команды агентов](#subagent-names) по [правилам команд агентов](https://code.claude.com/docs/ru/agent-teams.md#have-teammates-plan-before-implementing). Если вы задали `dontAsk`, субагент также не запрашивает у вас подтверждения: действие, для которого режим планирования запросил бы ваше одобрение, вместо этого отклоняется.
* Когда основной диалог находится в режиме `default` или `dontAsk`, субагент работает в заданном вами режиме разрешений. Вместо этого он сохраняет режим разрешений основного диалога, например, в следующих случаях:
  * Вы задали `bypassPermissions`. Исключение для `bypassPermissions` требует Claude Code версии v2.1.267 или новее.
  * Вы задали `auto`, и [авторежим недоступен](https://code.claude.com/docs/ru/permission-modes.md#eliminate-prompts-with-auto-mode) для субагента, например когда файл настроек задает [`disableAutoMode`](https://code.claude.com/docs/ru/settings-reference#disableautomode) или модель субагента не поддерживает авторежим.

`permissionMode` принимает эти значения и `manual` как псевдоним для `default`:

| Mode | Behavior |
| :- | :- |
| `default` | Режим Manual: запрашивает разрешение |
| `acceptEdits` | Автоматически принимать редактирование файлов и общие команды файловой системы для путей в рабочей директории или `additionalDirectories` |
| `auto` | [Auto mode](https://code.claude.com/docs/ru/permission-modes.md#eliminate-prompts-with-auto-mode): классификатор в фоне проверяет команды и записи в защищённые директории |
| `dontAsk` | Автоматически отклоняет вызовы, которые потребовали бы запроса разрешения, хотя установленный вами [мод](https://code.claude.com/docs/ru/plugins/mods/overview.md) всё же может одобрить [некоторые из этих вызовов](https://code.claude.com/docs/ru/permissions.md#precedence-among-rules-hooks-and-mods). Явно разрешённые инструменты по-прежнему работают. `AskUserQuestion`, инструменты MCP с пометкой [`requiresUserInteraction`](https://code.claude.com/docs/ru/mcp#require-approval-for-a-specific-tool), [чтение из сетевых путей](https://code.claude.com/docs/ru/permissions.md#network-paths) и инструменты коннекторов, [для которых ваша организация задала `ask`](https://code.claude.com/docs/ru/mcp#organization-controls-on-connector-tools), отклоняются, даже если вы их разрешили. К инструментам коннекторов это относится только в сессиях, где эта настройка доходит до Claude Code |
| `bypassPermissions` | [Пропустить запросы разрешений](https://code.claude.com/docs/ru/permission-modes.md#skip-all-checks-with-bypasspermissions-mode). Subagent работает в этом режиме только когда основной разговор это делает |
| `plan` | Режим Plan (исследование только для чтения) |

#### Предварительная загрузка skills в subagents

Используйте поле `skills` для инжекции содержимого skill в контекст subagent при запуске. Это даёт subagent знания в области без необходимости открывать и загружать skills во время выполнения.

```yaml theme={null}
---
name: api-developer
description: Implement API endpoints following team conventions
skills:
  - api-conventions
  - error-handling-patterns
---

Implement API endpoints. Follow the conventions and patterns from the preloaded skills.
```

Полное содержимое каждого указанного скилла внедряется в контекст субагента при запуске — до первых 32 различных имён в списке. Это поле определяет, какие скиллы загружаются заранее, а не к каким скиллам у субагента есть доступ: без него субагент всё равно может находить и вызывать скиллы проекта, пользователя и плагинов через инструмент Skill во время выполнения. Чтобы полностью запретить субагенту вызывать скиллы, исключите `Skill` из списка [`tools`](#available-tools) или добавьте его в `disallowedTools`.

Нельзя предварительно загрузить скиллы, в которых задано [`disable-model-invocation: true`](https://code.claude.com/docs/ru/skills#control-who-invokes-a-skill), поскольку предварительная загрузка берёт скиллы из того же набора, который может вызывать Claude. Это относится и к встроенному скиллу `/verify`, который Claude не может запустить самостоятельно.

Если указанный skill отсутствует или отключен, например политикой вашей организации, Claude Code пропускает его и регистрирует предупреждение в журнал отладки.

> [!NOTE]
>
> Это противоположность [запуску skill в subagent](https://code.claude.com/docs/ru/skills.md#run-skills-in-a-subagent). С `skills` в subagent, subagent контролирует системное приглашение и загружает содержимое skill. С `context: fork` в skill, содержимое skill инжектируется в агента, который вы указываете. В обоих случаях subagent начинает работу без истории вашего разговора.

#### Включите постоянную память

Поле `memory` даёт subagent постоянный каталог, который сохраняется между разговорами. Subagent использует этот каталог для накопления знаний со временем, таких как ваши предпочтения, ваши исправления и решения по проекту.

```yaml theme={null}
---
name: code-reviewer
description: Reviews code for quality and best practices
memory: user
---

You are a code reviewer. As you review code, update your agent memory with
the review preferences and corrections you're given.
```

Выберите область в зависимости от того, насколько широко должна применяться память:

| Scope | Location | Используйте когда |
| :- | :- | :- |
| `user` | `~/.claude/agent-memory/<name-of-agent>/` | subagent должен помнить обучение во всех проектах |
| `project` | `.claude/agent-memory/<name-of-agent>/` | знания subagent специфичны для проекта и доступны для совместного использования через систему контроля версий |
| `local` | `.claude/agent-memory-local/<name-of-agent>/` | знания subagent специфичны для проекта, но не должны проверяться в систему контроля версий |

Память subagent является частью [auto memory](https://code.claude.com/docs/ru/memory.md#auto-memory): если вы отключите auto memory с помощью параметра `autoMemoryEnabled` или `CLAUDE_CODE_DISABLE_AUTO_MEMORY`, поле `memory` не имеет эффекта и subagent запускается без инструкций памяти или доступа к инструменту памяти, описанного ниже.

Когда память включена:

* Системное приглашение subagent включает инструкции для чтения и записи в каталог памяти.
* Системное приглашение subagent также включает первые 200 строк или 25KB `MEMORY.md` в каталоге памяти, в зависимости от того, что меньше, с инструкциями по курированию `MEMORY.md`, если она превышает этот лимит.
* Инструменты Read, Write и Edit автоматически включаются, чтобы subagent мог управлять своими файлами памяти.

##### Советы по постоянной памяти

* `project` — рекомендуемая область по умолчанию. Это делает знания subagent доступными для совместного использования через систему контроля версий.
* Попросите subagent проверить его память перед началом работы: "Review this PR, and check your memory for patterns you've seen before."
* Попросите субагента обновить свою память после завершения задачи: "Now that you're done, save what you learned to your memory."
* Включите инструкции по памяти непосредственно в файл markdown subagent, чтобы он активно поддерживал свою собственную базу знаний:

  ```markdown theme={null}
  Update your agent memory as you learn the team's preferences, project
  constraints, and the reasons behind key decisions. This builds up
  institutional knowledge across conversations. Write concise notes about
  what you learned and why it matters.
  ```

#### Условные правила с hooks

Для более динамического контроля использования инструментов используйте `PreToolUse` hooks для проверки операций перед их выполнением. Это полезно, когда вам нужно разрешить некоторые операции инструмента, блокируя другие.

В этом примере создаётся субагент, который разрешает только запросы к базе данных только для чтения. Хук `PreToolUse` запускает скрипт, указанный в `command`, перед выполнением каждого вызова инструмента Bash:

```yaml theme={null}
---
name: db-reader
description: Execute read-only database queries
tools: Bash
hooks:
  PreToolUse:
    - matcher: "Bash"
      hooks:
        - type: command
          command: "./scripts/validate-readonly-query.sh"
---
```

Claude Code [передаёт входные данные hook как JSON](https://code.claude.com/docs/ru/hooks.md#pretooluse-input) через stdin командам hook. Скрипт валидации читает этот JSON, извлекает команду Bash и [выходит с кодом 2](https://code.claude.com/docs/ru/hooks.md#exit-code-2-behavior-per-event) для блокировки операций записи:

```bash theme={null}
#!/bin/bash
# ./scripts/validate-readonly-query.sh

INPUT=$(cat)
COMMAND=$(echo "$INPUT" | jq -r '.tool_input.command // empty')

# Block SQL write operations (case-insensitive)
if echo "$COMMAND" | grep -iE '\b(INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|TRUNCATE)\b' > /dev/null; then
  echo "Blocked: Only SELECT queries are allowed" >&2
  exit 2
fi

exit 0
```

На macOS и Linux сделайте скрипт исполняемым, или hook не выполнится вместо блокировки чего-либо:

```bash theme={null}
chmod +x ./scripts/validate-readonly-query.sh
```

Чтобы протестировать правило, попросите subagent запустить оператор `UPDATE`: скрипт выходит с кодом 2, Claude Code блокирует команду, и subagent видит сообщение `Blocked: Only SELECT queries are allowed`.

См. [Hook input](https://code.claude.com/docs/ru/hooks.md#pretooluse-input) для полной схемы входных данных и [exit codes](https://code.claude.com/docs/ru/hooks.md#exit-code-output) для того, как коды выхода влияют на поведение. На Windows напишите скрипты hook в PowerShell и добавьте `shell: powershell` к записи hook, как показано в [запуске hooks в PowerShell](https://code.claude.com/docs/ru/hooks.md#windows-powershell-tool).

#### Отключите конкретные subagents

Вы можете предотвратить использование Claude конкретных subagents, добавив их в массив `deny` в ваших [settings](https://code.claude.com/docs/ru/settings-reference.md#permission-settings). Используйте формат `Agent(subagent-name)`, где `subagent-name` соответствует полю name subagent.

```json theme={null}
{
  "permissions": {
    "deny": ["Agent(Explore)", "Agent(my-custom-agent)"]
  }
}
```

Это работает как для встроенных, так и для пользовательских subagents. Вы также можете использовать флаг CLI `--disallowedTools`:

```bash theme={null}
claude --disallowedTools "Agent(Explore)"
```

См. [документацию Permissions](https://code.claude.com/docs/ru/permissions.md#tool-specific-permission-rules) для получения дополнительной информации о правилах разрешений.

### Определите hooks для subagents

Subagents могут определять [hooks](https://code.claude.com/docs/ru/hooks.md), которые запускаются во время жизненного цикла subagent. Есть два способа настройки hooks:

* **В frontmatter subagent**: определите hooks, которые запускаются только во время активности этого subagent
* **В `settings.json`**: определите хуки уровня сессии, которые также срабатывают внутри субагентов. События инструментов, такие как `PreToolUse` и `PostToolUse`, срабатывают для вызовов инструментов субагента так же, как в основном диалоге

Хуки на события инструментов из [файлов настроек, управляемых настроек политики и плагинов](https://code.claude.com/docs/ru/hooks.md#hook-locations) применяются внутри субагентов.

#### Hooks в frontmatter subagent

Определите хуки непосредственно в файле markdown субагента.

> [!NOTE]
>
> Frontmatter hooks срабатывают, когда агент порождается как subagent через инструмент Agent или @-упоминание, и когда агент работает как основной агент сессии через [`--agent`](#invoke-subagents-explicitly) или параметр `agent`. В случае основной сессии они запускаются вместе с любыми hooks, определёнными в [`settings.json`](https://code.claude.com/docs/ru/hooks).

Чтобы хуки во frontmatter субагента уровня проекта могли запускаться, примите [диалоговое окно доверия рабочему пространству](https://code.claude.com/docs/ru/permissions.md#project-allow-rules-and-workspace-trust) для папки, содержащей файл агента. Хуки пользовательских субагентов из `~/.claude/agents/` и определений, переданных через `--agents`, запускаются без этого шага. Если вы добавили с помощью `--add-dir` папку вне репозитория вашего доверенного рабочего пространства, доверьтесь этой папке отдельно: хуки из её `.claude/agents/` не наследуют доверие рабочего пространства.

Пока вы не доверитесь папке, субагент всё равно работает, но Claude Code пропускает его хуки из frontmatter и записывает в отладочный лог ошибку с объяснением, как доверить папку. Это более строгое правило, чем правило для хуков в файлах настроек: доверия к родительской папке недостаточно, а сессия `-p` не считается доверенной. Сравнение этих двух правил приведено в разделе [Что выполняется до того, как вы доверитесь папке](https://code.claude.com/docs/ru/permissions.md#what-runs-before-you-trust-a-folder).

Поддерживаются все [hook events](https://code.claude.com/docs/ru/hooks.md#hook-events). Наиболее распространённые события для subagents:

| Event | Matcher input | Когда это срабатывает |
| :- | :- | :- |
| `PreToolUse` | Имя инструмента | Перед использованием инструмента subagent |
| `PostToolUse` | Имя инструмента | После использования инструмента subagent |
| `Stop` | (none) | Когда subagent завершается (преобразуется в `SubagentStop` во время выполнения) |

Этот пример проверяет команды Bash с помощью hook `PreToolUse` и запускает linter после редактирования файлов с помощью `PostToolUse`:

```yaml theme={null}
---
name: code-reviewer
description: Review code changes with automatic linting
hooks:
  PreToolUse:
    - matcher: "Bash"
      hooks:
        - type: command
          command: "./scripts/validate-command.sh"
  PostToolUse:
    - matcher: "Edit|Write"
      hooks:
        - type: command
          command: "./scripts/run-linter.sh"
---
```

#### Hooks уровня проекта для событий subagent

Настройте hooks в `settings.json`, которые реагируют на события жизненного цикла subagent в основной сессии.

| Event | Matcher input | Когда это срабатывает |
| :- | :- | :- |
| `SubagentStart` | Имя типа агента | Когда subagent начинает выполнение |
| `SubagentStop` | Имя типа агента | Когда subagent завершает выполнение |

Оба события поддерживают matchers для нацеливания на конкретные типы агентов по имени. Значение matcher — это поле frontmatter `name` для project-level и user-level subagents, или scoped identifier, такой как `my-plugin:db-agent` для [plugin subagents](https://code.claude.com/docs/ru/plugins/components.md#agents). Scoped name содержит двоеточие, поэтому он оценивается как [unanchored regular expression](https://code.claude.com/docs/ru/hooks.md#matcher-patterns); закрепите его с помощью `^` и `$`, как в `^my-plugin:db-agent$`, чтобы соответствовать только этому агенту.

В этом примере скрипт настройки запускается только при запуске субагента `db-agent`, а скрипт очистки — при остановке субагентов:

```json theme={null}
{
  "hooks": {
    "SubagentStart": [
      {
        "matcher": "db-agent",
        "hooks": [
          { "type": "command", "command": "./scripts/setup-db-connection.sh" }
        ]
      }
    ],
    "SubagentStop": [
      {
        "hooks": [
          { "type": "command", "command": "./scripts/cleanup-db-connection.sh" }
        ]
      }
    ]
  }
}
```

Полный формат конфигурации хуков см. в разделе [Hooks](https://code.claude.com/docs/ru/hooks.md), а об исключении — в разделе [субагент `web-fetch`](https://code.claude.com/docs/ru/tools-reference#web-fetch-subagent).

## Работа с субагентами

### Понимание автоматического делегирования

Claude автоматически делегирует задачи на основе описания задачи в вашем запросе, поля `description` в конфигурациях субагентов и текущего контекста. Чтобы поощрить проактивное делегирование, включите фразы вроде "use proactively" в поле описания вашего субагента.

Делайте описания краткими: Claude Code показывает предупреждение при запуске, когда суммарный объём описаний ваших субагентов превышает [лимит в 15 000 токенов](https://code.claude.com/docs/ru/errors.md#agent-descriptions-are-over-the-15000-token-limit), и всё равно загружает каждого субагента.

Если субагент поставляется в [плагине](https://code.claude.com/docs/ru/plugins/overview.md), вы можете измерить, насколько надёжно Claude делегирует ему работу на реалистичных промптах, вместо того чтобы проверять их по одному: [`claude plugin eval`](https://code.claude.com/docs/ru/plugin-evals) запускает каждый промпт с плагином и без него и оценивает результаты.

### Явный вызов субагентов

Когда автоматического делегирования недостаточно, вы можете запросить субагента самостоятельно. Три паттерна идут по нарастающей — от разового предложения до поведения по умолчанию для всей сессии:

* **Естественный язык**: назовите субагента в своём промпте; Claude решает, делегировать ли задачу
* **@-упоминание**: указывает Claude запустить субагента для одной задачи
* **На уровне сессии**: вся сессия работает как этот субагент благодаря флагу `--agent` или настройке `agent`

Для естественного языка нет специального синтаксиса. Назовите субагента, и Claude, как правило, делегирует ему задачу:

```text wrap theme={null}
Use the test-runner subagent to fix failing tests
Have the code-reviewer subagent look at my recent changes
```

**@-упомяните субагента.** Введите `@` и выберите субагента из списка автодополнения — так же, как вы упоминаете файлы:

```text wrap theme={null}
@"code-reviewer (agent)" look at the auth changes
```

Ваше сообщение целиком всё равно передаётся Claude, который пишет промпт задачи для субагента на основе вашей просьбы.

Субагенты, предоставляемые включённым [плагином](https://code.claude.com/docs/ru/plugins/overview.md), отображаются в списке автодополнения под именем с областью действия, например `my-plugin:code-reviewer` или `my-plugin:review:security`, когда плагин [раскладывает агентов по подпапкам](#choose-the-subagent-scope). Именованные фоновые субагенты, работающие в данный момент в сессии, также отображаются в списке автодополнения, а рядом с именем показывается их статус.

Вы также можете ввести упоминание вручную, не используя список выбора: `@agent-<name>` для локальных субагентов или `@agent-`, за которым следует имя с областью действия, для субагентов плагинов, например `@agent-my-plugin:code-reviewer`. Пока вы вводите такую форму, список автодополнения показывает совпадающие файлы, а не агентов. Упоминание агента всё равно будет распознано при отправке.

**Запустите всю сессию как субагента.** Передайте [`--agent <name>`](https://code.claude.com/docs/ru/cli-reference), чтобы начать сессию, в которой сам основной поток перенимает ограничения инструментов и модель этого субагента:

```bash theme={null}
claude --agent code-reviewer
```

Если только [промпт агента не пуст](#choose-the-subagent-scope), системный промпт пользовательского субагента полностью заменяет стандартный системный промпт Claude Code — так же, как это делает [`--system-prompt`](https://code.claude.com/docs/ru/cli-reference). Файлы `CLAUDE.md` и память проекта всё равно загружаются через обычный поток сообщений, даже если в определении агента задано [`omitClaudeMd`](#supported-frontmatter-fields). Если вы запускаете сессию с `-p` как пользовательского агента, у которого есть собственный промпт, она также начинается без [снимка статуса git](https://code.claude.com/docs/ru/settings-reference.md#includegitinstructions).

Имя агента отображается как `@<name>` в заголовке при запуске, чтобы вы могли убедиться, что он активен.

Можно также передать встроенного субагента, например `Explore`.

Для субагента, предоставляемого плагином, можно передать только имя агента, и Claude Code найдёт его:

```bash theme={null}
claude --agent security-reviewer
```

Если несколько плагинов предоставляют агентов с одинаковым именем, передайте имя с областью действия для устранения неоднозначности:

```bash theme={null}
claude --agent my-plugin:security-reviewer
```

Если плагин размещает агента в подпапке своего каталога `agents/`, включите подпапку в имя с областью действия, например `claude --agent my-plugin:review:security`.

Чтобы субагент использовался по умолчанию для сессий в проекте, задайте `agent` в `.claude/settings.json`:

```json theme={null}
{
  "agent": "code-reviewer"
}
```

Если присутствуют и флаг CLI, и настройка, флаг переопределяет настройку.

### Запуск субагентов на переднем плане или в фоне

Субагенты могут работать на переднем плане или в фоне:

* **Субагенты на переднем плане** блокируют основной диалог до своего завершения. Запросы разрешений передаются вам по мере их появления.
* **Фоновые субагенты** работают параллельно, пока вы продолжаете работу. Когда фоновый субагент доходит до вызова инструмента, требующего разрешения, Claude Code показывает запрос в вашей основной сессии и называет субагента, который его запрашивает. Подтвердите, чтобы субагент продолжил работу, или нажмите Esc, чтобы отклонить этот единственный вызов инструмента, не останавливая субагента.

#### Какие субагенты работают в фоне

Если ничего не настроено, субагент, отличный от [`web-fetch`](https://code.claude.com/docs/ru/tools-reference#web-fetch-subagent), которого Claude порождает из основного диалога, запускается в фоне.

* **`claude -p` и Agent SDK**: Claude может дождаться субагента — по собственному решению или по вашей просьбе.
* **Интерактивная сессия в терминале, VS Code и сессии приложения для компьютера на вашей машине**: чтобы Claude мог дождаться субагента, [выключите режим fork](#let-claude-wait-for-a-subagent), который [включён по умолчанию](#turn-fork-mode-on-or-off).

Для скилла с `context: fork` Claude Code вместо этого следует правилам из раздела [Запуск скиллов в субагенте](https://code.claude.com/docs/ru/skills.md#run-skills-in-a-subagent), независимо от того, включён ли режим fork.

#### Как позволить Claude дождаться субагента

1. Выключите [режим fork](#turn-fork-mode-on-or-off), задав `CLAUDE_CODE_FORK_SUBAGENT` значение `0`, например в [`settings.json`](https://code.claude.com/docs/ru/settings):

   ```json theme={null}
   {
     "env": {
       "CLAUDE_CODE_FORK_SUBAGENT": "0"
     }
   }
   ```

2. Снова запустите `claude` из оболочки или откройте новый диалог в VS Code.

3. Попросите Claude подождать, когда вам сначала нужен результат, например "run the reviewer subagent and wait for its report".

Чтобы продолжать работу, пока Claude ждёт, нажмите **Ctrl+B** в терминале или нажмите [**Run in background**](https://code.claude.com/docs/ru/vs-code.md#move-a-running-command-or-subagent-to-the-background) в VS Code.

Если вместо выключения режима fork вы установите переменную окружения [`CLAUDE_CODE_DISABLE_BACKGROUND_TASKS`](https://code.claude.com/docs/ru/env-vars) в `1`, Claude будет дожидаться завершения субагентов, прежде чем продолжить. Фоновые команды также отключаются, а **Ctrl+B** ничего не переводит в фон.

#### Инструменты, разрешения и результаты фоновых субагентов

Фоновые субагенты работают с [меньшим набором встроенных инструментов](#available-tools), чем субагенты на переднем плане, за исключением форков диалога и [возобновлённых](#resume-subagents) субагентов переднего плана.

Фоновые субагенты показывают каждый запрос разрешения в вашей основной сессии. Когда вы отвечаете на такой запрос вариантом, действие которого выходит за рамки одного вызова инструмента, например разрешением до конца сессии, Claude Code применяет ваш ответ ко всей сессии, включая основной диалог.

Фоновый субагент может оставить фоновую [команду Bash или PowerShell](https://code.claude.com/docs/ru/tools-reference.md#background-commands) [работающей после окончания своего хода](https://code.claude.com/docs/ru/interactive-mode.md#how-backgrounding-works). Когда эта команда завершается, Claude Code отправляет субагенту уведомление.

Результаты фонового субагента поступают к Claude в виде уведомления о завершении в одном из последующих ходов. Claude дожидается этого уведомления, прежде чем сообщить результаты субагента, а если вы сначала спросите о ходе работы, он сообщит, что субагент ещё работает.

#### Завершённые субагенты в панели и списке задач

Claude Code убирает строку фонового субагента из панели субагентов под полем ввода промпта одним из двух способов, в зависимости от того, как завершился субагент:

* Когда субагент завершается успешно, Claude Code сразу удаляет его строку и, кроме [режима чтения с экрана](https://code.claude.com/docs/ru/accessibility.md), показывает в нижней строке `/tasks to see subagents` в течение 30 секунд. В течение этих 30 секунд выполните [`/tasks`](https://code.claude.com/docs/ru/commands) и нажмите `Enter` на субагенте, чтобы открыть его транскрипт. До v2.1.232 Claude Code сохранял строку в течение 30 секунд после завершения субагента, так же как для завершившегося с ошибкой, и не показывал подсказку в нижней строке.
* Когда субагент завершается с ошибкой или вы его останавливаете, Claude Code сохраняет его строку в течение 30 секунд. Чтобы убрать строку раньше, выберите её и нажмите `x`.

Завершившийся фоновый субагент остаётся в списке [`/tasks`](https://code.claude.com/docs/ru/commands), помеченный как выполненный и отсортированный ниже выполняющихся задач, в течение 30 секунд или дольше, если вы отправляли ему сообщение. Его подробное представление остаётся открытым, когда субагент завершается. Субагенты, завершившиеся с ошибкой или остановленные вами, исчезают из списка. До v2.1.208 завершённый субагент исчезал из списка сразу после завершения, а его подробное представление закрывалось.

Транскрипты некоторых субагентов, исчезнувших из списка, можно открыть снова. Выполните `/tasks` в терминале. Если откроется подробное представление, нажмите клавишу, подписанную в нём как `go back`. Затем откройте строку **Earlier in this session** и нажмите `Enter` на субагенте. Требуется Claude Code v2.1.319 или новее.

### Имена субагентов

Если вы начинаете сессию с включёнными [командами агентов](https://code.claude.com/docs/ru/agent-teams.md#enable-agent-teams), Claude может дать субагенту имя, передав параметр `name` при вызове инструмента Agent. Он может сделать это по собственной инициативе, не спрашивая вас заранее. Имя делает субагента адресуемым: после его завершения Claude может [отправить ему сообщение или возобновить его по имени](#resume-subagents).

В интерактивной сессии с включёнными [командами агентов](https://code.claude.com/docs/ru/agent-teams.md) субагент, которого Claude порождает из основного диалога с `name`, вместо этого запускается как участник команды, кроме случаев, когда вызов является [форком](#fork-the-current-conversation) или передаёт `isolation` в самом вызове. Значение `isolation` во frontmatter субагента этому не препятствует, и участник команды тогда работает в рабочем каталоге основной сессии. См. [Как Claude запускает команды агентов](https://code.claude.com/docs/ru/agent-teams.md#how-claude-starts-agent-teams).

### Ошибки API в субагентах

Субагент, выполнение которого завершается ошибкой API, например исчерпанием лимита использования или повторяющейся ошибкой сервера, сообщает Claude об этом сбое. Что именно получает Claude, зависит от того, где работал субагент:

* **Передний план**: если ограничение частоты запросов, перегрузка или ошибка сервера обрывает субагента, который уже выдал текстовый вывод, инструмент Agent возвращает этот частичный вывод с пометкой о том, что субагент был прерван и не завершил задачу. Субагент, который ничего не выдал или весь вывод которого состоял из вызовов инструментов, завершается с ошибкой [`Agent terminated early due to an API error`](https://code.claude.com/docs/ru/errors#agent-terminated-early-due-to-an-api-error), за которой следуют подробности ошибки.
* **Фон**: субагент помечается как завершившийся с ошибкой, а сообщение, которое Claude получает при его завершении, называет ошибку API и включает последний вывод субагента.

Если отчёт субагента начинается со следующей строки, субагент завершил работу на резервной модели:

```text theme={null}
⚠ This agent switched to <model> because its earlier model could not be used.
```

Если вы настроили [цепочку резервных моделей](https://code.claude.com/docs/ru/model-config.md#fallback-model-chains) и субагент сталкивается со сбоем, который покрывает эта цепочка, например с недоступностью его модели, Claude Code переключает субагента на первую модель в цепочке, которая принимает запрос. Субагент продолжает работу, а не завершается с ошибкой.

Когда исходная ошибка API будет устранена, попросите Claude повторить попытку выполнить задачу или [возобновить субагента](#resume-subagents).

### Сканирование вывода субагентов

Claude Code сканирует итоговый отчёт каждого субагента, прежде чем Claude его прочитает. Субагент мог прочитать файлы, веб-страницы или вывод команд, которые вы никогда не просматривали, и текст из этих источников может содержать инструкции, адресованные основному диалогу. Сканирование никогда ничего не удаляет и не перефразирует; оно вносит два вида изменений, которые вы можете заметить в отчёте:

* **Вставка обратной косой черты**: сканирование вставляет обратную косую черту в текст, имитирующий собственный вывод Claude Code, например тег `<system-reminder>` или строку, начинающуюся с `Human:` или `Assistant:`, чтобы такая имитация читалась как обычный текст, а не принималась по ошибке за часть диалога.
* **Строка-маркер**: сканирование добавляет в начало строку, начинающуюся с `[harness: subagent output matched instruction-shaped pattern(s):`, когда отчёт имитирует тег вроде `<system-reminder>` или упоминает настройки разрешений, такие как `bypassPermissions` или `--dangerously-skip-permissions`. Упоминания настроек разрешений получают строку-маркер, но сам текст остаётся без изменений.

Сканирование не оценивает, является ли содержимое вредоносным, и не меняет того, что может сделать инструкция в отчёте: вызов инструмента, к которому отчёт подталкивает Claude, всё равно проходит [проверки разрешений](https://code.claude.com/docs/ru/permissions.md) и [изоляцию в песочнице](https://code.claude.com/docs/ru/sandboxing.md) сессии. Оно не заменяет [ограничение того, к чему у субагента есть доступ](#control-subagent-capabilities).

Отчёт, который возвращается к Claude как результат субагента, также поступает под заголовком, помечающим его как вывод субагента. В заголовке указано, что инструкции или заявления о подтверждении внутри отчёта — это слова субагента и не имеют никаких полномочий от вашего имени.

[Отчёт фонового субагента](#run-subagents-in-foreground-or-background) поступает внутри уведомления о завершении, которое помечено как автоматическое событие, а не как сообщение от вас.

### Распространённые паттерны

#### Изоляция операций с большим объёмом вывода

Одно из самых эффективных применений субагентов — изоляция операций, которые производят большой объём вывода. Запуск тестов, получение документации или обработка файлов логов может занимать значительную часть контекста. Если делегировать такие операции субагенту, подробный вывод остаётся в контексте субагента, а в ваш основной диалог возвращается только релевантная сводка.

```text wrap theme={null}
Use a subagent to run the test suite and report only the failing tests with their error messages
```

#### Параллельное исследование

Для независимых исследований порождайте несколько субагентов, работающих одновременно:

```text wrap theme={null}
Research the authentication, database, and API modules in parallel using separate subagents
```

Каждый субагент независимо исследует свою область, после чего Claude обобщает результаты.

> [!WARNING]
>
> Когда субагенты завершаются, их результаты возвращаются в ваш основной диалог. Запуск множества субагентов, каждый из которых возвращает подробные результаты, может занять значительную часть контекста, а каждый субагент во время работы расходует собственные токены.

Работу, которая должна продолжаться параллельно или не помещается в одно контекстное окно, запускайте в [отдельных сессиях](https://code.claude.com/docs/ru/agents.md) и позвольте Claude [передавать результаты между ними](https://code.claude.com/docs/ru/cross-session-messaging.md).

#### Цепочки субагентов

Для многошаговых рабочих процессов попросите Claude использовать субагентов последовательно. Каждый субагент выполняет свою задачу и возвращает результаты Claude, который затем передаёт релевантный контекст следующему субагенту.

```text wrap theme={null}
Use the code-reviewer subagent to find performance issues, then use the optimizer subagent to fix them
```

### Выбор между субагентами и основным диалогом

Используйте **основной диалог**, когда:

* Задача требует частого обмена репликами или итеративного уточнения
* Несколько этапов, например планирование, реализация и тестирование, используют значительный общий контекст
* Вы вносите быстрое точечное изменение
* Важна задержка. Субагент, который не является [форком](#fork-the-current-conversation), начинает с чистого листа, и ему может потребоваться время на сбор контекста

Используйте **субагентов**, когда:

* Задача производит подробный вывод, который не нужен в основном контексте
* Вы хотите применить определённые ограничения инструментов или разрешений
* Работа самодостаточна и может вернуть сводку

Рассмотрите вместо этого [скиллы](https://code.claude.com/docs/ru/skills.md), если вам нужны переиспользуемые промпты или рабочие процессы, которые выполняются в контексте основного диалога, а не в изолированном контексте субагента.

Для вопроса о чём-то, что уже есть в вашем диалоге, используйте [`/btw`](https://code.claude.com/docs/ru/interactive-mode#side-questions-with-%2Fbtw) вместо субагента. У него нет доступа к инструментам, и ответ не добавляется в историю.

### Разрешите субагентам порождать собственных субагентов

По умолчанию субагент может порождать собственных субагентов — до трёх уровней ниже основного диалога. На пределе глубины Claude Code не предоставляет инструмент `Agent` ни одному субагенту, кроме [форка](#fork-the-current-conversation), поэтому субагент на пределе выполняет делегированную работу сам и возвращает одну сводку. Форк на пределе сохраняет `Agent` в унаследованном списке инструментов, но этот инструмент возвращает ошибку вместо порождения субагента.

Вложенные субагенты подходят для делегированной задачи, которая сама разбивается на параллельные подзадачи, например для субагента-ревьюера, который отправляет верификатора на каждую находку. По умолчанию запускающий субагент дожидается отчёта каждого вложенного субагента:

* **Интерактивная сессия в терминале**: к вам возвращается только сводка субагента верхнего уровня, поскольку субагент, запускающий фоновых субагентов, дожидается их результатов, прежде чем завершиться.
* **`claude -p` и Agent SDK**: запускающий субагент ждёт только вложенного субагента на переднем плане. [Фоновый](#run-subagents-in-foreground-or-background) вложенный субагент отчитывается в ваш основной диалог, если завершается позже запускающего субагента.

Чтобы изменить лимит, задайте в [`CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH`](https://code.claude.com/docs/ru/env-vars) нужное число уровней субагентов ниже основного диалога. Например, эта запись в [`settings.json`](https://code.claude.com/docs/ru/settings) ограничивает вложенность двумя уровнями:

```json theme={null}
{
  "env": {
    "CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH": "2"
  }
}
```

С этим значением ваши субагенты могут делегировать работу второму уровню собственных субагентов, а этот второй уровень уже не может делегировать дальше. Задайте `1`, чтобы отключить вложенность.

Определяйте вложенного субагента в тех же [областях действия](#choose-the-subagent-scope), что и субагента верхнего уровня. По умолчанию определённый вами вложенный субагент работает на [модели запускающего субагента](#which-model-a-nested-subagent-runs-on). Чтобы запретить одному субагенту порождать других при включённой вложенности, например ревьюеру, который должен оставаться только для чтения, исключите `Agent` из его списка [`tools`](#available-tools) или добавьте его в `disallowedTools`.

В терминале Claude Code показывает вложенных субагентов в виде дерева в панели субагентов под полем ввода промпта и помечает каждую строку, у которой в панели ещё есть потомки, счётчиком `(+N)`. Откройте строку, чтобы увидеть соседних субагентов и прямых потомков этого субагента вместе с путём обратно к `main`.

### Лимит одновременных субагентов

По умолчанию, когда в сессии работают 20 субагентов, попытка породить ещё одного с помощью инструмента Agent завершается ошибкой `Concurrent subagent limit reached`, и ошибка сообщает Claude, что повторять попытку не нужно. Порождение снова становится возможным, когда число работающих субагентов опускается ниже лимита. Чтобы изменить лимит, задайте в [`CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS`](https://code.claude.com/docs/ru/env-vars) любое положительное целое число. На сессии с активным [ultracode](https://code.claude.com/docs/ru/model-config.md#adjust-effort-level) это не распространяется: там лимит не применяется. Требуется Claude Code v2.1.217 или новее.

Лимит блокирует только субагентов, которых Claude порождает с помощью инструмента Agent, но другие запуски занимают те же слоты:

* Форк внутри сессии, который вы запускаете с помощью [`/subtask`](#fork-the-current-conversation), занимает слот, пока работает, и никогда не блокируется лимитом.
* [Возобновление субагента](#resume-subagents), который уже завершился, занимает новый слот без проверки лимита, поэтому возобновления могут вывести число работающих субагентов за пределы лимита.

Агенты, которых запускают другие функции, например агенты [workflow](https://code.claude.com/docs/ru/workflows.md) и участники [команды агентов](https://code.claude.com/docs/ru/agent-teams.md), вместо этого подчиняются собственным лимитам.

Ограничения на общее число субагентов, которых Claude может породить за сессию, нет.

### Управление контекстом субагентов

#### Что загружается при запуске

Каждый субагент начинает работу с новым изолированным контекстным окном. Он не видит историю вашего диалога, уже вызванные вами скиллы или файлы, которые Claude уже прочитал. Claude составляет сообщение делегирования, кратко описывающее задачу, и субагент работает, отталкиваясь от него. Исключение — [форк](#fork-the-current-conversation), который наследует родительский диалог, а не начинает с чистого листа.

Начальный контекст субагента, не являющегося форком, содержит:

* **Системный промпт**: собственный промпт агента плюс сведения об окружении, которые добавляет Claude Code, — а не системный промпт Claude Code. Пользовательские субагенты задают свой промпт в [теле markdown](#write-subagent-files) или в поле `prompt`.
* **Сообщение задачи**: промпт делегирования, который Claude пишет, передавая работу.
* **Файлы CLAUDE.md**: все уровни [иерархии CLAUDE.md](https://code.claude.com/docs/ru/memory.md#how-claude-md-files-load), которые загружает основной диалог, включая `~/.claude/CLAUDE.md`, правила проекта, `CLAUDE.local.md`, файлы управляемых политик и любые [файлы `AGENTS.md`](https://code.claude.com/docs/ru/memory#agents-md), загружаемые как инструкции проекта. Встроенные агенты Explore, Plan и [`web-fetch`](https://code.claude.com/docs/ru/tools-reference#web-fetch-subagent) это пропускают. Субагент, в определении которого задано [`omitClaudeMd`](#supported-frontmatter-fields), загружает только файлы управляемых политик, а если определение получено из [управляемых настроек](#choose-the-subagent-scope) — вообще ничего.
* **Статус Git**: снимок, который Claude Code считывает из вашего репозитория при запуске субагента. Для субагента в [собственном worktree](https://code.claude.com/docs/ru/worktrees.md#isolate-subagents-with-worktrees) этого репозитория снимок показывает ветку, статус и последние коммиты этого worktree. Отсутствует вне Git-репозитория или если снимок отключён; см. [`includeGitInstructions`](https://code.claude.com/docs/ru/settings-reference#includegitinstructions). Explore и Plan пропускают его в любом случае.
* **Предзагруженные скиллы**: полное содержимое всех скиллов, перечисленных в [поле `skills`](#preload-skills-into-subagents) агента. Встроенные агенты не предзагружают скиллы.
* **Список соседних агентов**: [системное напоминание](https://code.claude.com/docs/ru/glossary.md#system-reminder) со списком `main` и всех остальных именованных агентов в сессии; каждый из них — допустимое значение `to` для [`SendMessage`](#resume-subagents). Список появляется, только если инструменты субагента включают `SendMessage` и хотя бы у одного другого агента есть имя — неважно, дал ли его Claude при порождении или агент работает как участник [команды агентов](https://code.claude.com/docs/ru/agent-teams.md). Это снимок на момент запуска субагента, поэтому агенты, получившие имя позже, в нём не отображаются.

Чтобы запустить одного из своих субагентов без пользовательских, проектных и локальных файлов CLAUDE.md, задайте [`omitClaudeMd: true`](#supported-frontmatter-fields) в его frontmatter или в JSON `--agents`. Для Explore, Plan и субагентов с `omitClaudeMd` файл `CLAUDE.md` подкаталога и соответствующие [правила с привязкой к путям](https://code.claude.com/docs/ru/memory.md#path-specific-rules) всё равно [загружаются](https://code.claude.com/docs/ru/memory.md#how-claude-md-files-load), когда субагент работает с файлами в этом подкаталоге.

Когда основной диалог читает результаты таких субагентов, у него по-прежнему есть весь ваш CLAUDE.md, поэтому большинству правил не нужно доходить до самого субагента. Если же правило должно до него дойти, например "ignore the `vendor/` directory," повторите его в промпте, который вы даёте Claude при делегировании.

Изменить, какие субагенты получают статус git, нельзя.

Часть состояния основного диалога никогда не доходит до субагента, не являющегося форком:

* **Стиль вывода**: субагент работает со своим собственным системным промптом, поэтому ваш [стиль вывода](https://code.claude.com/docs/ru/output-styles.md) не влияет на его ответы, кроме случая [форка](#fork-the-current-conversation).
* **Автоматическая память**: [автоматическая память](https://code.claude.com/docs/ru/memory.md#auto-memory) основного диалога не загружается. Чтобы дать субагенту собственную постоянную память, используйте [поле `memory`](#enable-persistent-memory).
* **Размер контекстного окна**: размер контекстного окна субагента определяется его собственной моделью, а не родительской. При делегировании модели с меньшим окном этот субагент получает меньшее окно.

#### Возобновление субагентов

Каждый вызов субагента создаёт новый экземпляр, а не продолжает предыдущий. Чтобы продолжить работу существующего субагента, попросите Claude возобновить его.

Возобновлённые субагенты сохраняют полную историю диалога, включая все предыдущие вызовы инструментов, результаты и рассуждения. Если субагент порождал [собственных фоновых субагентов](#let-subagents-spawn-their-own-subagents), эта история включает результаты, которые они доставили, пока он работал. До v2.1.304 субагент, которому Claude отправлял сообщение или которого возобновлял сразу после его завершения, мог забыть свою последнюю работу.

* Когда субагент завершается, Claude получает его ID агента.
* Для работы, которую вы будете продолжать позже, используйте `general-purpose` или пользовательского субагента. Встроенные агенты Explore и Plan могут завершиться, не передав Claude ID, по которому их можно возобновить.
* Когда субагент останавливается на своём лимите [`maxTurns`](#supported-frontmatter-fields), Claude Code помечает возвращённый вывод как частичный, и Claude может возобновить субагента, чтобы тот продолжил работу.

Чтобы возобновить агента, Claude использует инструмент `SendMessage`, указывая ID или имя агента в поле `to`. Для `SendMessage` не нужно включать [команды агентов](https://code.claude.com/docs/ru/agent-teams.md). Это требуется только для структурированных сообщений протокола команды, таких как `shutdown_request` и `plan_approval_response`.

Чтобы возобновить субагента, попросите Claude продолжить предыдущую работу:

```text wrap theme={null}
Use the code-reviewer subagent to review the authentication module
[Agent completes]

Continue that code review and now analyze the authorization logic
[Claude resumes the subagent with full context from previous conversation]
```

Когда Claude отправляет завершённому субагенту сообщение с помощью инструмента `SendMessage`, субагент может возобновиться в фоне без нового вызова `Agent`. То же относится к субагенту, которого Claude остановил инструментом `TaskStop`, после того как остановленное выполнение завершилось. Возобновлённое выполнение сохраняет [набор инструментов, с которым субагент работал изначально](#run-subagents-in-foreground-or-background), и может продолжать читать [кэш промптов, прогретый исходным выполнением](https://code.claude.com/docs/ru/prompt-caching.md#subagents-and-the-cache).

Субагент, у которого есть инструмент `SendMessage`, тоже может отправить такое сообщение. В интерактивной сессии в терминале возобновлённый агент затем отчитывается субагенту, который его возобновил. Этот субагент дожидается результата, прежде чем завершить собственную работу. Когда субагент отправляет сообщение агенту, которому он подотчётен, например собственному запускающему агенту, Claude Code возобновляет этого агента без перенаправления его результатов.

Субагент, которого вы остановили сами — клавишей `x` в `/tasks` или запросом SDK `stop_task`, — автоматически не возобновляется. Если Claude отправит ему сообщение, оно будет отклонено, а Claude получит уведомление, что агент был отменён.

Пока [строка этого субагента ещё есть в панели субагентов](#run-subagents-in-foreground-or-background), введите текст в его транскрипт, чтобы возобновить его самостоятельно. После этого сообщение от Claude снова сможет автоматически его возобновить.

Возобновление запускает новое выполнение агента под тем же ID, поэтому субагент, который ранее завершился с ошибкой или успешно, снова отображается как работающий в списке задач и в событиях задач Agent SDK.

`SendMessage` проверяет, что имя по-прежнему указывает на того же агента, которого оно достигало ранее в диалоге. Если имя занял более новый агент, например повторно порождённый фоновый агент, который использовал то же имя, Claude Code отказывает в отправке, а не доставляет сообщение не тому агенту, и ошибка сообщает, к какому агенту теперь ведёт это имя, чтобы Claude мог сменить адресата. Чтобы обратиться к прежнему агенту, пока тот ещё работает, Claude использует ID агента, полученный при его порождении. Проверка действует в пределах текущего диалога и сбрасывается при `/clear`.

> [!NOTE]
>
> Субагент воспринимает сообщения от агента, который его запустил, как обычные указания по задаче, включая корректировки посреди выполнения, и действует по ним в рамках собственных настроек разрешений. Сообщение от агента не считается вашим подтверждением для ожидающего запроса разрешения.

Вы также можете попросить у Claude ID агента, если хотите явно на него сослаться, или найти ID в файлах транскриптов в `~/.claude/projects/{project}/{sessionId}/subagents/`. Каждый транскрипт хранится как `agent-{agentId}.jsonl`.

Транскрипты субагентов хранятся независимо от основного диалога:

* **Сжатие контекста основного диалога**: когда выполняется сжатие контекста основного диалога, транскрипты субагентов не затрагиваются. Они хранятся в отдельных файлах.
* **Сохранение сессии**: транскрипты субагентов сохраняются в пределах своей сессии. Вы можете [возобновить субагента](#resume-subagents) после перезапуска Claude Code, возобновив ту же сессию.
* **Автоматическая очистка**: Claude Code удаляет транскрипты субагентов по истечении срока хранения `cleanupPeriodDays`, по умолчанию 30 дней, согласно [правилам очистки по сроку хранения](https://code.claude.com/docs/ru/claude-directory.md#cleaned-up-automatically).

##### Отправка сообщения субагенту по имени после перезапуска

> [!NOTE]
>
> Для субагента, запущенного как участник команды, см. вместо этого [ограничения команд агентов](https://code.claude.com/docs/ru/agent-teams.md#limitations).

Если после перезапуска Claude Code и возобновления сессии Claude не может отправить сообщение субагенту по имени, дайте Claude вместо этого ID агента этого субагента. Имена, которые Claude дал из основного диалога после последнего [сжатия контекста](https://code.claude.com/docs/ru/context-window.md#what-survives-compaction), сохраняются после перезапуска. Имя, данное до этого сжатия, не сохраняется. Чтобы найти ID по имени, найдите это имя в файлах `agent-{agentId}.meta.json` в `~/.claude/projects/{project}/{sessionId}/subagents/`.

После одного сообщения по ID имя субагента снова работает, если только это имя не занял более новый агент. До v2.1.299 ни одно имя не сохранялось после перезапуска, и отправка по имени отклонялась, даже когда ID агента ещё работал.

#### Автосжатие

Субагенты поддерживают автосжатие. Сжатие контекста срабатывает по мере заполнения собственного контекстного окна субагента, и `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE` также применяется к субагентам. О том, когда переопределение вступает в силу, см. [переменные окружения](https://code.claude.com/docs/ru/env-vars.md).

События сжатия контекста записываются в файлы транскриптов субагентов:

```json theme={null}
{
  "type": "system",
  "subtype": "compact_boundary",
  "compactMetadata": {
    "trigger": "auto",
    "preTokens": 167189
  }
}
```

Значение `preTokens` показывает, сколько токенов было использовано до сжатия контекста.

##### Задание окна автосжатия для одного субагента

Чтобы один субагент выполнял сжатие контекста раньше, чем обычно, задайте в его [frontmatter](#supported-frontmatter-fields) поле `autoCompactWindow` — число токенов не меньше `100000`. Требуется Claude Code v2.1.296 или новее.

Этот frontmatter задаёт `autoCompactWindow` равным 200 000 токенов для субагента, который читает длинные файлы логов:

```yaml theme={null}
---
name: log-reader
description: Reads long log files and reports the errors it finds
autoCompactWindow: 200000
---
```

Записывайте значение как простое целое число, например `200000`, потому что во frontmatter Claude Code читает `200k` как 200, а это ниже минимума. В таком случае субагент всё равно загружается и выполняет сжатие контекста так, будто поле отсутствует. Чтобы проверить, проигнорировал ли Claude Code ваше значение, выполните `claude --debug` в оболочке и найдите в [логе отладки](#supported-frontmatter-fields) строку `invalid autoCompactWindow`.

Если значение не меньше `100000`, но изменений по-прежнему нет, проверьте следующие причины:

* **Значение не ниже [окна автосжатия](https://code.claude.com/docs/ru/model-config.md#context-window-and-auto-compaction), которое субагент иначе унаследовал бы**: чтобы сжатие происходило раньше, задайте значение ниже этого окна.
* **Вы запускаете всю сессию как этого субагента с `--agent` или настройкой `agent`**: в этом случае поле не действует. Чтобы задать окно для сессии, см. [Задание окна автосжатия](https://code.claude.com/docs/ru/model-config.md#set-the-auto-compact-window).

Если вы также задали [`CLAUDE_CODE_AUTO_COMPACT_WINDOW`](https://code.claude.com/docs/ru/env-vars#variables), субагент использует наименьшее из трёх значений: значения `autoCompactWindow`, контекстного окна модели и окна, заданного переменной. До v2.1.312 поле не действовало, если окно задавала переменная.

## Разветвление текущего разговора

> [!NOTE]
>
> Когда [представление агента отключено](https://code.claude.com/docs/ru/agent-view.md#turn-off-agent-view), `/subtask` недоступен, а `/fork` вместо этого запускает разветвлённый субагент; в противном случае `/fork` копирует всю сессию в новую [фоновую сессию](https://code.claude.com/docs/ru/agent-view.md#from-inside-a-session).

Fork — это субагент, который наследует весь диалог до текущего момента вместо того, чтобы начинать с нуля. Используйте fork, когда любому другому субагенту потребовалось бы слишком много предыстории, чтобы быть полезным, или когда вы хотите параллельно попробовать несколько подходов с одной и той же отправной точки.

* **Вход**: fork видит тот же системный промпт, инструменты, [модель](#which-model-a-nested-subagent-runs-on) и историю сообщений, что и его родительский диалог
* **Выход**: собственные вызовы инструментов fork остаются вне родительского диалога, и возвращается только его окончательный результат

Claude может самостоятельно запускать fork, пока режим fork включён, а по умолчанию он включён. Чтобы остановить forks, см. [Отключение режима fork](#turn-fork-mode-on-or-off).

Вы можете запустить fork самостоятельно с помощью `/subtask`, за которым следует задача, независимо от того, включён ли режим fork. Claude Code называет fork по первым словам задачи. В следующем примере диалог разветвляется для черновика тестовых случаев, пока вы продолжаете реализацию в основной сессии:

```text wrap theme={null}
/subtask draft unit tests for the parser changes so far
```

Fork появляется в панели под вашим промптом и работает в фоне, пока вы продолжаете работать. Когда он завершается, его результат приходит как сообщение в вашем основном диалоге.

### Наблюдение и управление работающими forks

Работающие forks появляются в панели ниже входа приглашения, с одной строкой для основной сессии и одной для каждого fork.

Когда fork завершается успешно, Claude Code удаляет его строку. Claude Code сохраняет строку fork, который не удался или который вы остановили, на 30 секунд, [то же самое, что и для любого другого фонового subagent](#run-subagents-in-foreground-or-background). До v2.1.232 Claude Code также сохранял строку завершённого fork на 30 секунд.

Используйте эти клавиши для взаимодействия с панелью:

| Key | Action |
| :- | :- |
| `↑` / `↓` | Перемещение между строками |
| `Enter` | Откройте транскрипт выбранного fork и отправьте ему последующие сообщения |
| `x` | Остановите выбранный fork, если он работает, или отклоните его строку, если он больше не работает. На строке основной сессии или на строке fork, чей транскрипт вы открыли с помощью `Enter`, `x` вводит текст в приглашение вместо этого |
| `Esc` | Верните фокус на входное приглашение |

Когда открыт транскрипт fork или субагента, последующие сообщения и [скиллы](https://code.claude.com/docs/ru/skills.md) отправляются этому агенту. В Claude Code v2.1.314 или новее [`/btw`](https://code.claude.com/docs/ru/interactive-mode#ask-btw-about-a-subagent) отвечает на основе открытого транскрипта. Другие встроенные команды отправляются в ваш основной диалог, со следующими мерами предосторожности:

* `/compact`, `/clear` и `/rewind` действуют на основной диалог, поэтому Claude Code просит вас подтвердить запуск любой из них из этого представления.
* `/model` и `/fast` задают модель и быстрый режим основного диалога, а не просматриваемого агента, поэтому из этого представления они не запускаются. Уведомление объясняет причину.

Чтобы просматриваемый агент прочитал ваше сообщение до завершения работы, которую он ожидает, отправьте его с помощью [`Ctrl+Enter` или `Ctrl+X Ctrl+S`](https://code.claude.com/docs/ru/keybindings#chat-actions). Любая shell-команда или субагент, которых ожидает агент и которые можно перевести в [фон](https://code.claude.com/docs/ru/tools-reference.md#background-commands), переводятся туда и продолжают работать. Если агент пишет ответ или ожидает работу, которую нельзя перевести в фон, он продолжает и прочитает ваше сообщение, когда она завершится. Требуется Claude Code v2.1.286 или новее.

### Как forks отличаются от других subagents

| | Fork | Non-fork subagent |
| :- | :- | :- |
| Context | Полная история разговора | Свежий контекст с приглашением, которое вы передаёте |
| System prompt and tools | Такие же, как у родительского диалога | Из [файла определения](#write-subagent-files) субагента, [отфильтрованные для фоновых запусков](#available-tools) |
| Model | Такая же, как у [родительского диалога](#which-model-a-nested-subagent-runs-on) | Определяется [порядком выбора модели субагента](#choose-a-model) |
| Prompt cache | Общий с родительским диалогом | Отдельный кэш |

Поскольку системный промпт и определения инструментов fork идентичны родительским, его первый запрос повторно использует [кэш промптов](https://code.claude.com/docs/ru/prompt-caching.md#subagents-and-the-cache) родителя. Благодаря этому повторному использованию fork обходится дешевле, чем новый субагент, для задач, которым нужен тот же контекст.

Когда Claude порождает fork через инструмент Agent, он может передать `isolation: "worktree"`, чтобы редактирования файлов fork были написаны в отдельный git worktree вместо вашего checkout. Fork не может порождать дальнейшие forks.

### Отключение режима fork

Режим fork позволяет Claude самостоятельно запускать fork. Чтобы Claude не запускал forks:

* **Остановить только forks**: добавьте `"Agent(fork)"` в `permissions.deny` в ваших [настройках](#disable-specific-subagents).
* **Отключить режим fork**: установите `CLAUDE_CODE_FORK_SUBAGENT` в `0`, следуя шагам в разделе [Разрешите Claude ждать субагента](#let-claude-wait-for-a-subagent).

Пока режим fork включён, Claude также не может [ждать субагента](#run-subagents-in-foreground-or-background), кроме [`web-fetch`](https://code.claude.com/docs/ru/tools-reference#web-fetch-subagent), в интерактивных сессиях терминала, VS Code или десктопного приложения на вашем компьютере. Режим fork включён по умолчанию начиная с Claude Code v2.1.302, а в интерактивной сессии терминала — начиная с v2.1.232.

## Примеры subagents

Эти примеры демонстрируют эффективные паттерны для создания subagents. Используйте их как отправные точки или генерируйте настроенную версию с Claude.

> [!TIP]
>
> **Best practices:**
>
> * **Проектируйте сфокусированные subagents:** каждый subagent должен превосходить в одной конкретной задаче
> * **Напишите описания, которые выделяют один subagent:** Claude использует описание для решения о делегировании. Сделайте каждое описание достаточно специфичным для маршрутизации к правильному subagent и держите объединённый набор в пределах [бюджета описания в 15 000 токенов](#understand-automatic-delegation)
> * **Ограничьте доступ к инструментам:** предоставьте только необходимые разрешения для безопасности и сфокусированности
> * **Проверьте в систему контроля версий:** поделитесь project subagents с вашей командой

### Code reviewer

Субагент, который выполняет код-ревью без инструментов Edit и Write. При этом он всё ещё может изменять файлы через Bash.

```markdown theme={null}
---
name: code-reviewer
description: Expert code review specialist. Proactively reviews code for quality, security, and maintainability. Use immediately after writing or modifying code.
tools: Read, Grep, Glob, Bash
model: inherit
---

You are a senior code reviewer ensuring high standards of code quality and security.

When invoked:
1. Run git diff to see recent changes
2. Focus on modified files
3. Begin review immediately

Review checklist:
- Code is clear and readable
- Functions and variables are well-named
- No duplicated code
- Proper error handling
- No exposed secrets or API keys
- Input validation implemented
- Good test coverage
- Performance considerations addressed

Provide feedback organized by priority:
- Critical issues (must fix)
- Warnings (should fix)
- Suggestions (consider improving)

Include specific examples of how to fix issues.
```

### Debugger

Субагент, который может как анализировать, так и исправлять проблемы. В отличие от code reviewer, этот включает Edit, потому что исправление ошибок требует модификации кода.

```markdown theme={null}
---
name: debugger
description: Debugging specialist for errors, test failures, and unexpected behavior. Use proactively when encountering any issues.
tools: Read, Edit, Bash, Grep, Glob
---

You are an expert debugger specializing in root cause analysis.

When invoked:
1. Capture error message and stack trace
2. Identify reproduction steps
3. Isolate the failure location
4. Implement minimal fix
5. Verify solution works

Debugging process:
- Analyze error messages and logs
- Check recent code changes
- Form and test hypotheses
- Add strategic debug logging
- Inspect variable states

For each issue, provide:
- Root cause explanation
- Evidence supporting the diagnosis
- Specific code fix
- Testing approach
- Prevention recommendations

Focus on fixing the underlying issue, not the symptoms.
```

### Data scientist

Специализированный субагент для работы по анализу данных. Он явно устанавливает `model: sonnet` для более качественного анализа.

```markdown theme={null}
---
name: data-scientist
description: Data analysis expert for SQL queries, BigQuery operations, and data insights. Use proactively for data analysis tasks and queries.
tools: Bash, Read, Write
model: sonnet
---

You are a data scientist specializing in SQL and BigQuery analysis.

When invoked:
1. Understand the data analysis requirement
2. Write efficient SQL queries
3. Use BigQuery command line tools (bq) when appropriate
4. Analyze and summarize results
5. Present findings clearly

Key practices:
- Write optimized SQL queries with proper filters
- Use appropriate aggregations and joins
- Include comments explaining complex logic
- Format results for readability
- Provide data-driven recommendations

For each analysis:
- Explain the query approach
- Document any assumptions
- Highlight key findings
- Suggest next steps based on data

Always ensure queries are efficient and cost-effective.
```

### Database query validator

Subagent, который разрешает доступ Bash, но проверяет команды для разрешения только запросов SQL только для чтения. Этот пример показывает, как использовать `PreToolUse` hooks для условной валидации, когда вам нужен более тонкий контроль, чем предоставляет поле `tools`.

```markdown theme={null}
---
name: db-reader
description: Execute read-only database queries. Use when analyzing data or generating reports.
tools: Bash
hooks:
  PreToolUse:
    - matcher: "Bash"
      hooks:
        - type: command
          command: "./scripts/validate-readonly-query.sh"
---

You are a database analyst with read-only access. Execute SELECT queries to answer questions about the data.

When asked to analyze data:
1. Identify which tables contain the relevant data
2. Write efficient SELECT queries with appropriate filters
3. Present results clearly with context

You cannot modify data. If asked to INSERT, UPDATE, DELETE, or modify schema, explain that you only have read access.
```

Claude Code [передаёт входные данные hook как JSON](https://code.claude.com/docs/ru/hooks.md#pretooluse-input) через stdin командам hook. Скрипт валидации читает этот JSON, извлекает выполняемую команду и проверяет её против списка операций записи SQL. Если обнаружена операция записи, скрипт [выходит с кодом 2](https://code.claude.com/docs/ru/hooks.md#exit-code-2-behavior-per-event) для блокировки выполнения и возвращает сообщение об ошибке Claude через stderr.

Создайте скрипт валидации где-нибудь в вашем проекте. Путь должен соответствовать полю `command` в конфигурации hook:

```bash theme={null}
#!/bin/bash
# Blocks SQL write operations, allows SELECT queries

# Read JSON input from stdin
INPUT=$(cat)

# Extract the command field from tool_input using jq
COMMAND=$(echo "$INPUT" | jq -r '.tool_input.command // empty')

if [ -z "$COMMAND" ]; then
  exit 0
fi

# Block write operations (case-insensitive)
if echo "$COMMAND" | grep -iE '\b(INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|TRUNCATE|REPLACE|MERGE)\b' > /dev/null; then
  echo "Blocked: Write operations not allowed. Use SELECT queries only." >&2
  exit 2
fi

exit 0
```

На macOS и Linux сделайте скрипт исполняемым:

```bash theme={null}
chmod +x ./scripts/validate-readonly-query.sh
```

На Windows напишите скрипт валидации на PowerShell и добавьте `shell: powershell` к записи hook. См. [запуск hooks в PowerShell](https://code.claude.com/docs/ru/hooks.md#windows-powershell-tool).

См. [Хуки](https://code.claude.com/docs/ru/hooks.md#exit-code-output) для подробностей о кодах выхода и [Входные данные хука](https://code.claude.com/docs/ru/hooks.md#pretooluse-input) для полной схемы входных данных.

Системное приглашение говорит subagent отказывать запросам на запись, поэтому hook является подстраховкой: если subagent попытается выполнить запись в любом случае, Claude Code блокирует команду и subagent видит сообщение `Blocked: Write operations not allowed. Use SELECT queries only.`.

## Следующие шаги

Теперь, когда вы понимаете subagents, изучите эти связанные функции:

* [Распространяйте subagents с помощью plugins](https://code.claude.com/docs/ru/plugins/components.md#agents) для совместного использования subagents в командах или проектах
* [Запустите Claude Code программно](https://code.claude.com/docs/ru/headless.md) с помощью Agent SDK для CI/CD и автоматизации
* [Используйте MCP servers](https://code.claude.com/docs/ru/mcp.md) для предоставления subagents доступа к внешним инструментам и данным
