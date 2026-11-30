> ## Documentation Index
> Fetch the complete documentation index at: https://code.claude.com/docs/llms.txt
> Use this file to discover all available pages before exploring further.

# Устранение неполадок

> Исправьте высокое использование CPU или памяти, зависания, auto-compact thrashing и проблемы поиска в Claude Code, и найдите нужную страницу для других проблем.

Эта страница охватывает проблемы производительности, стабильности и поиска после того, как Claude Code запущен. Для других проблем начните со страницы, которая соответствует тому, где вы застряли:

| Симптом | Перейти к |
| :- | :- |
| `command not found`, ошибка установки, проблемы PATH, `EACCES`, ошибки TLS | [Troubleshoot installation and login](https://code.claude.com/docs/ru/troubleshoot-install.md) |
| Загрузка при обновлении или установке завершается ошибкой `The connection dropped while downloading the update` или `aborted` | [Устранение неполадок установки и входа](https://code.claude.com/docs/ru/troubleshoot-install.md#the-connection-dropped-while-downloading-the-update) |
| Обновление или установка завершается ошибкой `Release verification failed for Claude Code` | [Устранение неполадок установки и входа](https://code.claude.com/docs/ru/troubleshoot-install.md#release-verification-failed) |
| В нижней строке сессии красным отображается `Auto-update failed · Run claude doctor` | [Устранение неполадок установки и входа](https://code.claude.com/docs/ru/troubleshoot-install.md#auto-update-failed) |
| Циклы входа, ошибки OAuth, `403 Forbidden`, "organization disabled", учётные данные Amazon Bedrock, Google Cloud's Agent Platform или Microsoft Foundry | [Troubleshoot installation and login](https://code.claude.com/docs/ru/troubleshoot-install.md#login-and-authentication) |
| Параметры не применяются, hooks не срабатывают, MCP servers не загружаются | [Debug your configuration](https://code.claude.com/docs/ru/debug-your-config.md) |
| Сеанс запущен в режиме auto, или Claude редактирует файлы и выполняет команды без запроса | [Which mode a session starts in](https://code.claude.com/docs/ru/permission-modes.md#which-mode-a-session-starts-in) |
| После обновления Claude Code или Agent SDK вызовы инструментов отклоняются в `claude -p` или в запусках SDK, которые не передают `--permission-mode`, `permissionMode` или `permission_mode` | [Вызовы инструментов отклоняются в `claude -p` и запусках Agent SDK](https://code.claude.com/docs/ru/permission-modes#which-mode-a-non-interactive-run-starts-in) |
| `API Error: 5xx`, `529 Overloaded`, `429`, ошибки валидации запроса | [Error reference](https://code.claude.com/docs/ru/errors.md) |
| `model not found` или `you may not have access to it` | [Error reference](https://code.claude.com/docs/ru/errors.md#theres-an-issue-with-the-selected-model) |
| Команда, которую выполняет Claude, завершается ошибкой `Disk full:`, `Disk quota used up:`, `Nearly out of inodes:`, `The command was not started:`, `Your disk quota is full`, `is full (ENOSPC)` или `Command output was lost` | [Справочник по ошибкам](https://code.claude.com/docs/ru/errors.md#disk-quota-or-temp-filesystem-is-full) |
| Расширение VS Code не подключается или не обнаруживает Claude | [VS Code integration](https://code.claude.com/docs/ru/vs-code.md#fix-common-issues) |
| `Claude Code process exited with code 1` в VS Code или приложении SDK | [Error reference](https://code.claude.com/docs/ru/errors.md#claude-code-process-exited-with-code-n) |
| Плагин JetBrains или IDE не обнаружена | [JetBrains integration](https://code.claude.com/docs/ru/jetbrains.md#troubleshooting) |
| Высокое использование CPU или памяти, медленные ответы, зависания, поиск не находит файлы | [Performance and stability](#performance-and-stability) ниже |

Если вы не уверены, какой применяется, запустите `/doctor` внутри Claude Code для автоматической проверки вашей установки, параметров, расширений и использования контекста; он предлагает исправления, которые может применить после вашего подтверждения. Если `claude` вообще не запускается, запустите `claude doctor` из вашей оболочки вместо этого. Запустите `/mcp` для проверки статуса MCP server.

## Производительность и стабильность

Эти разделы охватывают проблемы, связанные с использованием ресурсов, отзывчивостью и поведением поиска.

### Высокое использование CPU или памяти

Claude Code разработан для работы с большинством сред разработки, но может потреблять значительные ресурсы при обработке больших кодовых баз. Если вы испытываете проблемы с производительностью:

1. Используйте `/compact` регулярно, чтобы уменьшить размер контекста. Если он возвращает `Not enough messages to compact.`, разговор имеет слишком мало ходов для суммирования; это может произойти даже при полном контексте, когда одна большая вставка его заполнила
2. Закройте и перезагрузите Claude Code между основными задачами
3. Рассмотрите добавление больших директорий сборки в ваш файл `.gitignore`
4. Перезапустите с помощью [`claude --safe-mode`](https://code.claude.com/docs/ru/cli-reference#cli-flags), чтобы проверить, не является ли источником плагин, MCP-сервер или хук. Если использование снизится, см. [Отладка конфигурации](https://code.claude.com/docs/ru/debug-your-config.md#test-against-a-clean-configuration), чтобы найти, какой именно

Если использование памяти в куче сеанса превышает 2.5GB, появляется критическое предупреждение об использовании памяти. Чтобы освободить память, перезагрузите Claude Code и запустите [`claude --continue`](https://code.claude.com/docs/ru/cli-reference#cli-flags), чтобы возобновить разговор в новом процессе.

Вне [полноэкранного рендеринга](https://code.claude.com/docs/ru/fullscreen.md) запуск `/compact` также освобождает память. Предупреждение исчезает, как только использование памяти упадёт ниже 2.5GB.

Если использование памяти остаётся высоким после этих шагов, запустите `/heapdump`, чтобы записать два файла на `~/Desktop`: снимок кучи JavaScript с именем `<session-id>.heapsnapshot` и разбор памяти с именем `<session-id>-diagnostics.json`. Claude Code [скрывает команду из меню команд](https://code.claude.com/docs/ru/commands.md#how-the-command-menu-matches-what-you-type); введите её полностью. На Linux без папки Desktop файлы записываются в вашу домашнюю директорию.

> [!WARNING]
>
> Файл `.heapsnapshot` содержит каждую строку в процессе, включая вашу полную беседу и учётные данные. Не прикрепляйте его к публичной проблеме и не делитесь им.

Команда также выводит сводку в разговор, показывая общую память процесса, сколько её находится в куче JS и сколько находится вне кучи. Сводка также перечисляет любые индикаторы утечек, такие как высокий темп роста памяти или необычно высокое количество открытых дескрипторов. Сводка указывает, находится ли большая часть памяти в куче JS, которую захватывает снимок, или в нативной памяти, которую он не захватывает.

Сделайте одно из двух с выводом:

* **Сообщите об этом**: откройте [GitHub issue](https://github.com/anthropics/claude-code/issues) и прикрепите только файл `-diagnostics.json`, который содержит статистику, лежащую в основе выведённой сводки, и не содержит содержимого разговора или учётных данных
* **Исследуйте это сами**: если сводка говорит, что большая часть памяти находится в куче JS, откройте файл `.heapsnapshot` в Chrome DevTools в разделе Memory → Load и отсортируйте по retained size, чтобы увидеть, что удерживает память

Если сводка говорит, что большая часть памяти находится в нативной памяти, снимок не может её показать; включите индикаторы утечек сводки в ваш отчёт вместо этого.

### Большие таблицы обрезаются в терминале

Таблица Markdown с более чем 200 строками отображает первые 200 строк, за которыми следует строка `… N more rows not shown`. Отображение ограничено только визуально: полная таблица остаётся в разговоре, и [`/copy`](https://code.claude.com/docs/ru/commands) копирует каждую строку. Для таблицы, которая слишком велика для чтения в терминале, попросите Claude записать её в файл вместо этого. До версии v2.1.208 Claude Code отображал каждую строку, поэтому возобновление сеанса, содержащего очень большую таблицу, могло зависнуть при её повторном отображении.

### Автоматическое сжатие останавливается с ошибкой thrashing

Если вы видите `Autocompact is thrashing: the context refilled to the limit...`, автоматическое сжатие прошло успешно, но файл или вывод инструмента немедленно заполнили окно контекста несколько раз подряд. Claude Code останавливает повторные попытки, чтобы избежать траты вызовов API на цикл, который не делает прогресс.

Чтобы восстановиться:

1. Попросите Claude прочитать большой файл в меньших фрагментах, таких как конкретный диапазон строк или функция, вместо всего файла
2. Запустите `/compact` с фокусом, который удаляет большой вывод, например `/compact keep only the plan and the diff`
3. Переместите работу с большим файлом на [subagent](https://code.claude.com/docs/ru/sub-agents.md), чтобы она работала в отдельном окне контекста
4. Запустите `/clear`, если более ранний разговор больше не нужен

Если ошибка возвращается после `/clear`, запустите [`/context`](https://code.claude.com/docs/ru/debug-your-config) и сравните строку `Messages` со строками над ней:

* **`Messages` — самая большая строка**: файл или вывод инструмента в новом диалоге снова заполняет окно, поэтому ещё раз выполните шаги с 1 по 3
* **Остальные строки вместе больше**: то, что загружается при запуске сессии, оставляет слишком мало места для работы, поэтому [сократите то, что загружается при запуске](https://code.claude.com/docs/ru/errors.md#prompt-is-too-long)

### Команда зависает или не отвечает

Если Claude Code кажется неотзывчивым:

1. Нажмите Ctrl+C, чтобы попытаться отменить текущую операцию
2. Если неотзывчив, вам может потребоваться закрыть терминал и перезагрузить

Запустите `claude --resume` в том же каталоге, чтобы продолжить сессию.

### Искажённый или повреждённый текст во встроенном терминале редактора

Если символы отображаются как прямоугольники, размазанные линии или неправильные глифы при запуске Claude Code в интегрированном терминале VS Code, Cursor или Devin Desktop, причиной, вероятно, является GPU-рендерер терминала. Запустите `/terminal-setup` внутри Claude Code, чтобы установить `terminal.integrated.gpuAcceleration` на `"off"`, или установите это вручную в настройках вашего редактора и перезагрузите окно. Смотрите [Terminal configuration](https://code.claude.com/docs/ru/terminal-config.md) для других настроек, которые записывает `/terminal-setup`.

### Лишние символы `>0q` при запуске или `>4m` после выхода

Эти символы, которые выводят терминалы, построенные на библиотеке VTE старше 0.53, — окончания двух управляющих последовательностей Claude Code. Чтобы избавиться от этого текста, [обновите Claude Code](https://code.claude.com/docs/ru/setup.md#update-claude-code) до v2.1.301 или новее: эта версия пропускает обе последовательности, когда распознаёт такой терминал.

Если текст остаётся, выведите версию VTE из оболочки терминала:

```bash theme={null}
echo $VTE_VERSION
```

В терминале на основе VTE результат ниже `5300` означает библиотеку старше 0.53: обновите или замените терминал, чтобы получить VTE 0.53 или новее. В противном случае см. [Get more help](#get-more-help).

### Колесо мыши прокручивает по одной строке в полноэкранном рендеринге

При [полноэкранном отображении](https://code.claude.com/docs/ru/fullscreen.md) Claude Code прокручивает сам разговор, а не оставляет это вашему терминалу. Если каждый поворот колеса перемещает меньше строк, чем вы хотите, запустите `/scroll-speed`, чтобы увеличить количество строк на один поворот и сохранить это, или установите переменную окружения `CLAUDE_CODE_SCROLL_SPEED`, кроме как в терминале IDE JetBrains, где Claude Code применяет собственную обработку прокрутки и ни один из них не вступает в силу. Смотрите [Mouse wheel scrolling](https://code.claude.com/docs/ru/fullscreen.md#mouse-wheel-scrolling) для значений, которые каждый принимает.

Чтобы двигаться быстрее без изменения скорости, нажмите `PgUp` и `PgDn`, чтобы прокручивать половину экрана за раз. Чтобы вернуть прокрутку вашему собственному буферу обратного хода терминала, запустите `/tui default`, чтобы переключиться на классический рендерер.

### Команды буфера обмена, такие как `pbcopy`, не работают внутри sandbox

Когда [sandboxing](https://code.claude.com/docs/ru/sandboxing.md) включён, утилиты буфера обмена, такие как `pbcopy`, `xclip` и `wl-copy`, могут не достичь системного буфера обмена из внутри изолированной команды Bash, оставляя ваш буфер обмена неизменённым после того, как Claude передаёт текст в них.

Чтобы поместить вывод Claude в ваш буфер обмена, попросите Claude вывести содержимое в его ответе, затем запустите [`/copy`](https://code.claude.com/docs/ru/commands). `/copy` записывает в буфер обмена из самого процесса Claude Code, а не из изолированной команды, поэтому sandboxing не блокирует это. Он может копировать один блок кода вместо всего ответа, и он также записывает то, что он скопировал, в файл и выводит путь, что даёт вам резервный вариант, когда запись в буфер обмена не достигает вашего терминала, например через SSH.

Когда Claude передаёт текст в один из этих инструментов, добавление `pbcopy *`, `wl-copy *` или `xclip *` в [`excludedCommands`](https://code.claude.com/docs/ru/settings-reference#sandbox-excludedcommands) не выводит этот вызов из sandbox самостоятельно.

### Скопированный текст не достигает вашего локального буфера обмена через SSH

Когда Claude Code работает на удалённой машине через SSH, он не может запустить инструмент буфера обмена на вашей локальной машине. Вне tmux, когда вы выделяете текст в [полноэкранном рендеринге](https://code.claude.com/docs/ru/fullscreen.md) или запускаете `/copy`, Claude Code вместо этого отправляет текст в ваш терминал как escape-последовательность OSC 52. Ваш терминал решает, помещать ли его в буфер обмена.

Некоторые терминалы не реагируют на OSC 52. iTerm2 игнорирует её, пока вы не включите **Settings > General > Selection > Applications in terminal may access clipboard**, а macOS Terminal.app её не поддерживает. Ни сообщение `/copy`, ни уведомление `sent N chars via OSC 52` не подтверждают, что текст дошёл.

Чтобы получить текст без OSC 52:

* Удерживайте клавишу собственного выбора вашего терминала, пока вы перетаскиваете, затем копируйте с помощью обычного сочетания клавиш вашего терминала, такого как `Cmd+C`. Клавиша — это `Fn` в Terminal.app и `Option` в iTerm2. [Keep native text selection](https://code.claude.com/docs/ru/fullscreen.md#keep-native-text-selection) перечисляет её для других терминалов.
* Установите [`CLAUDE_CODE_DISABLE_MOUSE=1`](https://code.claude.com/docs/ru/env-vars) на удалённой машине, чтобы ваш терминал обрабатывал выбор для всего сеанса.

### Проблемы с поиском и обнаружением

Если инструмент Search, упоминания `@file`, пользовательские агенты или пользовательские skills не находят файлы, встроенный двоичный файл `ripgrep` может не работать на вашей системе. Установите пакет `ripgrep` вашей платформы и скажите Claude Code использовать его вместо этого:

> [tab] macOS
>
> ```bash theme={null}
> brew install ripgrep
> ```

> [tab] Ubuntu/Debian
>
> ```bash theme={null}
> sudo apt install ripgrep
> ```

> [tab] Alpine
>
> ```bash theme={null}
> apk add ripgrep
> ```
>
> `ripgrep` находится в репозитории community Alpine.

> [tab] Arch
>
> ```bash theme={null}
> pacman -S ripgrep
> ```

> [tab] Windows
>
> ```powershell theme={null}
> winget install BurntSushi.ripgrep.MSVC
> ```

Затем установите `USE_BUILTIN_RIPGREP` на `0`, либо в вашем [окружении](https://code.claude.com/docs/ru/env-vars.md), либо в блоке `env` вашего [`settings.json`](https://code.claude.com/docs/ru/settings-reference#all-settings):

```json theme={null}
{
  "env": {
    "USE_BUILTIN_RIPGREP": "0"
  }
}
```

Чтобы подтвердить, что переключение вступило в силу, запустите `claude doctor` в вашем терминале и проверьте, что строка Search показывает путь вашего системного ripgrep вместо `OK (bundled)`.

### Медленные или неполные результаты поиска в WSL

Снижение производительности чтения диска при [работе с файловыми системами на WSL](https://learn.microsoft.com/en-us/windows/wsl/filesystems) может привести к меньшему количеству совпадений, чем ожидается, при использовании Claude Code на WSL.

> [!NOTE]
>
> `claude doctor` показывает Search как OK в этом случае.

**Решения:**

1. **Отправляйте более конкретные поиски**: уменьшите количество файлов, которые ищутся, указав директории или типы файлов: "Search for JWT validation logic in the auth-service package" или "Find use of md5 hash in JS files".

2. **Переместите проект на файловую систему Linux**: если возможно, убедитесь, что ваш проект находится на файловой системе Linux (`/home/`) вместо файловой системы Windows (`/mnt/c/`).

3. **Используйте нативный Windows вместо этого**: рассмотрите запуск Claude Code нативно на Windows вместо WSL для лучшей производительности файловой системы.

## Получить дополнительную помощь

Если вы испытываете проблемы, не охватываемые здесь:

1. Запустите `/doctor` для проверки установки и `/mcp` для проверки статуса MCP сервера
2. Используйте команду `/feedback` в Claude Code, чтобы сообщить о проблемах непосредственно в Anthropic
3. Проверьте [репозиторий GitHub](https://github.com/anthropics/claude-code) на известные проблемы
4. Спросите Claude напрямую о его возможностях и функциях. Claude имеет встроенный доступ к своей документации.

По вопросам учётной записи, выставления счетов или подписки обратитесь в службу поддержки Anthropic: войдите на [claude.ai](https://claude.ai) (пользователи Console: [platform.claude.com](https://platform.claude.com)), нажмите на ваши инициалы в нижнем левом углу и выберите **Получить помощь**. См. [Как получить поддержку](https://support.claude.com/en/articles/9015913-how-to-get-support) для полного процесса, включая информацию о том, кто может связаться с представителем поддержки на каждом плане.
