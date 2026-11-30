> ## Documentation Index
> Fetch the complete documentation index at: https://code.claude.com/docs/llms.txt
> Use this file to discover all available pages before exploring further.

# Выполнение вызовов инструментов из кода с помощью Code Mode

> Попробуйте Code Mode — экспериментальную функцию, в которой Claude пишет JavaScript-код, выполняющий несколько вызовов инструментов за один шаг.

Code Mode меняет то, как Claude использует свои [инструменты](https://code.claude.com/docs/ru/tools-reference.md). Без Code Mode Claude запрашивает вызовы инструментов, таких как Bash, Read или Edit, напрямую и читает каждый результат, прежде чем решить, что делать дальше. С Code Mode Claude пишет фрагмент JavaScript-кода, который выполняет вызовы инструментов, а Claude Code запускает этот код в вашей сессии.

> [!NOTE]
>
> Code Mode — экспериментальная функция, по умолчанию отключённая. Она может измениться или быть удалена в любом релизе. Чтобы оставить отзыв, выполните `/feedback`.

## Как работает Code Mode

В сессии с Code Mode вы по-прежнему описываете задачу в промпте, а Claude пишет JavaScript-код для её выполнения. Один фрагмент кода может запускать команды параллельно, использовать один результат в следующем вызове и возвращать ту часть вывода, которую Claude нужно прочитать.

Например, если вы попросите Claude увеличить лимит повторных попыток, Claude может написать такой код, чтобы найти файл, отредактировать его и запустить тесты. Последняя строка возвращает Claude путь к файлу и вывод тестов:

```javascript theme={null}
const files = await $`rg -l "function retryPolicy" src`.text();
const target = files.trim().split("\n")[0];
await edit(target, "maxAttempts: 3", "maxAttempts: 5");
({ edited: target, tests: $`npm test -- retryPolicy`.nothrow() });
```

В диалоге вы видите вызовы инструментов, например diff правки, а не код. Чтобы прочитать код, нажмите `Ctrl+O` и откройте [просмотрщик транскрипта](https://code.claude.com/docs/ru/interactive-mode.md#transcript-viewer). Каждый фрагмент кода отображается там в виде свёрнутой строки **Code** с подсказкой, как её развернуть.

### Когда использовать Code Mode

Попробуйте Code Mode на задачах, требующих множества связанных вызовов инструментов, например:

* Изменение, которое повторяется во многих файлах
* Поиск, результаты которого нужно отфильтровать, прежде чем Claude их прочитает
* Несколько независимых команд, которые можно выполнять одновременно

### Ограничения Code Mode

Прежде чем включить Code Mode, убедитесь, что эти ограничения для вас приемлемы:

* **Возобновление**: сессию с Code Mode можно возобновить только с включённым Code Mode. Если сессия с Code Mode выполнялась с подпиской Claude или аккаунтом Console, её нельзя возобновить у облачного провайдера, например Amazon Bedrock
* **Авторежим**: классификатор авторежима [проверяет код, а не каждый вызов инструмента](#permission-checks)
* **Долго выполняющийся код**: если код не может [выполняться в фоновом режиме](#long-running-code), вы ждёте его завершения, и он останавливается через десять минут
* **Хуки**: по умолчанию ожидайте [отклонённого вызова инструмента](#tool-call-refused-by-a-hook), когда хук `PreToolUse` не завершается, и [вызова, который всё равно может выполниться](#tool-call-ran-after-a-hook-failed), когда хук завершается сбоем иным образом
* **Недоступные функции**: вы не можете использовать [Remote Control](https://code.claude.com/docs/ru/remote-control.md), [Claude in Chrome](https://code.claude.com/docs/ru/chrome.md) или [computer use](https://code.claude.com/docs/ru/computer-use.md)
* **Перенос сессии**: вы не можете перенести сессию в приложение Desktop или превратить её в [фоновую сессию](https://code.claude.com/docs/ru/agent-view.md), а `/fork` не может запустить фоновую копию

## Требования

* **Версия**: Claude Code v2.1.323 или новее, на любом [канале релизов](https://code.claude.com/docs/ru/setup.md#configure-release-channel). Более старая версия запускается без Code Mode — с причиной `it isn't open to your account yet` или без неё
* **Аккаунт или провайдер**: подписка Claude, аккаунт Console или [облачный провайдер](https://code.claude.com/docs/ru/feature-availability.md#availability-by-model-provider), например Amazon Bedrock, Google Cloud's Agent Platform или Microsoft Foundry. С облачным провайдером вам нужна версия v2.1.331 или новее. Использовать Code Mode через [шлюз](https://code.claude.com/docs/ru/gateways.md) или с Claude for Government нельзя. Если вы обращаетесь к облачному провайдеру с [входом через Enterprise Admin Console](https://code.claude.com/docs/ru/authentication.md#log-in-to-claude-code), вам нужен Agent Platform или Amazon Bedrock без [эндпоинта Mantle](https://code.claude.com/docs/ru/amazon-bedrock.md#use-the-mantle-endpoint)
* **Организация**: ваша организация не использует ни [конфигурацию HIPAA](https://code.claude.com/docs/ru/hipaa-setup.md), ни [нулевое хранение данных](https://code.claude.com/docs/ru/zero-data-retention.md)
* **Модель**: Claude Opus 5.5, Sonnet 5.5, Haiku 5.5 или Fable 5.2. Если вы выбираете модель по имени развёртывания или профилю инференса приложения, уточните у того, кто управляет этим именем, указывает ли оно на одну из этих моделей
* **Интерфейс**: интерактивная сессия `claude` в терминале. Code Mode не работает с панелью VS Code, приложением Desktop и облачными сессиями
* **Команды агентов**: чтобы использовать Code Mode с включёнными [командами агентов](https://code.claude.com/docs/ru/agent-teams.md), вам нужна версия v2.1.326 или новее. Участники команды работают в Code Mode в [режиме отображения in-process](https://code.claude.com/docs/ru/agent-teams.md#choose-a-display-mode), используемом по умолчанию, и запускаются без него в разделённых панелях
* **Моды**: чтобы использовать Code Mode с [модом](https://code.claude.com/docs/ru/plugins/mods/overview.md), который перехватывает вызовы инструментов через хуки, вам нужна версия v2.1.327 или новее. Если вы используете канал `stable` и обновление не доходит до этой версии, [переключитесь на `latest`](https://code.claude.com/docs/ru/setup#configure-release-channel)
* **Настройки телеметрии**: чтобы использовать Code Mode с отключённым [получением флагов функций](https://code.claude.com/docs/ru/env-vars.md#features-that-need-feature-flag-fetching) или с включёнными событиями и метриками [OpenTelemetry](https://code.claude.com/docs/ru/monitoring-usage.md), вам нужна версия v2.1.329 или новее. [Трассировка](https://code.claude.com/docs/ru/monitoring-usage.md#traces-beta) должна оставаться отключённой в любой версии
* **Установка**: [нативная сборка](https://code.claude.com/docs/ru/setup.md) Claude Code
* **Windows**: установлен [Git for Windows](https://git-scm.com/downloads/win)

Кроме того, Code Mode не запустится, если включены некоторые настройки, например вспомогательная программа для API-ключа при прямом подключении к Anthropic. Как исправить каждый из этих случаев, см. в разделе [Code Mode не запускается](#code-mode-doesnt-start).

## Попробуйте Code Mode

Включите Code Mode, дайте Claude задачу и посмотрите на код, который написал Claude.

**1. Проверьте версию**

Выполните `claude --version`. Если версия старше той, которая [нужна для вашей конфигурации](#requirements), выполните `claude update`. Если вы на канале `stable` и обновление не доходит до этой версии, подождите, пока `stable` догонит, или [переключитесь на `latest`](https://code.claude.com/docs/ru/setup#configure-release-channel).

**2. Запустите Claude Code с включённым Code Mode**

Установите для переменной окружения [`CLAUDE_CODE_EXPERIMENTAL_CODE_MODE`](https://code.claude.com/docs/ru/env-vars#variables) значение `1`. Чтобы попробовать Code Mode, задайте её в оболочке. Чтобы включить Code Mode для каждой новой сессии, задайте её в пользовательских настройках.

> [tab] macOS, Linux, WSL
>
> ```bash theme={null}
> CLAUDE_CODE_EXPERIMENTAL_CODE_MODE=1 claude
> ```

> [tab] Windows PowerShell
>
> ```powershell theme={null}
> $env:CLAUDE_CODE_EXPERIMENTAL_CODE_MODE = "1"
> claude
> ```

> [tab] settings.json
>
> Сохраните этот блок `env` в `~/.claude/settings.json` и запустите `claude`:
>
> ```json theme={null}
> {
>   "env": {
>     "CLAUDE_CODE_EXPERIMENTAL_CODE_MODE": "1"
>   }
> }
> ```
>
> Claude Code [игнорирует эту переменную в файлах настроек проекта](https://code.claude.com/docs/ru/settings-reference.md#variables-claude-code-ignores-in-env), поэтому клонированный вами репозиторий не может включить Code Mode за вас.

**3. Подтвердите, что хотите использовать Code Mode**

Перед вашей первой сессией с Code Mode Claude Code попросит подтверждения. Выберите **Yes, turn on Code Mode**.

Эта строка в верхней части сессии означает, что Code Mode включён:

```text theme={null}
Code Mode (experimental) is on · this session can be resumed only with Code Mode on
```

Если вместо неё вы видите эту строку, Code Mode в этой сессии отключён:

```text theme={null}
Code Mode (experimental) will be on after you quit and start Claude Code again the same way. This session uses the ordinary tools.
```

Чтобы включить Code Mode, выйдите из Claude Code и снова запустите его так же, как на предыдущем шаге. Затем найдите строку `is on`.

Если вы видите другую строку или не видите никакой, см. раздел [Code Mode не запускается](#code-mode-doesnt-start).

**4. Дайте Claude задачу с множеством вызовов инструментов**

В знакомом вам проекте отправьте промпт, например такой:

```text theme={null}
Read every Markdown file in this project and list the links that point to local files that don't exist.
```

**5. Прочитайте код, написанный Claude**

Нажмите `Ctrl+O` и разверните строку **Code**, чтобы увидеть JavaScript-код, стоящий за вызовами инструментов. Нажмите `Ctrl+O` ещё раз, чтобы вернуться к диалогу.

> [!WARNING]
>
> Чтобы позже возобновить сессию с Code Mode, оставьте для `CLAUDE_CODE_EXPERIMENTAL_CODE_MODE` значение `1` при запуске `claude --continue` или `claude --resume`. При отключённом Code Mode Claude Code отказывается возобновлять такую сессию. Сессии, которые вы начали без Code Mode, возобновляются без Code Mode, даже если переменная задана.

### Использование Code Mode в субагентах

Если у вашего [субагента](https://code.claude.com/docs/ru/sub-agents.md) есть список `tools`, добавьте в этот список [`REPL`](https://code.claude.com/docs/ru/tools-reference), чтобы субагент использовал Code Mode:

```yaml theme={null}
tools: Read, Bash, REPL
```

### Отключение Code Mode

Удалите `CLAUDE_CODE_EXPERIMENTAL_CODE_MODE` из оболочки, из `~/.claude/settings.json` и из любого файла `--settings`, а затем начните новую сессию. Также можно оставить переменную и изменить её значение на `0` в любом из этих мест. Если в одном месте задано `0`, Code Mode остаётся отключённым, даже если в другом вы задали `1`.

### Блокировка Code Mode для вашей организации

Добавьте `CLAUDE_CODE_EXPERIMENTAL_CODE_MODE` со значением `0` в [управляемые настройки](https://code.claude.com/docs/ru/managed-settings.md), чтобы никто в вашей организации не мог использовать Code Mode:

```json theme={null}
{
  "env": {
    "CLAUDE_CODE_EXPERIMENTAL_CODE_MODE": "0"
  }
}
```

Если ваши пользователи могут подключаться через облачного провайдера, разверните эту настройку через [MDM или файл управляемых настроек](https://code.claude.com/docs/ru/managed-settings.md#delivery-mechanisms). Пользователь, который задаёт переменную провайдера, например `CLAUDE_CODE_USE_BEDROCK`, в своей оболочке или пользовательских настройках, может запустить Code Mode, не получая [настроек, управляемых сервером](https://code.claude.com/docs/ru/server-managed-settings.md#platform-availability).

Пользователи, находящиеся в сессии с Code Mode, остаются в ней, пока не выйдут из Claude Code или не перезапустят его. После этого ваши пользователи запускаются без Code Mode и не могут возобновить свои сессии с Code Mode, пока действует значение `0`. Включить Code Mode для пользователей через управляемые настройки нельзя.

### Мониторинг Code Mode с помощью OpenTelemetry

Если вы собираете [события OpenTelemetry](https://code.claude.com/docs/ru/monitoring-usage.md#events), ваш бэкенд получает события `tool_decision` и `tool_result` для вызовов инструментов в коде, который пишет Claude, под обычным именем каждого инструмента, например `Bash`. Обновите запросы и настройки для этих вызовов:

* **Поиск вызовов из кода**: фильтруйте по значениям `tool_use_id`, которые начинаются с `repl_` или `toolu_cc_`. У инструмента `REPL`, который выполняет код, есть собственные события без каждого из этих префиксов
* **Чтение вердиктов классификатора**: в авторежиме у вызова, который охватывается [проверкой кода](#permission-checks) классификатором, нет `classifier_verdict`. Ищите вердикт в событиях `tool_decision` инструмента `REPL` с тем же `request_id`, что и у этого вызова. Если вы найдёте больше одного, события не показывают, какой фрагмент кода выполнил вызов
* **Защита секретов от попадания в бэкенд**: код может прочитать значение, например токен в файле, и передать его в другой вызов. Не задавайте `OTEL_LOG_TOOL_DETAILS`, если ваш бэкенд не должен получать такие значения

## Разрешения и долго выполняющийся код

Ваш режим разрешений определяет, как проверяется код, который пишет Claude, и можете ли вы общаться с Claude, пока код выполняется.

### Проверки разрешений

В авторежиме и в режиме `bypassPermissions` код может выполняться от начала до конца без запроса разрешения. Некоторые вызовы всё равно запрашивают у вас подтверждение, например [действия, которые не одобряются автоматически ни в одном режиме](https://code.claude.com/docs/ru/permission-modes.md#actions-no-mode-auto-approves).

Чтобы управлять вызовами инструментов в коде, пишите [правила разрешений](https://code.claude.com/docs/ru/permissions.md) `deny` и `ask` и [хуки `PreToolUse`](https://code.claude.com/docs/ru/hooks#pretooluse) под обычным именем инструмента, например `Bash` или [имя инструмента MCP](https://code.claude.com/docs/ru/permissions.md#mcp). Помимо правил и хуков, в авторежиме код проверяет классификатор, а в режимах, которые запрашивают подтверждение, вы отвечаете на запросы разрешений:

* **[Авторежим](https://code.claude.com/docs/ru/permission-modes.md#eliminate-prompts-with-auto-mode)**: классификатор проверяет каждый фрагмент кода перед его запуском, а не каждый вызов инструмента. Он не видит значения, вычисляемые во время выполнения, например путь, взятый из вывода поиска, поэтому сохраняйте правила или хуки для вызовов, которые вы обязаны контролировать. Вы по-прежнему можете [получить запрос разрешения для некоторых вызовов](#permission-prompt-with-a-countdown), например для вызовов в коде, который вы сами подтвердили после повторных блокировок классификатором
* **Другие [режимы разрешений](https://code.claude.com/docs/ru/permission-modes.md)**: запрос разрешения появляется для каждого вызова инструмента, для которого он появился бы в этом режиме

Если у вас есть хук `PreToolUse`, который разрешает или блокирует shell-команды, сделайте так, чтобы он проверял каждую часть команды, как это [делают правила для Bash](https://code.claude.com/docs/ru/permissions.md#compound-commands). В Code Mode команда `git push` в папке с именем `app` может попасть в ваш хук как `cd 'app' && git push`.

Чтобы проверять сам код, напишите хук `PreToolUse`, который соответствует `REPL` — инструменту, выполняющему код, — и читайте JavaScript-код из `tool_input.code`. О проверке того, что возвращает код, см. раздел [Проверка вывода кода с помощью хука](#check-code-output-with-a-hook).

> [!WARNING]
>
> Правила для Bash сопоставляются с текстом команды, поэтому Claude может выполнить запрещённую команду [в форме, которой правило не соответствует](https://code.claude.com/docs/ru/permissions.md#bash-rule-limits), — с Code Mode или без него. Ограничения, не зависящие от текста команды, описаны в разделе об [изоляции в песочнице](https://code.claude.com/docs/ru/sandboxing.md).

#### Требование подтверждения для команды

Чтобы получать запрос разрешения для определённой команды в авторежиме или в режиме `bypassPermissions`, добавьте для неё правило `ask`. Запрос будет появляться для [форм команды, которым соответствует правило](https://code.claude.com/docs/ru/permissions.md#bash-rule-limits). Чтобы получать запрос для команд, начинающихся с `git push`, сохраните это правило в `~/.claude/settings.json`:

```json theme={null}
{
  "permissions": {
    "ask": ["Bash(git push *)"]
  }
}
```

Чтобы протестировать правило, начните новую сессию в авторежиме в репозитории без удалённого репозитория и попросите Claude выполнить `git push origin main`. Вы увидите запрос разрешения для этой команды.

#### Предварительное подтверждение каждого фрагмента кода

Чтобы читать и подтверждать код до его запуска, добавьте правило `ask` для `REPL` — инструмента, выполняющего код. Сохраните это правило в `~/.claude/settings.json`:

```json theme={null}
{
  "permissions": {
    "ask": ["REPL"]
  }
}
```

Чтобы протестировать правило, начните новую сессию и дайте Claude задачу. Вы увидите запрос разрешения, который не содержит код. Чтобы прочитать код перед ответом, нажмите `Ctrl+O`, разверните строку **Code** и снова нажмите `Ctrl+O`, чтобы вернуться. Из основного диалога вы не видите в этом представлении код [субагента](https://code.claude.com/docs/ru/sub-agents.md).

Если вы подтверждаете запуск в авторежиме, код запускается, даже если классификатор заблокировал бы его, а его правки в проекте и команды только для чтения выполняются без запроса разрешения. Если Claude сообщает, что код не может запустить субагента, удалите это правило.

#### Ответ на запрос разрешения во время выполнения кода

Чтобы остановить код на запросе разрешения для одного из его вызовов инструментов, ответьте **No** без комментария. Следующие результаты относятся к запросам, которые не помечены как исходящие от субагента:

* **No или `Esc`**: код останавливается, а изменения от уже завершённых вызовов сохраняются
* **No с [комментарием](https://code.claude.com/docs/ru/permissions.md#add-a-comment-when-you-answer-a-permission-prompt)**: вызов отклоняется, а код может продолжить выполнять другие вызовы

### Ограничение shell-команд с помощью песочницы

Ваши настройки [песочницы](https://code.claude.com/docs/ru/sandboxing.md) применяются к shell-командам, которые выполняет код. Сам JavaScript-код и его вызовы файловых, веб-инструментов и инструментов MCP выполняются [вне песочницы](https://code.claude.com/docs/ru/sandboxing.md#what-runs-outside-the-sandbox). Чтобы изолировать также JavaScript-код и эти вызовы, запускайте Claude Code в [контейнере или виртуальной машине](https://code.claude.com/docs/ru/sandbox-environments.md).

Чтобы команды оставались в песочнице, когда код запрашивает их выполнение вне песочницы, включите [строгий режим песочницы](https://code.claude.com/docs/ru/sandboxing.md#turn-off-the-retry-with-strict-sandbox-mode). В авторежиме классификатор проверяет код, который делает этот запрос, а отдельной проверки команды нет.

### Долго выполняющийся код

Пока код выполняет долгую сборку или тест, Claude либо ждёт его, либо позволяет ему продолжаться в фоновом режиме:

* **Ожидание**: Claude отвечает после завершения кода, а код останавливается через десять минут. В ручном режиме и в [режиме](https://code.claude.com/docs/ru/permission-modes.md#available-modes) `acceptEdits` время, которое вы проводите над запросом разрешения инструмента, не учитывается в эти десять минут. До v2.1.328 это время учитывалось.
* **Фоновый режим**: вы можете продолжать общаться с Claude, а код может выполняться до двух часов

Чтобы код выполнялся в фоновом режиме, начните сессию в авторежиме или в режиме `bypassPermissions`. Если Claude всё равно ждёт, проверьте текущий режим и то, как вы начали сессию:

* **Вы используете версию до v2.1.328 и выбрали сессию из списка `claude --resume`**: выйдите, [обновите Claude Code](https://code.claude.com/docs/ru/setup.md#update-claude-code), а затем выполните ту же команду `claude --resume` с включённым Code Mode. Чтобы остаться на своей версии, замените `--resume` на `--continue`. Если Claude всё равно ждёт после обновления, начните новую сессию в авторежиме
* **Вы передали имена инструментов в `--tools`**: начните новую сессию в авторежиме с включённым Code Mode и без этого флага
* **Сессия изначально началась в авторежиме или в режиме `bypassPermissions`**: нажимайте `Shift+Tab`, пока не вернётесь в этот режим. Если это не помогает, выйдите, а затем выполните `claude --continue --permission-mode auto` с включённым Code Mode
* **Сессия изначально началась в другом режиме**: если [авторежим вам доступен](https://code.claude.com/docs/ru/permission-modes.md#eliminate-prompts-with-auto-mode), выйдите, а затем выполните `claude --permission-mode auto` с включённым Code Mode, чтобы начать новую сессию. В v2.1.331 и более поздних версиях, если вместо этого вы возобновите старую сессию, Claude, скорее всего, продолжит ждать

### Остановка выполняющегося кода

Чтобы остановить код, пока Claude отвечает или ждёт код, нажмите `Esc`. Чтобы остановить фоновый код после того, как Claude закончит отвечать, выполните [`/tasks`](https://code.claude.com/docs/ru/commands) в сессии, выберите выполняющуюся задачу и нажмите `x`.

После остановки кода проверьте в `/tasks` [субагентов](https://code.claude.com/docs/ru/sub-agents.md), [shell-команды](https://code.claude.com/docs/ru/interactive-mode.md#background-bash-commands) и [вызовы MCP](https://code.claude.com/docs/ru/mcp.md#automatic-backgrounding-of-long-tool-calls), которые запустил код и которые всё ещё выполняются. Чтобы остановить один из них, выберите его и нажмите `x`.

### Проверка вывода кода с помощью хука

Чтобы проверить или скрыть то, что возвращает код, напишите [хук `PostToolUse`](https://code.claude.com/docs/ru/hooks#posttooluse), который соответствует `REPL` — инструменту, выполняющему код. Тот же хук выполняется, когда [фоновый код](#long-running-code) завершается и когда код выбрасывает ошибку.

#### Чтение вывода кода в хуке

В хуке `PostToolUse` читайте вывод из `tool_response`, в котором есть, например, такие поля:

```json theme={null}
{
  "code": "(await $`cat notes.txt`.text())",
  "result": "deploy token: abc123",
  "stdout": "",
  "stderr": "",
  "toolsUsed": ["Bash"]
}
```

#### Скрытие вывода кода

Чтобы скрыть часть вывода, верните изменённую копию `tool_response` как [`updatedToolOutput`](https://code.claude.com/docs/ru/hooks#posttooluse-decision-control) и формируйте копию следующим образом:

* **Измените текст**: скройте значения в `result`, `stdout`, `stderr` и `error`. Обрабатывайте случай, когда `result` отсутствует или равен `null`, и ожидайте `error`, только если код завершился с ошибкой или был остановлен
* **Сохраните структуру**: возвращайте `code`, `stdout` и `stderr` как строки, а `error` — как строку или не включайте его вовсе. Если вы нарушите эту структуру, Claude получит исходный вывод
* **Удалите изображения, PDF и ошибки страниц**: если в копии есть `images`, `documents` или `imagePagesFailed`, которые нужно скрыть, установите для этого поля значение `[]`. Поле `imagePagesFailed` содержит путь к файлу и ошибку для каждой страницы PDF, которую не удалось отобразить
* **Удалите путь к длинному выводу**: в v2.1.331 и более поздних версиях не включайте `uncutOutputNote` в копию. Это поле даёт Claude путь к необрезанному тексту

Чтобы скрыть токен развёртывания в результате `notes.txt`, выведите следующий JSON:

```json theme={null}
{
  "hookSpecificOutput": {
    "hookEventName": "PostToolUse",
    "updatedToolOutput": {
      "code": "(await $`cat notes.txt`.text())",
      "result": "deploy token: REDACTED",
      "stdout": "",
      "stderr": "",
      "toolsUsed": ["Bash"]
    }
  }
}
```

Чтобы протестировать хук, создайте файл, содержащий значение, которое скрывает ваш хук. Затем начните сессию Code Mode и попросите Claude прочитать файл и процитировать его. Введите путь без `@` и убедитесь, что в ответе Claude отображается ваш текст замены.

> [!WARNING]
>
> Не полагайтесь на этот хук, чтобы скрыть значение во входных данных отклонённого вызова инструмента, например в команде Bash. Поле `refusedCalls` может повторять эти входные данные, и Claude читает их без изменений.

#### Скрытие вывода, когда хук блокирует вызов или сталкивается с ошибкой

Возвращайте изменённую копию `tool_response` как `updatedToolOutput`, даже когда ваш хук блокирует вызов или сталкивается с ошибкой:

* **Ваш хук блокирует вызов**: выведите [копию со скрытыми значениями](#redact-code-output) в том же JSON, что и [`"decision": "block"`](https://code.claude.com/docs/ru/hooks#posttooluse-decision-control). Без копии Claude всё равно прочитает исходный вывод
* **Ваш хук сталкивается с ошибкой**: перехватите ошибку и выведите копию с текстом-заполнителем в полях, значения которых вы скрываете. Если хук аварийно завершается, превышает время ожидания или выводит некорректный JSON, Claude получает исходный вывод

#### Перенос проверки из хука `UserPromptSubmit`

Если вы проверяете вывод кода в [хуке `UserPromptSubmit`](https://code.claude.com/docs/ru/hooks#userpromptsubmit), перенесите эту проверку в хук `PostToolUse`. Начиная с v2.1.328, хуки `UserPromptSubmit` не получают вывод кода, даже если администратор задаёт их в [управляемых настройках](https://code.claude.com/docs/ru/managed-settings.md).

## Устранение неполадок

### Code Mode не запускается

Строка `Code Mode (experimental) isn't available` в верхней части сессии означает, что Claude Code запустился без Code Mode. Причина указана в той же строке, и `/status` также её показывает. Найдите причину в этой таблице, внесите изменение и начните новую сессию. Если причины нет в списке, проверьте [требования](#requirements).

| Причина содержит | Что делать |
| :- | :- |
| `it isn't open to your account in this version` или `it isn't open to your account yet` | Если ваша версия старше v2.1.323, [обновитесь](#try-code-mode). В противном случае проверьте сетевое подключение и запустите заново. Если причина не исчезает, попробуйте ещё раз в другой день |
| `Anthropic has turned it off for now` | [Обновите Claude Code](https://code.claude.com/docs/ru/setup.md#update-claude-code) или запустите заново позже |
| `it only works directly with the Anthropic API` или `it only works with the Anthropic API` | Если вы используете облачного провайдера без шлюза, [обновите Claude Code](https://code.claude.com/docs/ru/setup.md#update-claude-code) до v2.1.331 или более поздней версии. Если вы используете шлюз, следуйте указаниям в следующей строке |
| `it isn't offered yet through a gateway or proxy` | Если [шлюз](https://code.claude.com/docs/ru/gateways.md) настроил ваш администратор, он вам нужен или вы используете Claude for Government, [отключите Code Mode](#turn-off-code-mode), чтобы больше не видеть эту строку. В противном случае удалите [настройки шлюза](https://code.claude.com/docs/ru/llm-gateway-connect.md) и ключ и подключитесь напрямую. `HTTPS_PROXY` можно оставить. Если вы вошли через шлюз приложений Claude, также удалите [его записи из пользовательских настроек](https://code.claude.com/docs/ru/claude-apps-gateway#set-the-gateway-url-in-user-settings) и выполните `/logout`, что также удалит сохранённые входы на MCP-серверы и секреты плагинов |
| `it isn't offered yet through a gateway or proxy` при [входе через Enterprise Admin Console](https://code.claude.com/docs/ru/authentication.md#log-in-to-claude-code) | Выполните `/status`. Если `API provider` показывает провайдера, которого исключают [требования](#requirements), например `Microsoft Foundry` или `Amazon Bedrock (Mantle)`, [отключите Code Mode](#turn-off-code-mode), чтобы больше не видеть эту строку. В противном случае следуйте указаниям в предыдущей строке |
| `it doesn't work with an API key helper` | Удалите `apiKeyHelper`, `ANTHROPIC_AUTH_TOKEN` и любые заголовки `Authorization` или `X-Api-Key` в `ANTHROPIC_CUSTOM_HEADERS`. Затем войдите в аккаунт или задайте `ANTHROPIC_API_KEY` |
| `it only works with Opus 5.5, Sonnet 5.5 and later models` | Передайте полное имя [поддерживаемой модели](#requirements), доступной вашему аккаунту, например `--model claude-opus-5-5`, или в Microsoft Foundry — имя вашего развёртывания такой модели. Избегайте псевдонимов вроде `sonnet`, которые [выбирают более старые модели у некоторых провайдеров](https://code.claude.com/docs/ru/model-config.md#model-aliases) |
| `it doesn't work in background jobs` | Запускайте на переднем плане, без `--remote-control`. Если причина отображается в разделённой панели участника команды, используйте [внутрипроцессный режим отображения](https://code.claude.com/docs/ru/agent-teams.md#choose-a-display-mode), чтобы запускать участников команды в Code Mode |
| `it needs settings that Claude Code downloads from Anthropic` | [Обновите Claude Code](https://code.claude.com/docs/ru/setup.md#update-claude-code), чтобы выполнить [требование к настройкам телеметрии](#requirements). Чтобы остаться на своей версии, удалите переменную, которая [отключает получение флагов функций](https://code.claude.com/docs/ru/env-vars.md#features-that-need-feature-flag-fetching), например `DISABLE_TELEMETRY` |
| `OpenTelemetry tracing is on` | Удалите `CLAUDE_CODE_ENHANCED_TELEMETRY_BETA`, `ENABLE_ENHANCED_TELEMETRY_BETA` и `ENABLE_BETA_TRACING_DETAILED`, если можете обойтись без [трассировок](https://code.claude.com/docs/ru/monitoring-usage.md#traces-beta) |
| `OpenTelemetry is on` | Чтобы сохранить события и метрики включёнными, [обновите Claude Code](https://code.claude.com/docs/ru/setup.md#update-claude-code) и выполните [требование к настройкам телеметрии](#requirements). Чтобы остаться на своей версии, удалите `CLAUDE_CODE_ENABLE_TELEMETRY` и `ENABLE_BETA_TRACING_DETAILED`, если можете обойтись без [экспорта OpenTelemetry](https://code.claude.com/docs/ru/monitoring-usage.md) |
| `it doesn't yet work with the plugin` | [Обновите Claude Code](https://code.claude.com/docs/ru/setup.md#update-claude-code), чтобы выполнить [требование к модам](#requirements). Чтобы остаться на своей версии, выполните `/plugin` и отключите каждый плагин, который указан в причине. Если плагин включила ваша организация, попросите администратора отключить его |
| `it doesn't yet work with an installed mod` | [Обновите Claude Code](https://code.claude.com/docs/ru/setup.md#update-claude-code), чтобы выполнить [требование к модам](#requirements). Чтобы остаться на своей версии, выполните `/plugin` и отключите каждый установленный вами мод |
| `it can't be used together with agent teams yet` | Чтобы сохранить команды агентов включёнными, [обновите Claude Code](https://code.claude.com/docs/ru/setup.md#update-claude-code) до v2.1.326 или более поздней версии. Чтобы остаться на своей версии, удалите `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS` |
| `this launch's tool options` | Запускайте без `--restricted`, добавьте `REPL` в `--tools` и удалите `REPL` из `--disallowedTools` и ваших правил `deny` |
| `couldn't read your organization's settings or policy` | Запустите заново. Если срок вашего входа через Enterprise Admin Console истёк, выполните `claude auth login` и выберите свою организацию. Если причина не исчезает и ваша сеть блокирует `api.anthropic.com`, попросите администратора разрешить этот хост. Если вы используете облачного провайдера, а не этот вход, можно вместо этого удалить `ANTHROPIC_API_KEY` и выполнить `claude auth logout`, что также удалит сохранённые входы на MCP-серверы и секреты плагинов |
| `couldn't save your answer` | Сделайте `~/.claude.json` доступным для записи |
| `your organization's settings don't allow it` | Спросите администратора об [управляемой настройке](#block-code-mode-for-your-organization) |

Если вы не видите строки о Code Mode, выполните `claude --version`. Если ваша версия старше v2.1.323, обновитесь. Затем убедитесь, что `CLAUDE_CODE_EXPERIMENTAL_CODE_MODE` имеет значение `1` в вашей оболочке или пользовательских настройках, и удалите любое значение `0` оттуда и из любого файла `--settings`.

### Запрос разрешения с обратным отсчётом

В авторежиме, если вы сами одобряете код после [повторных блокировок классификатором](https://code.claude.com/docs/ru/permission-modes.md#when-auto-mode-falls-back), вас могут спрашивать о вызовах инструментов в этом коде и в более раннем коде, который ещё выполняется. То же самое ожидайте в авторежиме, если [правило `ask`](#approve-each-piece-of-code-first) или хук `PreToolUse` для `REPL` требует, чтобы вы одобрили код.

Если IDE не подключена, запрос может показывать обратный отсчёт:

```text theme={null}
Claude Code will automatically block this request in 1:59, to avoid holding up an unattended session
```

Ответьте до окончания отсчёта. В противном случае этот вызов отклоняется, а последующие вызовы, для которых показывался бы обратный отсчёт, отклоняются без запроса. Чтобы снова видеть запросы, отправьте Claude сообщение.

До v2.1.327 вас также могли спрашивать об оставшихся вызовах в выполняющемся коде после того, как Claude запускал новый код, даже если классификатор разрешал новый код. Чтобы видеть меньше таких запросов, [обновите Claude Code](https://code.claude.com/docs/ru/setup.md#update-claude-code) до v2.1.327 или более поздней версии.

### Tool call refused by a hook

Если Claude сообщает об отклонённом вызове инструмента, попросите его привести текст ошибки. Эти ошибки означают, что ваш [хук `PreToolUse`](https://code.claude.com/docs/ru/hooks#pretooluse) не вынес решения:

* **`the hook did not finish`**: ваш хук превысил таймаут или ваш агентный хук завершился без решения. Увеличьте [`timeout`](https://code.claude.com/docs/ru/hooks#common-fields) хука или задайте [`"onFailure": "continue"`](#tool-call-ran-after-a-hook-failed) для хука `command` или `http`. Если агентный хук по-прежнему выдаёт эту ошибку, перенесите проверку в хук `command`. После того как Claude выполнит код, эта ошибка может появляться и при вызовах вне кода
* **`the hook failed`**: ваш хук дал сбой при вызове из кода, например потому что не смог запуститься. Найдите сбой в [отладочном логе](https://code.claude.com/docs/ru/hooks.md#debug-hooks) и исправьте его. Эта ошибка ожидаема в версиях до v2.1.329. В более поздних версиях она может появиться после того, как вы отключите [получение флагов функций](https://code.claude.com/docs/ru/env-vars.md#features-that-need-feature-flag-fetching) во время сессии

### Вызов инструмента выполнился после сбоя хука

Чтобы остановить вызов из кода при сбое его хука `PreToolUse`, используйте хук `command` или `http` и задайте [`"onFailure": "block"`](https://code.claude.com/docs/ru/hooks#block-the-action-when-a-hook-fails). Если этот хук есть в нескольких файлах настроек, задайте ему одинаковое значение `onFailure` в каждом.

В v2.1.329 и более поздних версиях для хуков `command` и `http` ожидайте следующих результатов:

| `onFailure` | Хук превышает таймаут | Хук даёт сбой иначе, например из-за отсутствующего скрипта |
| :- | :- | :- |
| Не задано | Отклоняется | Переходит к проверкам разрешений, [за редкими исключениями](#tool-call-refused-by-a-hook) |
| `"block"` | Отклоняется | Отклоняется |
| `"continue"` | Переходит к проверкам разрешений | Переходит к проверкам разрешений |

### Вывод кода, задержанный хуком

Если вы ожидали вывод кода и видите `UserPromptSubmit operation blocked by hook` в ответе Claude, значит, ваш хук [`UserPromptSubmit`](https://code.claude.com/docs/ru/hooks#userpromptsubmit) получил вывод как промпт и заблокировал его. Если Claude сообщает только причину от хука, попросите его процитировать полученное сообщение.

В v2.1.328 и более поздних версиях хуки `UserPromptSubmit` не получают вывод кода. Чтобы пропустить вывод в более ранней версии, обновите Claude Code или измените хук:

* **Обновление**: если вы полагаетесь на хук для проверки вывода кода, сначала [перенесите проверку в хук `PostToolUse`](#check-code-output-with-a-hook). Затем [обновите Claude Code](https://code.claude.com/docs/ru/setup.md#update-claude-code) до v2.1.328 или более поздней версии
* **Остаться на своей версии**: измените хук так, чтобы он не блокировал, когда `source` в его входных данных равен `poll_event`

## Связанные ресурсы

* [Режимы разрешений](https://code.claude.com/docs/ru/permission-modes.md): сравнение авторежима с режимами, которые запрашивают подтверждение
* [Справочник по хукам](https://code.claude.com/docs/ru/hooks.md): написание хуков `PreToolUse` и `PostToolUse`
* [Управляемые настройки](https://code.claude.com/docs/ru/managed-settings.md): применение единой конфигурации во всей организации
