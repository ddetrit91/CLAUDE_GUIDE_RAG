> ## Documentation Index
> Fetch the complete documentation index at: https://code.claude.com/docs/llms.txt
> Use this file to discover all available pages before exploring further.

# PR Steward

> Позвольте PR Steward отправлять исправления в ваши pull request на GitHub при падающих проверках, конфликтах слияния и замечаниях ревьюеров

PR Steward — это агент, который работает с открытыми pull request вашей команды на GitHub. Он отправляет коммиты, учитывающие замечания ревьюеров, а также пытается исправить падающие проверки и разрешить конфликты слияния. Когда он включён, вы можете открыть pull request и приступить к следующему изменению, пока PR Steward занимается последующими падающими проверками, конфликтами и комментариями ревьюеров. Он доступен в публичной бета-версии на планах Team и Enterprise.

> [!TIP]
>
> Чтобы включить PR Steward, следуйте инструкциям в разделе [Настройка PR Steward](https://code.claude.com/docs/ru/pr-steward-setup.md); для этого требуется роль Owner в вашей организации Claude.

PR Steward обнаруживает проблему на GitHub, работает над ней в облачной сессии и сообщает о результатах в pull request:

![Схема работы PR Steward: падающая проверка, комментарий ревьюера или конфликт слияния передаются PR Steward в облачной сессии, а его коммиты и ответы появляются на GitHub.](https://mintcdn.com/claude-code/sMH7RDpTvyWlAkrg/images/pr-steward-flow.svg?fit=max\&auto=format\&n=sMH7RDpTvyWlAkrg\&q=85\&s=4a1de46fbee43c2a00ef78c3dca36e59)

Чтобы остановить PR Steward в pull request, удалите метку `claude-pr-steward-watching` или [оставьте комментарий `@claude stop`](https://code.claude.com/docs/ru/pr-steward-pull-requests#start-or-stop-pr-steward-on-one-pull-request).

Steward спроектирован так, чтобы не одобрять pull request и не выполнять их слияние. Используйте защиту веток, чтобы требовать нужные вам одобрения до любого слияния. См. раздел [Ограничения на одобрения и слияния](https://code.claude.com/docs/ru/pr-steward-security.md#limits-on-approvals-and-merges).

## Что PR Steward делает в pull request

Пока PR Steward отслеживает pull request, он отправляет коммиты и отвечает на комментарии, не спрашивая разрешения заранее, а у pull request есть метка `claude-pr-steward-watching`. См. раздел [что PR Steward добавляет в pull request](https://code.claude.com/docs/ru/pr-steward-pull-requests.md#what-pr-steward-adds-to-a-pull-request).

### Когда PR Steward начинает работу

В репозитории, где Owner установил для PR Steward значение **On**, он начинает работу, когда вы открываете pull request, повторно открываете его или помечаете черновик как готовый к ревью. Он также начинает работу при следующей отправке изменений в открытый pull request, с которым он ещё не начинал работать.

PR Steward пропускает черновики, pull request из форков, pull request, открытые ботом, а также авторов без прав на запись в репозиторий. Owner может [изменить настройку репозитория](https://code.claude.com/docs/ru/pr-steward-setup.md#choose-when-pr-steward-starts-in-each-repository), чтобы PR Steward обрабатывал черновики или обычно начинал работу только тогда, когда кто-то его об этом попросит.

### Что исправляет PR Steward

PR Steward работает с падающими проверками, конфликтами слияния, замечаниями ревьюеров и проверкой Claude Approvals:

* **Падающая проверка**: пытается исправить, если причина находится в коде, который затрагивает pull request
* **Конфликт слияния**: пытается выполнить слияние базовой ветки и разрешить конфликты
* **Комментарий ревьюера-человека**: пытается внести небольшие конкретные изменения и отвечает на комментарий. Может ответить без отправки изменений, если запрос крупный или касается архитектуры
* **Находка бота-ревьюера**: работает с находками, которые [Code Review](https://code.claude.com/docs/ru/code-review.md) помечает как **Important**. Для других ботов работает с находками линтера и ошибками
* **Проверка [Claude Approvals](https://code.claude.com/docs/ru/approvals.md)**: если проверка ожидает чего-то, что можно исправить коммитом, например открытых находок Code Review, работает над этим. Если проверка ожидает одобрений от людей, оставляет её как есть. После того как PR Steward отправит изменения, проверка может [снова запросить одобрения](https://code.claude.com/docs/ru/approvals-policy.md#earlier-approvals-after-a-new-push)

### Остановка или ограничение PR Steward

Чтобы остановить PR Steward в одном pull request, удалите метку `claude-pr-steward-watching` или [оставьте комментарий `@claude stop`](https://code.claude.com/docs/ru/pr-steward-pull-requests#start-or-stop-pr-steward-on-one-pull-request). Чтобы отключить или ограничить PR Steward для pull request, которые вы откроете позже, перейдите в раздел [**PR Steward**](https://claude.ai/settings/claude-code#pr-steward) в **Settings > Code** на claude.ai.

## Подходит ли PR Steward вашей команде

PR Steward — один из агентов [Claude Ship](https://code.claude.com/docs/ru/claude-ship.md) наряду с Code Review и Claude Approvals. Прежде чем включить его, сравните его с auto-fix и `/steward`, убедитесь, что ваша организация соответствует требованиям, и узнайте, как он тарифицируется.

### Чем PR Steward отличается от auto-fix и /steward

[Auto-fix](https://code.claude.com/docs/ru/claude-code-on-the-web.md#auto-fix-pull-requests) и [команда `/steward`](https://code.claude.com/docs/ru/ship-command#start-a-watch-with-%2Fsteward) также работают с падающими проверками и комментариями ревьюеров. Они выполняются в ваших собственных сессиях, действуют от вашего имени и расходуют ваш собственный лимит использования. PR Steward действует от имени [Claude GitHub App](https://github.com/apps/claude) и выставляет счета вашей организации.

Если вы запросите auto-fix для pull request, который отслеживает PR Steward, запрос завершится ошибкой. См. раздел [Auto-fix недоступен](https://code.claude.com/docs/ru/pr-steward-troubleshooting.md#auto-fix-is-unavailable).

### Доступность

PR Steward работает с репозиториями на github.com или на подключённом экземпляре [GitHub Enterprise Server](https://code.claude.com/docs/ru/github-enterprise-server.md) на порту 443. Вам нужна организация Claude на [плане Team или Enterprise](https://code.claude.com/docs/ru/feature-availability.md#features-that-require-a-claude-subscription).

PR Steward недоступен организациям, в которых включено [Zero Data Retention](https://code.claude.com/docs/ru/zero-data-retention.md), применена [конфигурация HIPAA](https://code.claude.com/docs/ru/hipaa-setup.md) или используются управляемые клиентом ключи шифрования.

### Сколько стоит PR Steward

Использование PR Steward тарифицируется по токенам из [кредитов использования](https://support.claude.com/en/articles/12429409-extra-usage-for-paid-claude-plans) вашей организации. У него нет собственного лимита расходов, пока вы [не установите его](https://code.claude.com/docs/ru/pr-steward-setup.md#set-pr-steward’s-spend-limits); для этого требуется роль Owner.

## Следующие шаги

* [Настройка PR Steward](https://code.claude.com/docs/ru/pr-steward-setup.md), для которой требуется Owner
* [Работа с PR Steward](https://code.claude.com/docs/ru/pr-steward-pull-requests.md) в ваших pull request
* [К чему PR Steward имеет доступ](https://code.claude.com/docs/ru/pr-steward-security.md)
* [Устранение неполадок PR Steward](https://code.claude.com/docs/ru/pr-steward-troubleshooting.md)
