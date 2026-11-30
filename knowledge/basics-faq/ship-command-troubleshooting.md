> ## Documentation Index
> Fetch the complete documentation index at: https://code.claude.com/docs/llms.txt
> Use this file to discover all available pages before exploring further.

# Устранение неполадок /ship и /steward

> Найдите сообщение или симптом от `/ship` или `/steward`: отсутствующая команда, ничего не закоммичено и не отправлено, наблюдение, которое не запустилось, или наблюдение, которое остановилось.

[`/ship`](https://code.claude.com/docs/ru/ship-command) — это команда Claude Code, которая открывает pull request на GitHub для вашего изменения и просит Claude проверить его. Затем Claude продолжает работать над pull request из вашей сессии. Эта продолжающаяся работа называется наблюдением. `/steward` запускает наблюдение за уже открытым pull request.

Найдите то, что произошло, в первом столбце или выполните поиск по словам из сообщения, которое вывел Claude Code:

| Что произошло | Перейти к разделу |
| :- | :- |
| `/ship` отсутствует в меню `/`, или Claude Code не распознаёт эту команду | [/ship недоступна в вашей сессии](#%2Fship-isn’t-available-in-your-session) |
| Вы ввели команду, и она вывела сообщение, не запустившись | [/ship или /steward вывела сообщение и не запустилась](#%2Fship-or-%2Fsteward-printed-a-message-and-didn’t-start) |
| Команда выполнилась, но ничего не было закоммичено или отправлено | [/ship ничего не закоммитила и не отправила](#%2Fship-committed-or-pushed-nothing) |
| Pull request открыт, но Claude не продолжает работу над ним | [Наблюдение не запустилось](#no-watch-started) |
| Claude продолжал работу, но остановился | [Наблюдение остановилось](#a-watch-stopped) |
| Во время продолжения работы Claude появилось сообщение | [Сообщения во время наблюдения](#messages-during-a-watch) |
| Pull request не такой, как вы ожидали | [Неожиданные результаты в pull request](#pull-request-results-that-you-didn’t-expect) |
| Пользовательская команда `/ship` или `/steward` перестала работать | [Пользовательская команда /ship или /steward перестала загружаться](#a-custom-%2Fship-or-%2Fsteward-command-stopped-loading) |

## /ship или /steward отсутствует или не запускается

Начните здесь, если команда не предлагается или выводит сообщение.

### /ship недоступна в вашей сессии

`/ship` отсутствует в меню `/`, при её вводе запускается `/code-review`, или вы видите `Unknown command: /ship`. В облачных сессиях нет `/ship`.

На своём компьютере выполните следующие действия:

1. Выполните `claude update` в оболочке, затем выйдите и снова запустите `claude`.
2. Если `/ship` по-прежнему отсутствует, выйдите и запустите `claude` ещё раз, поскольку новой функции [может потребоваться второй запуск](https://code.claude.com/docs/ru/env-vars.md#first-session-after-an-install-or-upgrade), чтобы появиться.
3. Выполните `/status` в промпте Claude Code. Его строка `Setting sources` перечисляет загруженные настройки. В каждом из них, который является вашим собственным [файлом настроек](https://code.claude.com/docs/ru/settings.md#find-or-create-your-settings-files), удалите [`disableBundledSkills`](https://code.claude.com/docs/ru/settings-reference#disablebundledskills) и любую запись `ship-local` в [`skillOverrides`](https://code.claude.com/docs/ru/skills#override-skill-visibility-from-settings). Чтобы изменить управляемые настройки, обратитесь к администратору.
4. Проверьте, [пропускает ли ваша сессия получение флагов функций](https://code.claude.com/docs/ru/env-vars.md#features-that-need-feature-flag-fetching). При использовании стороннего провайдера или в сессии через шлюз Claude apps для `/ship` требуется Claude Code v2.1.331 или новее. В любой другой сессии удалите все переменные, отключающие получение флагов, например `DISABLE_TELEMETRY`.
5. Проверьте, задана ли [`CLAUDE_CODE_DISABLE_SHIP`](https://code.claude.com/docs/ru/env-vars#variables) в вашей оболочке или в `env` в файле настроек. Удалите её, затем выйдите и снова запустите `claude`. Для этой переменной требуется Claude Code v2.1.331 или новее.

### Запись skillOverrides отключает /ship или /steward

`Skill "ship-local" is disabled via skillOverrides` или такое же сообщение для `steward` означает, что запись [`skillOverrides`](https://code.claude.com/docs/ru/skills#override-skill-visibility-from-settings) в ваших настройках отключает команду. Удалите эту запись. Чтобы изменить запись в управляемых настройках, обратитесь к администратору.

### /ship или /steward вывела сообщение и не запустилась

Найдите начальные слова сообщения:

| Сообщение | Что делать |
| :- | :- |
| `This session was started by another session` | Запустите команду в сессии, которую вы запустили сами |
| `Usage: /ship` или `Usage: /steward` | Сверьте то, что вы ввели, с [аргументами](https://code.claude.com/docs/ru/ship-command.md#arguments-for-%2Fship-and-%2Fsteward) |
| `Nothing started. /ship starts only from a line that you type` или то же для `/steward` | Введите команду самостоятельно в промпте Claude Code. Она не запускается из `claude -p` или из программы |
| `Nothing started. This line counts only if you type it yourself` | Вы приняли [предложение промпта](https://code.claude.com/docs/ru/interactive-mode.md#prompt-suggestions). Введите команду самостоятельно в промпте Claude Code |
| `Nothing started. Claude Code's built-in /ship is turned off while` или то же для `/steward` | Удалите переменную, указанную в сообщении, например `CLAUDE_CODE_DISABLE_SHIP`, затем снова запустите Claude Code |
| `Nothing started. Claude Code's built-in /ship doesn't start in this kind of session` или то же для `/steward` | Вы ввели её, например, в `claude -p`. Запустите `claude` в терминале и введите команду там |
| `Nothing started. /ship is a command built into Claude Code` или то же для `/steward` | У другой команды, например команды плагина, такое же имя. Чтобы запустить встроенную команду, введите ту же строку ещё раз. Чтобы запустить другую, следуйте сообщению, в котором указано её имя или где её найти |
| `/ship didn't start:` или `/steward didn't start:` | Остальная часть сообщения указывает, что нужно проверить. Например, в режиме планирования нажмите `Shift+Tab`, чтобы выйти из режима планирования, затем снова выполните команду |
| `/ship is turned off right now` или то же для `/steward` | Если сообщение предлагает выполнить `/login`, сделайте это в промпте Claude Code, затем снова выполните команду. В противном случае одна из причин — переменная `CLAUDE_CODE_DISABLE_SHIP` была задана после начала сессии, например в `env` в файле настроек. Удалите её, выйдите и снова запустите `claude`, затем выполните команду |
| `/ship can't start from a queued message` или `/steward can't start from a queued message` | Дождитесь, пока Claude закончит, затем выполните команду снова |

### GitHub CLI не готов

`/ship` и `/steward` обращаются к GitHub через GitHub CLI, `gh`:

| Сообщение | Что делать |
| :- | :- |
| `GitHub CLI (gh) isn't installed` или `GitHub CLI (gh) isn't signed in` | Установите его, выполните `gh auth login` в оболочке, затем снова выполните команду |
| `gh couldn't tell me about a pull request here` | Слова в скобках указывают, что не удалось. Чтобы увидеть собственную ошибку `gh`, выполните `gh pr view` в оболочке. Одна из причин — ни один из удалённых репозиториев вашей рабочей копии не находится на хосте GitHub, в который выполнен вход в `gh`. Для GitHub Enterprise выполните `gh auth login --hostname HOST` в оболочке |
| `I can't watch the branch with git alone` | Ни один из удалённых репозиториев вашей рабочей копии не находится на хосте GitHub, в который выполнен вход в `gh`. Для GitHub Enterprise выполните `gh auth login --hostname HOST` в оболочке, затем снова выполните команду. На другом хосте слова после двоеточия указывают, что нужно исправить, например сначала отправить ветку. См. [Наблюдение за веткой на другом хосте](https://code.claude.com/docs/ru/ship-command.md#watch-a-branch-on-another-host) |

## /ship ничего не закоммитила и не отправила

В некоторых случаях `/ship` оставляет коммит или push вам и объясняет причину. Её сообщение может начинаться с `Nothing committed or pushed`, `Nothing pushed`, `I didn't push anything`, `There is no pull request to watch` или `This branch has no open pull request`. На хостинге, отличном от GitHub, `/ship` не делает коммит и push при запуске, поэтому см. раздел [Наблюдение за веткой на другом хостинге](https://code.claude.com/docs/ru/ship-command.md#watch-a-branch-on-another-host).

Найдите свой случай, выполните действие из его строки, затем снова выполните `/ship`. В этих случаях, если ничего не отправлено и у ветки нет pull request, Claude проверяет ваше изменение и [наблюдение не запускается](#no-watch-started).

### Публичные репозитории и файлы, которые /ship не коммитит

Перед коммитом `/ship` проверяет репозиторий и имя каждого изменённого файла:

| Случай | Что делать |
| :- | :- |
| `For a public repository /ship doesn't commit anything for you` | Сделайте коммит своей работы самостоятельно в ветке, отличной от ветки по умолчанию |
| `By its name, this file may hold secrets` или `By their names, these files may hold secrets` для изменённого файла, например `.env` или `password.txt` | Если в нём нет секретов, сделайте коммит своей работы самостоятельно в ветке, отличной от ветки по умолчанию. В противном случае отложите его, например с помощью `git stash push -u -- <file>` в оболочке |
| Сообщение называет пустые файлы, которые вы не создавали, например `.bashrc` или `.gitconfig` | В Linux и WSL2 [песочница](https://code.claude.com/docs/ru/sandboxing.md) держит пустые файлы в вашей рабочей копии, пока выполняется команда в песочнице. Песочнице они нужны до завершения команды, поэтому не откладывайте, не коммитьте и не удаляйте их до этого момента. Остановите команду, например из [`/tasks`](https://code.claude.com/docs/ru/commands#all-commands), или дождитесь её завершения, и песочница удалит их. Если они остаются, когда ни одна команда в песочнице не выполняется, [удалите оставшиеся файлы](https://code.claude.com/docs/ru/errors.md#stale-sandbox-mask-files-left-by-a-killed-session) |
| Вы изменили файл, который настраивает git, CI или агента для написания кода, например `.gitignore`, `CLAUDE.md` или что-либо в `.github/` | Сделайте коммит своей работы самостоятельно в ветке, отличной от ветки по умолчанию |

### Ветки, в которые /ship не может сделать коммит или push

`/ship` нужна ветка, в которую она может сделать коммит и push:

| Случай | Что делать |
| :- | :- |
| `there is nothing here to open one for`: у вас нет незакоммиченных изменений, и каждый коммит в ветке уже есть в ветке по умолчанию либо их слияние ничего бы там не изменило | Внесите изменение или переключитесь на ветку, в которой находится ваша работа |
| `you're on the default branch, which /ship never pushes` | Перенесите коммиты в новую ветку, например с помощью `git switch -c <branch>` в оболочке |
| Вы находитесь в состоянии detached HEAD или посреди rebase | Переключитесь на ветку или завершите rebase |

### Правила запрета, которые запрещают коммит или push

[Правило запрета](https://code.claude.com/docs/ru/permissions.md#manage-permissions), например `Bash(git push *)`, может запрещать коммит, push или открытие pull request. Если тот, кто задал правило, согласен, выполните эти действия самостоятельно.

Наблюдению также нужны `git commit` и `git push`. Если правило запрещает одну из этих команд, [добейтесь его удаления](#a-tool-rule-or-hook-blocks-a-watch), прежде чем снова выполнять `/ship`.

### Ваш pull request уже открыт

Такие сообщения означают, что `/ship` не включила более новую работу в ваш открытый pull request:

| Сообщение | Что это означает | Что делать |
| :- | :- | :- |
| `/ship didn't commit your uncommitted work` | К этому приводят, например, публичный репозиторий, включённое автослияние и незавершённое слияние или cherry-pick. Если [наблюдение не может запуститься](#no-watch-started), проверка охватывает вашу незакоммиченную работу. В противном случае проверка её не охватывает, а ваши неотправленные коммиты [могут уйти со следующим push от Claude](https://code.claude.com/docs/ru/ship-command.md#keep-working-while-a-watch-runs) | Если в сообщении указана строка `git push`, сделайте коммит работы самостоятельно, затем выполните эту строку. В противном случае снова выполните `/ship`, когда об этом скажет сообщение |
| `Nothing pushed` или `Nothing committed or pushed` с предложением о ваших неотправленных коммитах | `/ship` придержала эти коммиты. Ни проверка, ни наблюдение не запускаются, а выполняющееся наблюдение за этим pull request завершается. Одна из причин — файл в них с именем вроде `password.txt` | Если коммиты нужно отправить, выполните строку `git push` из сообщения. Если нет, уберите файл из каждого неотправленного коммита. Затем снова выполните `/ship` |

До v2.1.331 `/ship` не выводит ни одно из этих сообщений. Она не коммитит вашу незакоммиченную работу, если pull request уже открыт, поэтому сделайте коммит сами, затем отправьте его, например с помощью `git push origin <branch>` в оболочке. Она не придерживает ваши неотправленные коммиты, которые [могут уйти со следующим push от Claude](https://code.claude.com/docs/ru/ship-command.md#keep-working-while-a-watch-runs).

### GitHub Enterprise и форки

`/ship` не открывает pull request в GitHub Enterprise или из форка. Отправьте ветку и откройте pull request самостоятельно, затем выполните `/ship`. При работе из форка в рабочей копии также должен быть удалённый репозиторий для репозитория, в который направляется pull request, иначе наблюдение не запустится.

## Наблюдение не запустилось

Наблюдение — это продолжающаяся работа Claude над вашим pull request, которая начинается после проверки `/ship` или когда вы вводите `/steward`. В некоторых случаях наблюдение не запускается, и Claude объясняет причину. Его сообщение может содержать `/steward didn't start.`, `I can't watch` или `is running on pull request`.

Устраните причину, затем введите `/steward`, чтобы запустить наблюдение без повторной проверки. На хостинге, отличном от GitHub, добавьте базу, если вы её указывали, например `/steward origin/main`. Если у ветки на GitHub всё ещё нет pull request, введите `/ship`.

### Ваш pull request или ветка не готовы к наблюдению

Сначала проверьте pull request и вашу рабочую копию:

| Причина | Что делать |
| :- | :- |
| На GitHub у ветки нет pull request, а `/steward` его не открывает | См. [/ship ничего не закоммитила и не отправила](#%2Fship-committed-or-pushed-nothing) |
| Ветка pull request не извлечена в этой сессии | Переключитесь на неё |
| У pull request есть одна из меток [PR Steward](https://code.claude.com/docs/ru/pr-steward.md), например `claude-pr-steward-watching` | Чтобы взять работу на себя, удалите метку и выполните pull ветки, как сказано в сообщении Claude |

### Настройка сессии блокирует наблюдение

Некоторые настройки сессии не позволяют наблюдению запуститься:

| Причина | Что делать |
| :- | :- |
| Сессия находится в режиме `bypassPermissions` | Нажмите `Shift+Tab`, чтобы переключиться на режим разрешений, отличный от режима планирования |
| Включён [Remote Control](https://code.claude.com/docs/ru/remote-control.md) | Выполните `/rc`, затем выберите **Disconnect this session** |
| `this session runs in the background` | Откройте новый терминал в рабочей копии, где находится ветка, запустите `claude` и введите там `/steward` |
| Сообщение о записи `on your PATH`, например `entry 2 of 9 on your PATH is empty (a stray colon)` | Удалите эту запись из `PATH` или укажите её как полный путь в профиле вашей оболочки и в любом блоке `env` ваших настроек Claude Code, который задаёт `PATH`. Закройте Claude Code, снова запустите его из нового терминала, затем введите `/steward` |
| `your PATH has a relative or empty entry` | До v2.1.331 `/ship` без номера pull request проверяет ваше изменение и не делает коммит, push и не ищет pull request. Удалите пустую или относительную запись из `PATH`, например завершающий `:` или `;` в Windows. Снова запустите `claude`, затем выполните `/ship` |
| Ваш `PATH` содержит папку внутри рабочей копии. Это происходит, например, когда вы активируете виртуальное окружение Python, находящееся в рабочей копии, или запускаете `claude` через `npx` или скрипт пакета | Чтобы запустить сессию без этой папки, выполните `deactivate` в оболочке, если вы используете виртуальное окружение, затем запустите `claude` напрямую |

### Инструмент, правило или хук блокирует наблюдение

Наблюдению за pull request на GitHub нужны `gh`, `git commit` и `git push`, и оно не запускается там, где хук проекта мог бы одобрять команды:

| Причина | Что делать |
| :- | :- |
| `gh` не установлен или в него не выполнен вход | См. [GitHub CLI не готов](#the-github-cli-isn’t-ready) |
| `this gh is too old for a watch` | Обновите GitHub CLI до версии 2.63 или новее, затем введите `/steward` |
| Правило запрета запрещает команду, нужную наблюдению, например `git push` | Сообщение Claude называет команду и настройки, в которых находится правило. Если тот, кто его задал, согласен, удалите его там. Чтобы изменить правило в управляемых настройках, обратитесь к администратору |
| Проект задаёт хук, который может одобрять команды, например [хук](https://code.claude.com/docs/ru/hooks.md) `PreToolUse` или `PermissionRequest` для shell-команд в `.claude/settings.json` рабочей копии | Сообщение называет файл и указывает, что изменить |

### Случаи, когда наблюдение не может запуститься

В этих случаях `/ship` всё равно может проверить ваше изменение:

* Вы работаете в нативной Windows
* На GitHub pull request открыл кто-то другой
* На GitHub вы не можете выполнять push в репозиторий, в который направляется pull request, и другой человек оставил комментарий или отзыв. Если это происходит во время работы наблюдения, наблюдение завершается

## Наблюдение остановилось

Наблюдение — это продолжающаяся работа Claude над вашим pull request, которая начинается после проверки `/ship` или когда вы вводите `/steward`. После его завершения найдите строку, начинающуюся с `Stopped watching`, в которой указана причина.

Чтобы снова запустить наблюдение, введите команду, указанную в этой строке, если она указана. Чтобы проверить, выполняется ли ещё наблюдение, введите [`/tasks`](https://code.claude.com/docs/ru/ship-command#check-whether-a-watch-is-running) в промпте Claude Code, пока Claude простаивает.

Найдите слова, следующие за «because» в этой строке:

| Причина | Что произошло |
| :- | :- |
| `the watch was cancelled` или `its check-in was cancelled` | Вы нажали `Esc` или `Ctrl+C` в промпте или во время работы Claude либо остановили задачу в `/tasks`. В сообщениях Claude его работа над pull request называется check-in. Нажатие `Esc`, закрывающее список `/tasks`, оставляет наблюдение работающим |
| `the watch couldn't go on` | Ответ Claude может указать причину. Одна из причин — ветка pull request больше не извлечена. Переключитесь на неё в папке, где вы начали, затем снова запустите наблюдение |
| `a watch doesn't carry over when a session is resumed` | Процесс, в котором выполнялось наблюдение, завершился, например потому что вы закрыли терминал. Выполнение `claude --continue` в оболочке восстанавливает диалог без наблюдения |
| `you moved to another session` | Это могут сделать `/clear`, `/resume` или `/branch` |
| `another loop took its place` или `its check-ins were replaced` | Вы запустили `/loop` |
| `your new command took over this session` | Вы снова выполнили `/ship` или `/steward` |
| `a deny rule now blocks a command that the watch runs` или `a deny rule now forbids a command that the watch runs` | Введите `/permissions` в промпте Claude Code, чтобы увидеть правило. См. [Инструмент, правило или хук блокирует наблюдение](#a-tool-rule-or-hook-blocks-a-watch) |
| `the watch reached its time limit` | Прошло около семи дней |
| `the watch stalled` или `no next check-in was set` | Это может произойти из-за отклонённого запроса разрешения, ошибки или лимита использования |
| `this session is in plan mode` | Нажмите `Shift+Tab`, чтобы выйти из режима планирования, затем введите команду, указанную в этой строке |
| `this session runs in the background` | Откройте новый терминал в рабочей копии, содержащей ветку, выполните `claude` и введите команду, указанную в этой строке |
| `you asked` | Вы ввели `/ship stop` или `/steward stop` |
| `a file that gh, git, or /steward relies on changed` | См. [Изменился файл, от которого зависит наблюдение](#a-file-that-the-watch-relies-on-changed) |
| `a file that git or /steward relies on changed` | То же сообщение для [наблюдения на другом хосте](https://code.claude.com/docs/ru/ship-command.md#watch-a-branch-on-another-host). См. [Изменился файл, от которого зависит наблюдение](#a-file-that-the-watch-relies-on-changed) |

Если в строке указаны две формулировки, вторая — та, что использовалась до v2.1.331.

`Nothing to stop. This session isn't watching a pull request` или `No pull request is being watched in this session` означает, что вы ввели `/ship stop` или `/steward stop`, а наблюдение не выполнялось. Прокрутите вверх, чтобы найти строку `Stopped watching`.

### Изменился файл, от которого зависит наблюдение

Наблюдение завершается, когда что-то изменяет файл, от которого зависят `gh`, `git` или `/steward`. К таким файлам относятся:

* **Настройки Git**: их изменяют `git push -u`, `git branch -u` и `git remote add`. Редактор, например VS Code, также может добавить настройку в `.git/config`, когда открывает репозиторий или когда вы возвращаетесь к нему
* **`.claude/settings.local.json`**: Claude Code записывает его, когда вы отвечаете на запрос разрешения вариантом "Yes, and don't ask again"

Просмотрите изменение, затем введите команду, указанную в строке `Stopped watching`, чтобы снова запустить наблюдение.

Если вы ничего не меняли, одна из причин в Linux и WSL2 — команда, выполняемая [в песочнице](https://code.claude.com/docs/ru/sandboxing.md), которая запускается или завершается во время наблюдения. Остановите команду или дождитесь её завершения.

## Сообщения во время наблюдения

Эти сообщения появляются в вашей сессии во время наблюдения:

| Сообщение или то, что вы видите | Что делать |
| :- | :- |
| `Claude Code did not run this` или `Not run · permission denied` | Claude попытался выполнить шаг, и [ограничение наблюдения](https://code.claude.com/docs/ru/ship-command.md#what-claude-code-blocks-during-a-watch) либо одно из ваших правил или хуков отказало в этом. Сообщение также появляется, когда наблюдение уже завершилось. В сообщениях Claude эти ограничения называются «the fence» |
| `In this session there's a way around`, за которым следует `the watch's limits`, `these limits` или `my limits` | Настройка в вашей сессии, например правило, хук, плагин или песочница, позволяет некоторым командам обходить [ограничения наблюдения](https://code.claude.com/docs/ru/ship-command.md#what-claude-code-blocks-during-a-watch). Текст после сообщения называет её. Чтобы увидеть свои правила, введите `/permissions` в промпте Claude Code. Чтобы завершить наблюдение, пока вы принимаете решение, введите `/steward stop` |
| Строка вида `1 comment not read (no write access, or a bot that you haven't named)` | Claude [пропустил комментарий](https://code.claude.com/docs/ru/ship-command.md#what-claude-does-during-a-watch). Откройте ссылку в сообщении, чтобы прочитать его. Для бота на GitHub, комментарии которого вы хотите, чтобы Claude читал, введите `/steward +botname`. Для комментария человека, с которым вы согласны, скажите Claude, что изменить |
| `gh couldn't say where the pull request's head and base stand` | Claude Code отклонил один из push-запросов Claude. Чтобы увидеть собственную ошибку `gh`, выполните `gh pr view` в оболочке. До v2.1.331 одна из причин — GitHub CLI версии старше 2.63. Выполните `gh --version` в оболочке, чтобы проверить. Обновите его, затем введите `/steward`, чтобы снова запустить наблюдение |
| `A watch is on`, `The watch's limits still hold` либо `/ship is still starting` или то же для `/steward` после того, как вы нажали `←` или ввели `/background` | Claude Code не переводит сессию в фоновый режим, пока идёт наблюдение. Чтобы перевести её, сначала выполните шаг, указанный в сообщении, например введите `/steward stop`, что завершит наблюдение. До v2.1.331 сессия переводится в фоновый режим, и [наблюдение завершается](https://code.claude.com/docs/ru/ship-command.md#when-a-watch-can-lead-to-a-merge) |
| `Claude resuming /loop wakeup` или `/steward --tend` в сессии | Claude Code вводит их, когда Claude проверяет pull request во время наблюдения. Вы можете продолжать работать как обычно |

## Неожиданные результаты в pull request

Начните здесь, если `/ship` выполнилась и что-то на GitHub или в вашем репозитории вас удивило:

| Что вы видите | Почему и что делать |
| :- | :- |
| Заголовок pull request или сообщение коммита — строка вида `Update greet.py and 1 more` | `/ship` использует такую строку, когда Claude не может составить её на основе диалога сессии, например в сессии, где вы не обсуждали изменение. Отредактируйте заголовок и описание на GitHub. В следующий раз выполняйте `/ship` в сессии, в которой вы внесли изменение, или сначала сделайте коммит своей работы самостоятельно в ветке, отличной от ветки по умолчанию |
| Claude отправил коммиты или ответил рецензенту до того, как вы их увидели | В авторежиме или там, где ваши правила или песочница разрешают команду, наблюдение работает именно так. См. [Попросите Claude сначала согласовывать действия с вами](https://code.claude.com/docs/ru/ship-command.md#ask-claude-to-check-with-you-first) |
| Новые незакоммиченные изменения не попали в открытый pull request | См. [Ваш pull request уже открыт](#your-pull-request-is-already-open) |
| `git pull` или `git push` запрашивает upstream-ветку | `/ship` не задаёт upstream. Укажите удалённый репозиторий и ветку, например `git push origin <branch>`. Задание upstream изменяет настройки git, что [завершает выполняющееся наблюдение](https://code.claude.com/docs/ru/ship-command.md#keep-working-while-a-watch-runs) |

## Пользовательская команда /ship или /steward перестала загружаться

Эти сообщения относятся к пользовательскому скиллу или команде. Их имя совпадает с одним из имён, зарезервированных встроенными командами, например `ship`, `ship-local` или `steward`:

| Сообщение | Что делать |
| :- | :- |
| `Not loaded: a custom /ship` или `Not loaded: custom /ship, /steward` | Переименуйте их, затем перезапустите Claude Code |
| `Nothing started. A custom /ship isn't loaded` или то же самое для `/steward` | Чтобы запустить встроенную команду, введите ту же строку ещё раз. Чтобы запустить пользовательскую, переименуйте её, затем перезапустите Claude Code |

Оставьте файл `.claude/skills/steward/SKILL.md` репозитория как есть, поскольку PR Steward и наблюдение читают его как инструкции. Ни одно из сообщений не учитывает этот файл, поэтому сообщение, называющее `/steward`, относится к другому скиллу или команде.

### Сохранение пользовательской команды /ship или /steward без переименования

Если вы уже создали собственный скилл или команду с именем `/ship` или `/steward` и не хотите, чтобы встроенные версии их переопределяли, вы можете отключить встроенные версии. Для этого используйте переменную окружения `CLAUDE_CODE_DISABLE_SHIP`, которая отключает обе команды сразу и требует Claude Code v2.1.331 или более поздней версии. Прежде чем задать её, [удалите все записи `"off"`](#a-skilloverrides-entry-turns-off-%2Fship-or-%2Fsteward) для вашей команды в `skillOverrides`.

Добавьте эту запись [`env`](https://code.claude.com/docs/ru/settings-reference#env) в ваш [файл пользовательских настроек](https://code.claude.com/docs/ru/settings.md#settings-files-and-who-they-affect) или в файл `.claude/settings.json` проекта — для всех, кто запускает сессии в его корневой папке, — затем перезапустите Claude Code:

```json theme={null}
{
  "env": {
    "CLAUDE_CODE_DISABLE_SHIP": "1"
  }
}
```

Чтобы проверить, что ваша команда загрузилась, введите `/` в промпте Claude Code и найдите её описание или первую строку.

Если ваша команда называется `steward` и в репозитории есть файл `.claude/skills/steward/SKILL.md`, проверьте, [какой из них запускается](https://code.claude.com/docs/ru/skills.md#resolve-skills-that-share-a-name).

## Связанные ресурсы

* [`/ship` и `/steward`](https://code.claude.com/docs/ru/ship-command): что делают эти команды, как их запускать и что ограничивает Claude во время наблюдения
* [Режимы разрешений](https://code.claude.com/docs/ru/permission-modes.md): авторежим и другие режимы разрешений
* [Хуки](https://code.claude.com/docs/ru/hooks.md): хуки `PreToolUse` и `PermissionRequest`
