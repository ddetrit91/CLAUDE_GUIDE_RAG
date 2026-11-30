> ## Documentation Index
> Fetch the complete documentation index at: https://code.claude.com/docs/llms.txt
> Use this file to discover all available pages before exploring further.

# К чему PR Steward имеет доступ

> Узнайте, какую учётную запись GitHub, разрешения и репозитории использует PR Steward, где выполняются его сессии и что ограничивает одобрения и слияния

[PR Steward](https://code.claude.com/docs/ru/pr-steward.md) — это агент, который работает с открытыми pull request вашей команды на GitHub. На GitHub он действует как [Claude GitHub App](https://github.com/apps/claude) и работает над каждым pull request в [облачной сессии](https://code.claude.com/docs/ru/claude-code-on-the-web.md). В GitHub Enterprise Server он действует как [приложение, созданное вашей организацией](https://code.claude.com/docs/ru/github-enterprise-server.md#admin-setup).

Описанные здесь доступ и ограничения относятся к сессии в среде, размещённой Anthropic. О самостоятельно размещённой среде см. [Запуск PR Steward в самостоятельно размещённой среде](https://code.claude.com/docs/ru/pr-steward-setup.md#run-pr-steward-in-a-self-hosted-environment). О том, как обрабатываются данные сессий, см. [Использование данных](https://code.claude.com/docs/ru/data-usage.md).

## Учётная запись и разрешения PR Steward

Проверьте, к чему сессия PR Steward может получить доступ на GitHub, а затем — как настроена сама сессия.

### Доступ PR Steward к GitHub

Действуя как своё GitHub App, сессия PR Steward работает на GitHub со следующими репозиториями, разрешениями и токеном:

| Тема | Что использует PR Steward |
| :- | :- |
| Репозитории | Сессия начинает работу с собственным репозиторием pull request, который она читает и в который записывает. Поиск GitHub на github.com может возвращать результаты из других репозиториев github.com, которые ваша организация добавила для PR Steward. Сессия может получать публичные репозитории на github.com |
| Разрешения | Чтение и запись для содержимого, pull request и issues. Если их предоставляет ваша установка приложения, также чтение для checks и statuses и запись для Actions. На github.com установка может также предоставить запись для workflows, что позволяет PR Steward отправлять изменения в файлы workflow. См. [список разрешений](https://code.claude.com/docs/ru/github-actions.md#github-app-permissions) приложения |
| Токен | Токен приложения хранится вне песочницы сессии. По умолчанию запросы `gh` и `git` сессии проходят через сервис Anthropic, который добавляет токен |

### Среда сессии PR Steward

Проверьте, где выполняется сессия PR Steward, как она обрабатывает запросы разрешений и какие комментарии и файлы инструкций читает:

| Тема | Как работает сессия |
| :- | :- |
| Где выполняется код | В [облачной сессии](https://code.claude.com/docs/ru/claude-code-on-the-web.md). См. [среду, в которой работает PR Steward](https://code.claude.com/docs/ru/pr-steward-setup.md#choose-the-environment-pr-steward-runs-in) |
| Запросы разрешений | Сессия запускается в [авторежиме](https://code.claude.com/docs/ru/permission-modes.md#eliminate-prompts-with-auto-mode), и запрос разрешения отклоняется |
| Комментарии | Сервис Anthropic отправляет сессии комментарии и ревью автора pull request, людей с правом записи в репозиторий и ботов. Когда сессия читает pull request напрямую, она также может видеть, что там написал кто-либо ещё |
| Файлы инструкций | PR Steward [читает их из ветки по умолчанию](https://code.claude.com/docs/ru/pr-steward-pull-requests.md#save-pr-steward-instructions-for-everyone-in-a-repository) |

## Ограничения на одобрения и слияния

Steward спроектирован так, чтобы не одобрять pull request и не выполнять их слияние. Используйте защиту веток, чтобы требовать нужные вам одобрения до любого слияния.

В среде, размещённой Anthropic, сервис Anthropic отклоняет некоторые запросы, которые сессия PR Steward выполняет как своё GitHub App, а остальные оставляет на усмотрение правил веток GitHub.

### Запросы, которые отклоняет сервис Anthropic

Сервис Anthropic отклоняет следующие запросы от сессии PR Steward, действующей как своё GitHub App:

* Одобрение pull request
* Изменение защиты веток, наборов правил (rulesets) или статусов, а также запись check runs
* Удаление ветки
* Отправка тегов

### Запросы, оставленные на усмотрение правил веток GitHub

Сервис Anthropic разрешает такие запросы, как перечисленные ниже. Их контролируют правила веток GitHub — на тех ветках, для которых заданы правила:

* **Слияние, включение auto-merge и force-push**: до применения правил веток GitHub к командам, которые выполняет Claude, применяются две проверки
* **Отправка в ветку, отличную от ветки pull request**: сессия может отправлять изменения в любую ветку этого репозитория, в которую GitHub разрешает отправлять изменения Claude GitHub App
* **Отклонение ревью**: чтобы ограничить, кто может это делать, используйте правила веток GitHub, например **Restrict who can dismiss pull request reviews** в классическом правиле защиты ветки

К команде, которая выполняет слияние, включает auto-merge или выполняет force-push, применяются две проверки. Правила разрешений запрещают обычные команды для этих действий. [Проверка авторежима](https://code.claude.com/docs/ru/permission-modes.md#how-auto-mode-evaluates-actions) оценивает команды, которым не соответствует ни одно правило. Правила сопоставляются с текстом команды, а проверка — это суждение модели, поэтому команда, записанная иначе, может пройти обе.

Чтобы GitHub принудительно требовал ревью для того, что отправляет PR Steward, [требуйте ревью с помощью правил веток](https://code.claude.com/docs/ru/pr-steward-setup.md#require-reviews-with-branch-rules) и не включайте Claude GitHub App в список обхода (bypass list) ни одного набора правил. В классическом правиле защиты ветки не включайте его в список **Allow specified actors to bypass required pull requests**.

## Связанные ресурсы

* [Настройка PR Steward](https://code.claude.com/docs/ru/pr-steward-setup.md)
* [PR Steward](https://code.claude.com/docs/ru/pr-steward.md)
* [Использование данных](https://code.claude.com/docs/ru/data-usage.md)
