> ## Documentation Index
> Fetch the complete documentation index at: https://code.claude.com/docs/llms.txt
> Use this file to discover all available pages before exploring further.

# Работа с PR Steward в pull request

> Узнайте, что PR Steward добавляет в ваш pull request на GitHub, как давать ему инструкции, запускать или останавливать его комментарием или меткой и ограничивать то, что он делает для вас

[PR Steward](https://code.claude.com/docs/ru/pr-steward.md) — это агент, который работает с открытыми вами pull request на GitHub в репозиториях, где он включён. Он отправляет коммиты, чтобы учесть замечания ревью, и пытается исправить непройденные проверки и разрешить конфликты слияния.

Вы можете [указать, над чем ему работать](#change-what-pr-steward-does), или [отключить его для себя](#turn-off-or-limit-pr-steward-on-all-your-pull-requests). Чтобы остановить его в одном pull request, удалите метку `claude-pr-steward-watching` или оставьте комментарий `@claude stop`.

## Что PR Steward добавляет в pull request

На github.com PR Steward публикует комментарии от имени `claude[bot]` — учётной записи [Claude GitHub App](https://github.com/apps/claude).

PR Steward добавляет в pull request следующие метки, комментарии и коммиты:

![Схема того, что PR Steward оставляет в pull request: метка claude-pr-steward-watching, пока PR Steward отслеживает его, комментарий с заголовком Claude PR Steward при первом запуске, комментарии о ходе работы до и после выполнения задачи и обычные коммиты от Claude в вашей ветке.](https://mintcdn.com/claude-code/sMH7RDpTvyWlAkrg/images/pr-steward-pull-request.svg?fit=max\&auto=format\&n=sMH7RDpTvyWlAkrg\&q=85\&s=2c76cf9593743c0a05718e7a90c45796)

PR Steward добавляет каждый из этих элементов в следующие моменты:

| Что добавляет PR Steward | Когда |
| :- | :- |
| Метка `claude-pr-steward-watching` | Пока он отслеживает pull request |
| Метка `claude-pr-steward-is-working` | Пока он работает |
| Комментарий с заголовком **Claude PR Steward** | При первом запуске в pull request |
| Комментарий о ходе работы | До и после выполнения задачи |
| Коммиты, у которых автор и коммиттер — `Claude <noreply@anthropic.com>` | Когда он отправляет исправление |

В комментарии о ходе работы после push указаны коммиты, которые нужно отменить, если вы хотите [отменить этот push](#undo-a-fix-that-pr-steward-pushed).

### Пример исправления непройденной проверки

В этом примере вы открываете pull request в репозитории, где PR Steward запускается сам, и тест изменённого вами кода завершается с ошибкой. Комментарии о ходе работы пишет Claude, поэтому их формулировки могут отличаться.

1. **PR Steward запускается**: он добавляет метку `claude-pr-steward-watching` и публикует первый комментарий. Эмодзи и первые слова меняются от одного pull request к другому, а остальная часть выглядит так:

   ```text wrap theme={null}
   🛠️ Claude PR Steward — On it. I'll chase down CI failures, work through review comments, and push fixes until it's green. Ask me anything in a comment and I'll answer or take action. I'll check for a steward skill at .claude/skills/steward/SKILL.md for any repo-specific behavior I should follow.

   Remove the claude-pr-steward-watching label any time to take over.

   React with 👍 or 👎 to provide feedback · Settings
   ```

2. **Тест завершается с ошибкой**: PR Steward добавляет метку `claude-pr-steward-is-working` и сообщает, что собирается сделать:

   ```text wrap theme={null}
   The unit-tests check failed on test_parse_date. I'll find the cause and push a fix.

   – Claude PR steward · Settings
   ```

3. **PR Steward отправляет исправление**: PR Steward может подождать перед отправкой, например пока выполняются другие проверки, и сообщает об этом в комментарии. Затем в вашей ветке появляется коммит от `Claude <noreply@anthropic.com>`. Второй комментарий о ходе работы сообщает, что изменилось и как это отменить:

   ```text wrap theme={null}
   Pushed a1b2c3d: parse_date now accepts a date with no time zone, which is the case that test_parse_date covers. To undo it, revert a1b2c3d, or remove the claude-pr-steward-watching label to stop me entirely.

   – Claude PR steward · Settings
   ```

4. **Работа завершается**: PR Steward удаляет метку `claude-pr-steward-is-working` и продолжает отслеживать pull request

## Изменение того, что делает PR Steward

PR Steward начинает с [инструкций по умолчанию](#default-instructions-for-pr-steward) о том, как обрабатывать непройденные проверки, комментарии ревью и базовую ветку. Вы можете изменить его поведение для одного pull request, для всех открываемых вами pull request или для всего репозитория:

* **Для одного открытого вами pull request**: [начните комментарий с `@claude`](#give-pr-steward-instructions-in-a-comment) в этом pull request
* **Для всех открываемых вами pull request**: в настройках на claude.ai [отключите или ограничьте его](#turn-off-or-limit-pr-steward-on-all-your-pull-requests), [выберите, над чем он работает](#choose-what-pr-steward-works-on), или [введите инструкции](#save-pr-steward-instructions-for-every-pull-request-you-open)
* **Для pull request всех участников репозитория**: [сохраните файл `.claude/skills/steward/SKILL.md`](#save-pr-steward-instructions-for-everyone-in-a-repository) в этом репозитории

### Инструкции PR Steward по умолчанию

Инструкции PR Steward по умолчанию — это инструкции для Claude, поэтому они описывают, к чему стремится PR Steward.

Если вы не дали инструкций, PR Steward следует, например, таким правилам по умолчанию:

| Работа | По умолчанию |
| :- | :- |
| Непройденные проверки | Исправляет и отправляет изменения, если сбой находится в коде, который затрагивает pull request |
| Нестабильные проверки | Один раз перезапускает завершившееся с ошибкой задание, если задание упало до запуска каких-либо тестов или ранее проходило на том же коммите |
| Базовая ветка | Выполняет слияние базовой ветки с вашей при наличии конфликта. Может также выполнить слияние, если ваша ветка отстаёт |
| Lock-файлы и сгенерированные файлы | Генерирует их заново |
| Небольшие запросы в ревью, например переименование или добавление теста | Отправляет изменение и закрывает обсуждение |
| Крупные или архитектурные запросы в ревью | Отвечает, но не отправляет изменения и не закрывает обсуждение, если только рецензент не указал, какое изменение внести |
| Необязательные замечания Code Review | Отвечает и закрывает обсуждение. Не отправляет изменения только ради них |
| Выбор подхода | Выбирает сам и не спрашивает вас, какой использовать |

Чтобы изменить большинство этих правил по умолчанию для pull request всех участников репозитория, [сохраните инструкции в `.claude/skills/steward/SKILL.md`](#save-pr-steward-instructions-for-everyone-in-a-repository) в этом репозитории.

### Инструкции для PR Steward в комментарии

В открытом вами pull request начните комментарий с `@claude` и напишите, что вам нужно.

Этот комментарий просит PR Steward исправить сбои одного вида:

```text theme={null}
@claude only fix the lint failures. I'm still working on the tests.
```

### Отключение или ограничение PR Steward во всех ваших pull request

Перейдите в раздел [**PR Steward**](https://claude.ai/settings/claude-code#pr-steward) в **Settings > Code** на claude.ai и выберите, насколько активно PR Steward работает в открываемых вами pull request. Чтобы изменить эту настройку, нужна [подключённая учётная запись GitHub](https://code.claude.com/docs/ru/web-quickstart.md#connect-github).

| Вариант | Что PR Steward делает в ваших pull request |
| :- | :- |
| **Off** | Запускается, только если вы сами добавите метку `claude-pr-steward-watching` или оставите комментарий `@claude steward` |
| **Only when tagged** | Запускается, только если вы или коллега с правом записи добавите метку `claude-pr-steward-watching` или оставите комментарий `@claude steward` |
| **Act on its own** | Запускается в каждом [подходящем pull request](https://code.claude.com/docs/ru/pr-steward.md#when-pr-steward-starts), в том числе в репозиториях, которые Owner [установил в режим **Manual**](https://code.claude.com/docs/ru/pr-steward-setup.md#choose-when-pr-steward-starts-in-each-repository) |
| **Customize** | Следует собственной настройке каждого репозитория относительно того, когда запускаться. Вы [выбираете, над чем он работает](#choose-what-pr-steward-works-on) |

Пока вы не выбрали вариант, на странице настроек выбранным отображается **Act on its own**. До тех пор, пока вы не сделаете выбор, PR Steward следует собственной настройке каждого репозитория.

PR Steward считывает ваши настройки при запуске в pull request, поэтому изменение применяется к последующим запускам.

### Выбор того, над чем работает PR Steward

Чтобы указать PR Steward, над чем работать во всех открываемых вами pull request, используйте переключатели в настройках. Файл `.claude/skills/steward/SKILL.md` репозитория может указывать иное, поэтому см. раздел [Какие инструкции PR Steward имеют приоритет](#which-pr-steward-instructions-take-priority).

1. Перейдите в раздел [**PR Steward**](https://claude.ai/settings/claude-code#pr-steward) в **Settings > Code** на claude.ai
2. Для **How much should Steward do on its own?** выберите [**Customize**](#turn-off-or-limit-pr-steward-on-all-your-pull-requests)
3. Выключите переключатель для каждого действия, которое PR Steward не должен выполнять. Каждый переключатель включён, пока вы его не выключите:
   * **Failing CI and merge conflicts**
   * **Issues found by Code Review and other review bots**
   * **Comments from human reviewers**
     * **Reply to reviewers and resolve their threads**, для чего должен быть включён **Comments from human reviewers**
   * **Include my draft PRs**

При выбранном **Customize** настройки выглядят так:

![Настройки PR Steward с выбранным вариантом Customize: переключатели для непройденных CI и конфликтов слияния, замечаний ботов ревью, комментариев рецензентов-людей, ответов рецензентам и черновиков PR, а также меню обновления из базовой ветки.](https://mintcdn.com/claude-code/sMH7RDpTvyWlAkrg/images/pr-steward-customize.png?fit=max\&auto=format\&n=sMH7RDpTvyWlAkrg\&q=85\&s=10695821d6e7766ee94cdb5706c1319f)

> [!NOTE]
>
> **Customize** также меняет момент запуска PR Steward: он следует собственной настройке каждого репозитория. Если ранее у вас был выбран **Off** или **Only when tagged**, после этого он может запускаться сам.

Пока **Include my draft PRs** включён, PR Steward работает с вашими черновиками в репозиториях, где Owner включил обработку черновиков. PR Steward также работает с вашими черновиками в репозитории, который Owner установил в режим **Manual**, если кто-то запросит его в черновике. Пока этот переключатель выключен, PR Steward не запускается в ваших черновиках.

Пока **Failing CI and merge conflicts** включён, вы также можете указать, когда PR Steward выполняет слияние базовой ветки с вашей. Установите для **Updating my branch from the base branch** значение **Whenever my branch falls behind**, **Only when there is a conflict** или **Never, I update it myself**.

### Сохранение инструкций PR Steward для всех открываемых вами pull request

Чтобы давать PR Steward одни и те же инструкции во всех открываемых вами pull request, перейдите в раздел [**PR Steward**](https://claude.ai/settings/claude-code#pr-steward) в **Settings > Code** на claude.ai. В поле **My instructions for Steward** введите до 1 000 символов.

Эти инструкции просят делать небольшие коммиты и не отвечать рецензентам:

```text theme={null}
Keep commits small.
Don't reply to reviewers for me.
```

### Сохранение инструкций PR Steward для всех участников репозитория

Чтобы задать поведение PR Steward для всех участников репозитория, сохраните файл `.claude/skills/steward/SKILL.md` и выполните его слияние с веткой по умолчанию.

Этот пример указывает PR Steward, за какую работу браться и как обращаться с одним файлом и одной нестабильной проверкой:

```markdown theme={null}
---
name: steward
description: House rules for PR Steward in this repository
user-invocable: false
disable-model-invocation: true
---

- Work on failing checks, merge conflicts, and Important findings from Code Review.
- Leave comments from human reviewers to the author.
- Regenerate `package-lock.json` with `npm install`. Don't edit it directly.
- The `e2e-nightly` check is flaky. Re-run it once before you look for a cause.
```

Чтобы проверить, что PR Steward следует этому файлу:

1. Откройте тестовый pull request после того, как файл попадёт в ветку по умолчанию.
2. Если метка `claude-pr-steward-watching` не появилась сама, оставьте комментарий `@claude steward`.
3. Когда метка появится, попросите коллегу оставить комментарий в ревью.

Пример оставляет комментарии рецензентов-людей автору, поэтому PR Steward не должен отправлять исправление в ответ на этот комментарий ревью.

PR Steward также читает инструкции из таких файлов, как `CLAUDE.md`, `.claude/CLAUDE.md`, `.claude/rules/` и `AGENTS.md` в корне репозитория. Он читает их из ветки по умолчанию.

> [!NOTE]
>
> Команды `/ship` и `/steward` в Claude Code читают тот же файл. Во время отслеживания Claude [следует копии в вашей рабочей копии](https://code.claude.com/docs/ru/ship-command.md#save-instructions-for-watches-in-a-repository).

### Какие инструкции PR Steward имеют приоритет

Ваши настройки, файл репозитория и ваши комментарии могут противоречить друг другу. PR Steward решает это так:

* **Запускается ли PR Steward**: [выбранный вами вариант](#turn-off-or-limit-pr-steward-on-all-your-pull-requests) и [**Include my draft PRs**](#choose-what-pr-steward-works-on) проверяются до того, как PR Steward прочитает какие-либо инструкции
* **Что PR Steward делает после запуска**: если ваши собственные настройки и файл репозитория [`.claude/skills/steward/SKILL.md`](#save-pr-steward-instructions-for-everyone-in-a-repository) расходятся, применяется этот файл. Ваши комментарии в pull request переопределяют там ваши собственные настройки, а комментарий с просьбой к PR Steward остановиться или подождать также переопределяет этот файл

## Запуск и остановка PR Steward

Используйте комментарий или метку, чтобы запустить или остановить PR Steward в одном pull request. Чтобы отключить или ограничить его во всех открываемых вами pull request, [измените настройки](#turn-off-or-limit-pr-steward-on-all-your-pull-requests).

### Запуск и остановка PR Steward в одном pull request

Чтобы остановить PR Steward в pull request, удалите метку `claude-pr-steward-watching` или оставьте комментарий `@claude stop`.

Чтобы запустить или остановить PR Steward комментарием, поместите одну из этих команд в начало комментария верхнего уровня в открытом pull request:

| Комментарий | Что он делает |
| :- | :- |
| `@claude stop` | Останавливает PR Steward. Команда должна составлять весь комментарий |
| `@claude steward stop` или `@claude unwatch` | Останавливает PR Steward |
| `@claude steward` | Запускает PR Steward |
| `@claude babysit`, `@claude watch`, `@claude babysit stop`, `@claude watch stop` | Другие варианты написания команд запуска и остановки |

После команды остановки PR Steward удаляет свои метки и подтверждает это в комментарии. После удаления вами метки он останавливается без комментария.

PR Steward остаётся остановленным, когда вы позже отправляете изменения или оставляете комментарии. Чтобы перезапустить его, оставьте комментарий `@claude steward` или снова добавьте метку. Если он не запускается, см. раздел [PR Steward не запустился в pull request](https://code.claude.com/docs/ru/pr-steward-troubleshooting.md#pr-steward-didn’t-start-on-a-pull-request).

### Отмена исправления, отправленного PR Steward

После отмены PR Steward может снова внести то же исправление, поэтому выполните эти шаги по порядку:

1. **Остановите PR Steward**: [остановите его](#start-or-stop-pr-steward-on-one-pull-request).
2. **Отмените коммиты**: выполните revert ненужных вам коммитов от `Claude <noreply@anthropic.com>`.

### Запрет PR Steward в pull request с самого начала

Добавьте этот маркер в описание при открытии pull request:

```html theme={null}
<!-- claude-pr-steward-disable -->
```

Чтобы позже запустить PR Steward в этом pull request, сначала удалите маркер.

### Кто может запускать и останавливать PR Steward

Для запуска или остановки PR Steward нужен следующий доступ к репозиторию:

| Действие | Кто может это сделать |
| :- | :- |
| Запустить или остановить PR Steward комментарием | Пользователь с правом записи в репозиторий |
| Запустить PR Steward, добавив метку `claude-pr-steward-watching` | Пользователь с правом записи |
| Остановить PR Steward, удалив метку | Любой пользователь, которому GitHub разрешает удалять метки |

## Связанные ресурсы

* [PR Steward](https://code.claude.com/docs/ru/pr-steward.md)
* [Устранение неполадок PR Steward](https://code.claude.com/docs/ru/pr-steward-troubleshooting.md)
* [К чему PR Steward имеет доступ](https://code.claude.com/docs/ru/pr-steward-security.md)
* [Настройка PR Steward](https://code.claude.com/docs/ru/pr-steward-setup.md)
