> ## Documentation Index
> Fetch the complete documentation index at: https://code.claude.com/docs/llms.txt
> Use this file to discover all available pages before exploring further.

# Claude Ship

> Знакомство с агентами Claude Ship для pull request в GitHub: Code Review, PR Steward и Claude Approvals

Claude Ship — это набор агентов, которые помогают подготовить pull request вашей команды в GitHub к слиянию:

* [Code Review](https://code.claude.com/docs/ru/code-review.md): ищет такие проблемы, как логические ошибки, уязвимости безопасности и неправильно обработанные граничные случаи
* [PR Steward](https://code.claude.com/docs/ru/pr-steward.md): работает с замечаниями ревью и непройденными проверками
* [Claude Approvals](https://code.claude.com/docs/ru/approvals.md): проверяет pull request на соответствие написанной вами политике одобрения

Вместе они могут провести pull request через ревью, исправления и решение об одобрении, так что вашей команде не нужно управлять каждым шагом вручную. Что будет слито, определяют ваши настройки и правила веток GitHub. Claude Ship доступен в [тарифах Team и Enterprise](#who-can-use-claude-ship).

Чтобы включить агентов, перейдите к разделу [Настройка Claude Ship](#set-up-claude-ship).

> [!NOTE]
>
> Чтобы получить ревью и исправления локально для одного из ваших собственных pull request, выполните [`/ship`](https://code.claude.com/docs/ru/ship-command) в Claude Code.

## Агенты Claude Ship

На этой диаграмме показана роль каждого агента в pull request, а также те части, которые остаются за вами и GitHub:

![Диаграмма pull request со всеми тремя включёнными агентами Claude Ship: Code Review находит проблемы, PR Steward отправляет исправления, и исправление может запустить новое ревью. Claude Approvals применяет вашу политику, а слияние выполняется в соответствии с правилами ваших веток.](https://mintcdn.com/claude-code/sMH7RDpTvyWlAkrg/images/claude-ship-overview.svg?fit=max\&auto=format\&n=sMH7RDpTvyWlAkrg\&q=85\&s=6c972cdcb9dfc1c7a9a54e421bcf35a5)

> [!NOTE]
>
> Claude Ship использует ИИ и может пропустить ошибки, уязвимости безопасности или другие проблемы.

### Code Review находит проблемы

[Code Review](https://code.claude.com/docs/ru/code-review.md) читает изменение вместе с окружающим кодом. Найденные проблемы публикуются как встроенные комментарии к соответствующим строкам и ранжируются по степени серьёзности.

### PR Steward отправляет исправления

[PR Steward](https://code.claude.com/docs/ru/pr-steward.md) работает с непройденными проверками, конфликтами слияния и комментариями ревью от людей и от ботов ревью, таких как Code Review. Он отправляет коммиты со своими исправлениями.

Steward спроектирован так, чтобы не одобрять и не сливать pull request. Используйте защиту веток, чтобы требовать нужные вам одобрения до любого слияния. См. [Ограничения на одобрения и слияния](https://code.claude.com/docs/ru/pr-steward-security.md#limits-on-approvals-and-merges).

### Claude Approvals применяет вашу политику

[Claude Approvals](https://code.claude.com/docs/ru/approvals.md) — это проверка, которая сообщает, кто ещё должен дать одобрение. Вы пишете для неё файл политики, в котором можно задать, сколько человек должны одобрить изменения по определённому пути и где Claude может публиковать одобряющее ревью. Проверка блокирует слияние только там, где вы [сделали её обязательной проверкой в GitHub](https://code.claude.com/docs/ru/approvals-setup.md#enforce-your-policy-and-require-claude-approvals), и, как правило, не в режиме наблюдения.

> [!WARNING]
>
> Если вы используете автослияние GitHub или очередь слияния с политикой, которая не требует одобрения человеком, изменение может быть слито без чьих-либо действий. См. [Слияния без ревью человеком](https://code.claude.com/docs/ru/approvals-github-rules.md#merges-without-human-review).

## Настройка Claude Ship

Настройки Claude Ship находятся в разделе [**Organization settings > Claude Ship**](https://claude.ai/admin-settings/claude-ship). Для этого вам нужна [роль Owner](https://code.claude.com/docs/ru/server-managed-settings.md#access-control).

Включайте агентов по одному в одном репозитории в следующем порядке:

1. [Настройте Code Review](https://code.claude.com/docs/ru/code-review-setup.md)
2. [Настройте PR Steward](https://code.claude.com/docs/ru/pr-steward-setup.md). Для настройки, определяющей, когда запускается PR Steward, начните с [**Manual (@claude steward)**](https://code.claude.com/docs/ru/pr-steward-setup.md#choose-when-pr-steward-starts-in-each-repository). У PR Steward нет собственного лимита расходов, пока вы его не зададите.
3. [Настройте Claude Approvals](https://code.claude.com/docs/ru/approvals-setup.md). Его запускает файл политики в репозитории, поэтому ознакомьтесь с тем, [кто может его включить](https://code.claude.com/docs/ru/approvals.md#who-can-turn-approvals-on-or-off). Начните с режима наблюдения, в котором проверка **Claude Approvals** сообщает, какое решение приняла бы ваша политика. Режим наблюдения оплачивается. См. [стоимость Approvals](https://code.claude.com/docs/ru/approvals-setup.md#what-approvals-costs).

### Если вы уже используете Code Review

Настройки Code Review перенесены в раздел [**Organization settings > Claude Ship**](https://claude.ai/admin-settings/claude-ship).

Файл политики Claude Approvals, `.claude/approvals.yml`, изменяет то, для каких pull request Code Review выполняет ревью автоматически. Как только файл появляется в ветке по умолчанию, в режиме наблюдения или в принудительном режиме, автоматические ревью, как правило, прекращаются там, где ни одно подходящее правило не указывает `claude/code_review`. Чтобы сохранить их, [добавьте `claude/code_review` в правило](https://code.claude.com/docs/ru/approvals-policy#advisory).

## Тарифы и биллинг

Claude Ship предназначен для организаций на тарифах Team и Enterprise.

### Кто может использовать Claude Ship

Code Review общедоступен. PR Steward и Claude Approvals находятся в стадии публичной беты. Агенты недоступны организациям, у которых включено [нулевое хранение данных](https://code.claude.com/docs/ru/zero-data-retention.md), применена [конфигурация HIPAA](https://code.claude.com/docs/ru/hipaa-setup.md) или используются управляемые клиентом ключи шифрования. У Approvals есть [дополнительные ограничения](https://code.claude.com/docs/ru/approvals.md#availability).

### Как оплачивается каждый агент Claude Ship

Каждый агент оплачивается по использованию токенов через [кредиты использования](https://support.claude.com/en/articles/12429409-extra-usage-for-paid-claude-plans) вашей организации, отдельно от использования, включённого в ваш тариф. Approvals взимает плату за запуски [классификаторов](https://code.claude.com/docs/ru/approvals-classifiers.md) и за ревью Code Review, которые запрашивает политика.

> [!NOTE]
>
> Соответствующие требованиям организации Enterprise могут получить промокредиты Claude Ship. О том, кто имеет на них право, их размере и сроках, см. в [условиях предоставления кредитов](https://support.claude.com/en/articles/17603594-free-code-review-promotional-credits-for-claude-enterprise).

Если вы отключите кредиты использования в разделе [**Organization settings > Usage**](https://claude.ai/admin-settings/usage), включённый агент продолжит работать и выставлять счета вашей организации. Чтобы остановить списания, следуйте инструкциям в разделе [Отключение Claude Ship](#turn-off-claude-ship).

Стоимость каждого агента:

* [Code Review](https://code.claude.com/docs/ru/code-review-costs.md)
* [PR Steward](https://code.claude.com/docs/ru/pr-steward-setup.md#set-pr-steward’s-spend-limits)
* [Claude Approvals](https://code.claude.com/docs/ru/approvals-setup.md#what-approvals-costs)

## Отключение Claude Ship

Отключайте Approvals раньше Code Review, поскольку политика может запускать оплачиваемые ревью там, где Code Review отключён:

1. [Отключите Approvals](https://code.claude.com/docs/ru/approvals-setup.md#turn-off-approvals)
2. [Отключите PR Steward](https://code.claude.com/docs/ru/pr-steward-setup.md#turn-off-pr-steward)
3. [Отключите Code Review](https://code.claude.com/docs/ru/code-review-setup.md#turn-off-code-review-or-remove-a-repository)

После этих шагов команды `/ship` и `/steward` остаются включёнными. См. [как их отключить](https://code.claude.com/docs/ru/ship-command.md#turn-off-%2Fship-and-%2Fsteward-for-your-organization).

## Связанные ресурсы

* [GitHub Actions](https://code.claude.com/docs/ru/github-actions.md) и [GitLab CI/CD](https://code.claude.com/docs/ru/gitlab-ci-cd.md): запуск Claude Code в вашем собственном CI
* [Локальное код-ревью](https://code.claude.com/docs/ru/code-review-local.md): получите ревью в терминале перед отправкой изменений
