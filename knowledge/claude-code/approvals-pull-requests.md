> ## Documentation Index
> Fetch the complete documentation index at: https://code.claude.com/docs/llms.txt
> Use this file to discover all available pages before exploring further.

# Работа с Claude Approvals в pull request

> Узнайте, что означает заголовок проверки Claude Approvals и что делать дальше, как использовать команды в комментариях и как работать с pull request от Claude и из форков

Если [Claude Approvals](https://code.claude.com/docs/ru/approvals.md) включён, он добавляет проверку с именем **Claude Approvals** к pull request, которые он оценивает. Проверка сообщает, кто ещё должен одобрить pull request, в соответствии с [файлом политики](https://code.claude.com/docs/ru/approvals-policy.md) в репозитории. Если ваш репозиторий требует эту проверку, GitHub может блокировать слияние, пока она не будет пройдена. Если у вашего pull request нет проверки, например потому, что это черновик, см. раздел [Проверка Claude Approvals не появилась](https://code.claude.com/docs/ru/approvals-troubleshooting.md#no-claude-approvals-check-appeared).

## Как провести pull request через Claude Approvals

Approvals оценивает ваш pull request после таких событий, как push или одобрение. Результат отображается в двух местах pull request:

* **Проверка Claude Approvals**: в списке проверок внизу вкладки **Conversation**. Текст рядом с её именем, называемый заголовком, показывает статус одобрения, например **Waiting on human review from any person (1/2)**
* **Комментарий Claude**: в диалоге, с причинами результата. Approvals редактирует один и тот же комментарий по мере изменения результата, поэтому он остаётся там, где появился впервые

Чтобы проверка была пройдена:

1. **Прочитайте статус одобрения**: заголовок проверки показывает, в каком состоянии ваш pull request, например кто ещё должен его одобрить
2. **Сделайте то, чего требует статус**: [найдите заголовок](#find-your-approval-status-and-what-to-do-next), чтобы узнать, что именно. Например, попросите одобрить кого-то с правом записи, исправьте замечания, опубликованные Code Review, или дождитесь завершения ревью
3. **Снова прочитайте статус**: заголовок может измениться при следующей оценке, например когда кто-то одобрит pull request или вы выполните push. После push, который изменяет diff, [прежние одобрения могут перестать учитываться](https://code.claude.com/docs/ru/approvals-policy.md#earlier-approvals-after-a-new-push)
4. **Выполните слияние**: когда проверка пройдена, выполните слияние так, как позволяют правила GitHub вашего репозитория. Если политика это разрешает, Claude также может опубликовать одобряющее ревью

## Как найти статус одобрения и что делать дальше

Проверка **Claude Approvals** показывает статус одобрения вашего pull request в своём заголовке — тексте рядом с её именем в списке проверок. Найдите заголовок своей проверки в этих таблицах, чтобы узнать, что он означает и что делать дальше.

Для любого другого заголовка откройте сводку проверки **Claude Approvals**, в которой указаны причина и следующий шаг. Чтобы узнать, кто поддерживает файл политики `.claude/approvals.yml`, посмотрите, кто последним изменял его в ветке по умолчанию.

### Approvals ожидает людей

При этих заголовках Approvals ожидает действий человека. Вне режима наблюдения GitHub показывает проверку **Claude Approvals** среди ожидающих проверок с пометкой **Action required**.

| Заголовок | Что делать |
| :- | :- |
| **Waiting on human review from any person (1/2)** | Попросите одобрить кого-то с правом записи. Числа — это уже учтённые одобрения и одобрения, которых требует политика; автор обычно уже [учитывается как одно из них](https://code.claude.com/docs/ru/approvals-policy.md#whether-a-pull-request’s-author-counts). Вместо "any person" заголовок может называть людей или команду, которых требует правило, либо не называть никого |
| **Changes requested** | Попросите рецензента, запросившего изменения, одобрить pull request, или попросите кого-либо отклонить его ревью |
| **Claude's approval still stands; dismiss it** | [Отклоните ревью Claude](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/dismissing-a-pull-request-review) или попросите того, кто может отклонять ревью в этой ветке. GitHub не позволил Approvals отклонить его |

Чтобы реже видеть **Claude's approval still stands; dismiss it**, попросите администратора репозитория включить [**Dismiss stale pull request approvals when new commits are pushed**](https://code.claude.com/docs/ru/approvals-github-rules.md#required-reviews-and-codeowners). Тогда GitHub при большинстве push отклоняет все ранее полученные одобрения, поэтому людям, возможно, придётся [одобрить снова](https://code.claude.com/docs/ru/approvals-policy.md#earlier-approvals-after-a-new-push).

### Approvals ожидает Code Review или классификатор

При этих заголовках Approvals нужен ответ от [Code Review](https://code.claude.com/docs/ru/code-review-pull-requests.md) или [классификатора](https://code.claude.com/docs/ru/approvals-classifiers.md):

| Заголовок | Что делать |
| :- | :- |
| **Waiting for Code Review**, **Waiting for repo/change\_risk**, **Waiting for classifiers** | Дождитесь результата |
| **A classifier had no result**, **A classifier has not run** или имя вместо "A classifier", как в **repo/change\_risk has not run** | [Перезапустите проверку Claude Approvals](#comment-commands-for-approvals). См. [что видит правило без ответа](https://code.claude.com/docs/ru/approvals-classifiers.md#what-a-rule-sees-when-a-classifier-run-gives-no-answer) |

### Правило или файл политики не даёт Approvals пройти

При этих заголовках правило удерживает pull request или политику нужно исправить:

| Заголовок | Что делать |
| :- | :- |
| **Held by Code Review's findings** | Исправьте замечания, опубликованные Code Review в pull request, затем выполните push. Если вы указаны в списке [`findings`](https://code.claude.com/docs/ru/approvals-policy#findings) политики, вы можете разрешить ветки обсуждения замечаний. Если проверка **Claude Approvals** по-прежнему удерживается после того, как вы их разрешили, выполните push с исправлением |
| **Held by** и назначение правила в кавычках, **Held by a policy rule** | Спросите того, кто поддерживает файл политики, что требуется правилу, указанному в сводке проверки, затем выполните push с исправлением |
| **No rule applies to** и имя файла в кавычках, **No rule applies to a changed file** | Попросите того, кто поддерживает файл политики, добавить правило без `if`, которое охватывает этот файл. Перезапустите проверку после слияния этого правила |
| **This change breaks a policy file**, **Default branch policy file cannot be used** | [Исправьте файл политики](https://code.claude.com/docs/ru/approvals-troubleshooting.md#fix-a-policy-file-that-approvals-refuses) |

Неудачный Code Review предыдущего коммита может продолжать удерживать проверку после того, как вы выполнили push с исправлением. Если новое ревью не начинается, опубликуйте новый комментарий, содержащий только [`@claude review`](https://code.claude.com/docs/ru/code-review-pull-requests#comment-commands); для этого требуется право записи.

### Approvals пройден или ничего не запускалось

При этих заголовках Approvals пройден или не оценивал pull request:

| Заголовок | Что делать |
| :- | :- |
| **Passed; no approval from Claude** | Если GitHub требует одобрения, попросите человека |
| **Nothing ran, not blocking: no file is covered** | Если кто-то должен проверять файлы, которые изменяет pull request, попросите того, кто поддерживает [файл политики](https://code.claude.com/docs/ru/approvals-policy.md), охватить их |
| **Observe mode ended: not evaluated yet** | Выполните push коммита или [перезапустите проверку Claude Approvals](#comment-commands-for-approvals). Если она пройдена, pull request с включённым автослиянием или находящийся в очереди слияния может быть слит сразу |

Если вы видите **Passed; no approval from Claude**, проверьте, нет ли, например, таких причин:

* Правило указывает `claude: comments`
* Для изменённого файла нет правила, или он является [символической ссылкой, указателем подмодуля или файлом `.gitattributes`](https://code.claude.com/docs/ru/approvals-policy#protected-files)
* Pull request открыл `claude[bot]`, за исключением случаев, когда [GitHub App Claude Approvals](#pull-requests-that-claude-opens) установлено и связано

## Approvals в режиме наблюдения

В режиме наблюдения проверка **Claude Approvals** завершается с нейтральным результатом, который GitHub считает пройденным, и её заголовок начинается с **(observe mode)**.

Проверка может ожидать, завершаться неудачей, удерживаться или отсутствовать, например, в таких случаях:

| Случай | Что делает проверка |
| :- | :- |
| Pull request изменяет файл политики или классификатора | Она может ожидать одного человека, которым может быть автор. Она завершается неудачей, если изменение нарушает один из этих файлов |
| Файл политики ветки по умолчанию не может быть использован | Она завершается неудачей, пока вы не [исправите файл политики](https://code.claude.com/docs/ru/approvals-troubleshooting.md#fix-a-policy-file-that-approvals-refuses) |
| В заголовке указано Withheld | Approvals удерживает успешную проверку, например потому, что у другого открытого pull request тот же последний коммит. Прочитайте сводку проверки, чтобы узнать, что снимает удержание |
| Pull request нацелен на ветку, отличную от ветки по умолчанию | Проверка не появляется, если только pull request не изменяет файл политики или классификатора |

## Команды в комментариях для Approvals

Чтобы использовать команду, опубликуйте её как новый комментарий в pull request. Вам нужно право записи в репозиторий. Реакция 😕 на ваш комментарий означает, что команда была выполнена не полностью.

| Команда | Что она делает |
| :- | :- |
| `@claude approvals rerun` | Повторно оценивает последний коммит. Классификаторы могут запуститься снова, и это тарифицируется. Разместите её отдельно в первой строке комментария. В pull request из форка [сначала прочитайте изменение, затем добавьте полный SHA последнего коммита и сделайте это единственным текстом комментария](#pull-requests-from-forks-and-outside-contributors) |
| `@claude approve` | Может учитываться как ваше одобрение последнего коммита для проверки **Claude Approvals**. Чтобы указать коммит, добавьте его полный SHA; в pull request из форка это обязательно. Сделайте это единственным текстом комментария |
| `@claude approvals resolve <ids>` | Может закрыть замечания с этими идентификаторами, если вы указаны в списке [`findings`](https://code.claude.com/docs/ru/approvals-policy#findings) политики. Разместите её отдельно в первой строке, указав от одного до восьми идентификаторов замечаний, например `f-1a2b3c4d` |

Approvals также может выполнить `@claude approvals rerun` из бот-аккаунта GitHub App. Такой комментарий запускает оценку, при которой классификаторы могут запуститься и это тарифицируется, но не подтверждает [коммит форка](#pull-requests-from-forks-and-outside-contributors).

Оставьте комментарий `@claude approve` в своём pull request, если в сводке проверки сказано, что вы [не учитываетесь как одобрение](https://code.claude.com/docs/ru/approvals-policy.md#whether-a-pull-request’s-author-counts). Чтобы отозвать это одобрение, отредактируйте или удалите каждый из своих комментариев `@claude approve`. Approvals не считает отредактированный комментарий одобрением, поэтому, чтобы снова одобрить, опубликуйте новый комментарий.

## Pull request от Claude, из форков и от внешних участников

Прежде чем Claude сможет одобрить pull request, открытый `claude[bot]`, вам нужно второе GitHub App. Pull request из форка или от человека без права записи может потребовать участия мейнтейнера.

### Pull request, которые открывает Claude

Пока вы не добавите второе GitHub App, проверка **Claude Approvals** в pull request, открытом `claude[bot]`, может пройти с заголовком **Passed; no approval from Claude**.

Чтобы получать одобрение Claude для таких pull request, добавьте второе приложение:

1. **Установите его**: попросите владельца вашей организации GitHub установить [GitHub App Claude Approvals](https://github.com/apps/claude-approvals/installations/new) в репозиторий.
2. **Свяжите его**: попросите человека, который одновременно является владельцем организации GitHub и Owner или Primary Owner организации Claude, [связать приложение с вашей организацией Claude](https://claude.ai/settings/claude-approvals/github/finish). Если он не может этого сделать, обратитесь в [службу поддержки Anthropic](https://support.claude.com).

Затем [перезапустите проверку](#comment-commands-for-approvals) в открытом pull request, который открыл `claude[bot]`. Оставьте источник обязательной проверки без изменений, поскольку проверку по-прежнему сообщает [Claude GitHub App](https://github.com/apps/claude).

### Pull request из форков и от внешних участников

В pull request из форка Approvals может ожидать мейнтейнера, то есть человека с правом записи:

* **Пока мейнтейнер не подтвердит коммит**: ответ ни одного классификатора не учитывается, включая Code Review. Если правило зависит от такого ответа, заголовок проверки **Claude Approvals** может быть **No classifier result counts on this commit**.
* **Чтобы подтвердить коммит**: вне режима наблюдения, если у вас есть право записи, прочитайте изменение. Затем оставьте комментарий `@claude approvals rerun`, за которым следует полный SHA последнего коммита, в качестве единственного текста комментария. После этого классификаторы смогут запуститься для этого коммита. Без SHA команда может охватить коммит, который был последним на момент вашего комментария.
* **Прохождение ожидает мейнтейнера**: вне режима наблюдения, если правило охватывает изменённый файл, проверке также требуется одобрение от человека с правом записи, который не открывал pull request. Это относится к pull request из форка и к pull request, открытому человеком без права записи. До этого Claude не даёт одобрения
* **Правило с `"!pr/authors"`**: в pull request из форка никакое одобрение не учитывается для него, и после того как кто-то одобрит pull request, заголовок проверки может быть **Cannot tell who wrote this change**. В сводке проверки указано, что может изменить тот, кто поддерживает файл политики

## Связанные ресурсы

* [Claude Approvals](https://code.claude.com/docs/ru/approvals.md): что такое политика и на что она влияет
* [Устранение неполадок Claude Approvals](https://code.claude.com/docs/ru/approvals-troubleshooting.md): когда проверка не появляется или не проходит
* [Справочник по файлу политики Claude Approvals](https://code.claude.com/docs/ru/approvals-policy.md): ключи, которые указываются в сводке проверки
