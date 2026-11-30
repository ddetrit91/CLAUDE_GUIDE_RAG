> ## Documentation Index
> Fetch the complete documentation index at: https://code.claude.com/docs/llms.txt
> Use this file to discover all available pages before exploring further.

# Настройка Claude Approvals

> Включите Claude Approvals в репозитории GitHub: начните с режима наблюдения, примените политику, сделайте проверку обязательной, ограничьте расходы и отключите функцию

[Claude Approvals](https://code.claude.com/docs/ru/approvals.md) — это проверка для pull request на GitHub, которая сообщает, чьё одобрение ещё требуется. Чтобы включить её в репозитории, сделайте коммит [файла политики](https://code.claude.com/docs/ru/approvals-policy.md) по пути `.claude/approvals.yml` в корне репозитория, в его ветке по умолчанию. Как только файл окажется в ветке по умолчанию, Approvals может начать [биллинг](#what-approvals-costs).

## Предварительные требования

Для настройки и применения Approvals необходимо всё перечисленное ниже:

* Организация Claude, которая [соответствует требованиям](https://code.claude.com/docs/ru/approvals.md#availability), с [кредитами использования](https://support.claude.com/en/articles/12429409-extra-usage-for-paid-claude-plans) для оплаты запусков модели, которые инициирует политика
* [Claude GitHub App](https://github.com/apps/claude), установленное в репозитории и [связанное с вашей организацией Claude](https://code.claude.com/docs/ru/admin-setup.md#connected-github-accounts)
* Разрешение на слияние в ветку по умолчанию
* Доступ администратора к репозиторию на GitHub, чтобы сделать проверку **Claude Approvals** обязательной. Для приватного репозитория также нужен [платный тариф GitHub](https://docs.github.com/en/get-started/learning-about-github/githubs-plans)
* Два человека с правом записи, прежде чем вы примените любую из политик на этой странице. Обе политики требуют участия двух человек для изменения в `.claude/`, включая файл политики

## Спланируйте первую политику

В [файле политики](https://code.claude.com/docs/ru/approvals-policy.md) вы задаёте, кто должен одобрить pull request. Для первой политики решите, может ли Claude давать одобрение, а затем скопируйте подходящую начальную политику:

* **[Разрешить Claude одобрять, когда Code Review проходит](#let-claude-approve-when-code-review-passes)**: pull request, прошедший ревью Claude, обычно требует только своего автора
* **[Оставить двух человек на каждом изменении](#keep-two-people-on-each-change)**: pull request обычно требует одного человека помимо автора, а Claude только оставляет комментарии

Обе политики начинают работу в режиме наблюдения (observe mode), в котором проверка **Claude Approvals** показывает, какое решение приняла бы политика, и [обычно считается пройденной](https://code.claude.com/docs/ru/approvals-pull-requests.md#approvals-in-observe-mode).

В обеих также указан `claude/code_review`. Оставьте его в правиле, которое соответствует файлам, которые вы хотите отправлять на ревью, чтобы [автоматические Code Review продолжались](https://code.claude.com/docs/ru/approvals.md#keep-automatic-code-reviews) в режиме наблюдения и после перехода к применению политики.

> [!TIP]
>
> Чтобы Claude написал или изменил файл политики за вас, введите [`/claude-approvals`](https://code.claude.com/docs/ru/commands) в промпте Claude Code в вашем репозитории, а затем опишите, что вам нужно. Требуется Claude Code v2.1.331 или новее и [получение feature-флагов](https://code.claude.com/docs/ru/env-vars.md#features-that-need-feature-flag-fetching).

### Разрешить Claude одобрять, когда Code Review проходит

После применения этой начальной политики pull request, прошедший ревью Claude, обычно требует только своего автора, за исключением изменений в `.claude/`. Другие pull request обычно требуют одного человека [помимо автора](https://code.claude.com/docs/ru/approvals-policy.md#whether-a-pull-request’s-author-counts).

В этой политике первое правило требует двух человек на изменение. Его `override` снижает это число до одного и позволяет Claude одобрить, когда `claude/code_review` возвращает `pass`. Второе правило требует двух человек для изменения в `.claude/`:

```yaml theme={null}
# .claude/approvals.yml
version: 1
mode: observe
rules:
  - purpose: "A change takes two people. When Claude's review passes, one is enough and Claude approves."
    paths: ["**"]
    verdict: { claude: comments, seats: 2 }
    override:
      - { if: "claude/code_review = pass", verdict: { claude: approves, seats: 1 } }
  - purpose: "A change to the review rules takes two people."
    paths: ["**/.claude/**"]
    nested: inherit
    verdict: { claude: comments, seats: 2 }
```

Эта политика может запускать платный Code Review при каждом push, и режим наблюдения тоже оплачивается. Если ваши [настройки Code Review](https://code.claude.com/docs/ru/code-review-setup.md#set-when-reviews-run) предусматривают меньше ревью, политика добавляет к ним свои.

### Оставить двух человек на каждом изменении

Используйте эту начальную политику, чтобы требовать двух человек на каждое изменение. После её применения pull request обычно требует одного человека помимо автора, а Claude только оставляет комментарии.

В этой политике оба правила требуют двух человек. Первое правило указывает `claude/code_review` в [`advisory`](https://code.claude.com/docs/ru/approvals-policy#advisory), поэтому ревью запускаются согласно вашим настройкам Code Review:

```yaml theme={null}
# .claude/approvals.yml
version: 1
mode: observe
rules:
  - purpose: "A change takes two people."
    paths: ["**"]
    verdict: { claude: comments, seats: 2 }
    advisory: [claude/code_review]
  - purpose: "A change to the review rules takes two people."
    paths: ["**/.claude/**"]
    nested: inherit
    verdict: { claude: comments, seats: 2 }
```

## Включите Approvals в режиме наблюдения

Добавьте файл политики в отдельном pull request, а затем откройте второй pull request, чтобы увидеть проверку **Claude Approvals**:

**1. Добавьте файл политики**

В отдельном pull request из ветки в этом репозитории добавьте политику по пути `.claude/approvals.yml` в корне репозитория.

**2. Выполните слияние pull request**

Выполните слияние, когда Claude оставит комментарий о том, что он «found the policy file in this change valid». Если файл недействителен, появится неудачная проверка с заголовком **This change breaks a policy file**. [Исправьте его](https://code.claude.com/docs/ru/approvals-troubleshooting.md#fix-a-policy-file-that-approvals-refuses) в этом pull request.

**3. Откройте ещё один pull request**

Откройте в ветку по умолчанию pull request, который не является черновиком. Появится проверка **Claude Approvals** с заголовком, начинающимся с **(observe mode)**.

Если ничего не появилось, см. [No Claude Approvals check appeared](https://code.claude.com/docs/ru/approvals-troubleshooting.md#no-claude-approvals-check-appeared).

## Примените политику и сделайте Claude Approvals обязательной

Применяйте политику, когда заголовки проверки **Claude Approvals**, которые вы видите в режиме наблюдения, совпадают с решениями ваших ревьюеров. С этого момента проверка может блокировать слияние, а [Claude может давать одобрение](https://code.claude.com/docs/ru/approvals-github-rules.md#merges-without-human-review) там, где политика это допускает.

### Решите, какие файлы и ветки защищать

Прежде чем [переключить политику из режима наблюдения в режим применения](#switch-from-observe-mode-to-enforcement), решите, каким файлам нужен человек, слияние в какие ветки контролирует проверка и когда менять количество обязательных одобрений в GitHub:

* **Файлы**: решите, каким из них нужно одобрение человека независимо от того, что обнаружит Claude, затем скопируйте [это правило](https://code.claude.com/docs/ru/approvals-github-rules.md#ask-for-a-person-who-isn’t-an-author) и сузьте его список `paths`
* **Ветки**: применяемая политика также охватывает pull request в ветки, отличные от ветки по умолчанию, поэтому перечислите каждую ветку, слияния в которую должна контролировать проверка **Claude Approvals**. В этих ветках pull request без охватываемых файлов не получает проверку, поэтому обязательная проверка будет находиться в ожидании
* **Обязательные одобрения GitHub**: [изменяйте количество одобрений, требуемых GitHub](https://code.claude.com/docs/ru/approvals-github-rules.md#required-reviews-and-codeowners), только после последнего шага переключения

### Переключитесь из режима наблюдения в режим применения

Ключ [`mode`](https://code.claude.com/docs/ru/approvals-policy#top-level-keys) файла политики принимает одно из следующих значений:

* **`observe`**: проверка **Claude Approvals** показывает, какое решение приняла бы политика, Claude не даёт одобрения, а проверка [обычно считается пройденной](https://code.claude.com/docs/ru/approvals-pull-requests.md#approvals-in-observe-mode)
* **`enforce`**: проверка может блокировать слияние, а Claude может давать одобрение там, где политика это допускает. Это значение по умолчанию, поэтому файл политики без строки `mode` применяется

Чтобы применить политику, выполните следующие шаги. После первого шага у открытого pull request может оставаться проверка, которую GitHub считает пройденной, пока вы повторно не запустите для него Approvals. Не добавляйте открытые pull request в очередь слияния, пока не запустите для них Approvals повторно на шаге 2.

**1. Удалите строку mode: observe**

Удалите `mode: observe` и выполните слияние этого изменения.

**2. Повторно запустите Approvals для открытых pull request**

Через пять минут после слияния оставьте комментарий `@claude approvals rerun` в каждом pull request, заголовок проверки которого начинается с **(observe mode)** или **Observe mode ended**. Для pull request из форка [сначала прочитайте изменение и добавьте полный SHA последнего коммита](https://code.claude.com/docs/ru/approvals-pull-requests.md#pull-requests-from-forks-and-outside-contributors).

**3. Сделайте Claude Approvals обязательной в GitHub**

Для ветки по умолчанию и каждой перечисленной ветки [потребуйте прохождения проверок статуса](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches#require-status-checks-before-merging) и добавьте **Claude Approvals**. В качестве источника выберите приложение Claude, которое её сообщило.

**4. Убедитесь, что Approvals блокирует слияние**

Откройте pull request, изменяющий файл в `.claude/`. Когда проверка завершится, её заголовок будет **Waiting on human review from any person (1/2)**, а в блоке слияния GitHub проверка будет указана как обязательная.

Позже Approvals оценит некоторые из pull request, для которых вы не запускали повторную проверку, что может привести к [платным запускам](#what-approvals-costs).

### Задайте источник, который GitHub принимает для Claude Approvals

Укажите приложение Claude в качестве источника обязательной проверки. Если вы разрешите **any source**, GitHub будет принимать проверку с именем **Claude Approvals** из других источников. Чтобы задать источник через API GitHub, укажите ID приложения Claude, `1236702`, в `integration_id` в наборе правил (ruleset) или в `app_id` в правиле защиты ветки.

## Контролируйте расходы Approvals

Approvals списывает кредиты использования вашей организации за запуски модели, которые инициирует политика, и режим наблюдения тоже оплачивается. Биллинг может начаться и [продолжается, пока кредиты использования отключены](https://code.claude.com/docs/ru/claude-ship.md#how-each-claude-ship-agent-is-billed). Чтобы ни один файл политики не мог запустить биллинг, Owner может [отключить Approvals](#turn-off-approvals) для всей организации.

### Сколько стоит Approvals

Политика с `claude/code_review` в условии `if` может запускать [платный Code Review](https://code.claude.com/docs/ru/code-review-costs.md) при открытии pull request и при каждом push. Чтобы прекратить эти ревью, перенесите его из условий в `advisory`. Когда `claude/code_review` указан только в `advisory`, без [`level`](https://code.claude.com/docs/ru/approvals-classifiers#read-a-classifier’s-answer-from-a-rule), ревью запускаются согласно вашим настройкам Code Review.

Правило также может считывать другие [классификаторы](https://code.claude.com/docs/ru/approvals-classifiers.md). Для `claude/diff` и пользовательских классификаторов оплачивается каждый [запуск, вызывающий модель](https://code.claude.com/docs/ru/approvals-classifiers.md#what-a-classifier-run-costs). Чтобы ограничить каждый запуск пользовательского классификатора, задайте его ключ [`budget`](https://code.claude.com/docs/ru/approvals-classifiers#budget).

### Ограничьте стоимость политики

Чтобы ограничить сумму, которую ваша организация платит за Code Review и запуски классификаторов, инициируемые политикой, задайте лимит расходов. Любой из этих лимитов задаётся в разделе [**Organization settings > Usage**](https://claude.ai/admin-settings/usage), для чего требуется роль Owner:

* **Лимит расходов кредитов использования вашей организации**: распространяется на Approvals
* **Лимит расходов Code Review**: распространяется на ревью политики вместе с другими ревью Code Review. В разделе **Services** откройте меню строки **Claude Code Review** и выберите **Edit spend limit**
* **Лимит расходов на запуски классификаторов**: в разделе **Services** откройте меню строки Approvals и выберите **Edit spend limit**. Когда строка появляется, лимита у неё нет

На этой странице строка **Claude Code Review** в разделе **Services** может изначально не иметь лимита:

* **В строке на месте лимита отображается прочерк**: ежемесячный лимит задаётся автоматически, когда запускается первое платное ревью политики. Измените его, когда отобразится сумма
* **Code Review был включён до вашей политики**: у строки нет лимита, пока вы его не зададите

Если счета вашей организации выставляет реселлер, обратитесь к нему для установки лимита.

При достижении лимита Code Review проверка, которой нужно ревью Claude, может перестать проходить. Повысьте лимит или дождитесь [следующего расчётного периода](https://code.claude.com/docs/ru/code-review-costs.md#limit-your-spend).

## Отключите Approvals

Вы можете отключить Approvals для одного репозитория, для организации GitHub или для всей организации Claude.

> [!WARNING]
>
> Приостанавливайте или удаляйте Claude GitHub App, а также отвязывайте организацию GitHub только после того, как отключите Approvals. Если выполнить любое из этих действий раньше, обязательная проверка **Claude Approvals** может блокировать слияния. Кроме того, GitHub может продолжать учитывать одобряющие ревью Claude, оставшиеся в открытых pull request.

Соблюдайте следующий порядок:

1. **Проверьте, как GitHub обрабатывает устаревшие одобрения**: там, где GitHub требует одобрений, включите [**Dismiss stale pull request approvals when new commits are pushed**](https://code.claude.com/docs/ru/approvals-github-rules.md#required-reviews-and-codeowners). В противном случае GitHub может продолжать учитывать одобряющее ревью Claude после нового push, пока вы не отклоните это ревью на последнем шаге.
2. **Перестаньте требовать проверку**: в GitHub удалите **Claude Approvals** из обязательных проверок каждого правила защиты ветки и каждого набора правил.
3. **Отключите Approvals**: [выберите способ](#ways-to-turn-off-approvals) в зависимости от нужной области действия.
4. **Отклоните ревью Claude**: в открытых pull request, которые одобрил Claude, отклоните это ревью в GitHub.

Чтобы проверка перестала блокировать слияния без отключения Approvals, сначала перестаньте требовать её в ветках, отличных от ветки по умолчанию. Затем укажите `mode: observe` в каждом файле политики. После этого проверка [обычно перестаёт блокировать слияния](https://code.claude.com/docs/ru/approvals-pull-requests.md#approvals-in-observe-mode), а классификаторы продолжают запускаться и оплачиваться.

### Способы отключения Approvals

Чтобы отключить Approvals, найдите нужную область действия в этой таблице:

| Область действия | Как отключить Approvals |
| :- | :- |
| Один репозиторий, без Owner | Удалите все файлы политики из ветки по умолчанию |
| Организация GitHub или репозиторий, в диалоге **Edit** которого отображается **Claude Approvals** | С [ролью Owner](https://code.claude.com/docs/ru/server-managed-settings.md#access-control) перейдите в [**Organization settings > Claude Ship**](https://claude.ai/admin-settings/claude-ship), нажмите **Edit** в соответствующей строке и отключите **Claude Approvals** |
| Вся организация Claude | С ролью Owner перейдите в [**Organization settings > Claude Ship**](https://claude.ai/admin-settings/claude-ship) и нажмите **Block globally** в строке **Approve**. Чтобы снова включить функцию, нажмите **Allow policy files** в той же строке |

После того как вы отключите Approvals для всей организации Claude, функция остаётся отключённой, даже если позже будет выполнено слияние файла политики. Если вы также отключаете Code Review, сначала отключите Approvals, поскольку политика может запускать платные ревью там, где Code Review отключён.

## Связанные ресурсы

* [Справочник по файлу политики Claude Approvals](https://code.claude.com/docs/ru/approvals-policy.md): ключи и пример политики
* [Approvals и ваши правила GitHub](https://code.claude.com/docs/ru/approvals-github-rules.md): что может быть слито без участия человека и кто может изменять политику
* [Устранение неполадок Claude Approvals](https://code.claude.com/docs/ru/approvals-troubleshooting.md): когда проверка не появляется или отклоняет файл политики
