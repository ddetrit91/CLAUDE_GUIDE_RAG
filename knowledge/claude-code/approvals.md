> ## Documentation Index
> Fetch the complete documentation index at: https://code.claude.com/docs/llms.txt
> Use this file to discover all available pages before exploring further.

# Claude Approvals

> Задайте с помощью файла политики и проверки pull request, сколько людей требуется для пути в вашем репозитории GitHub и где Claude может давать одобрение

Claude Approvals — это проверка в pull request на GitHub, которая сообщает, кто ещё должен дать одобрение. Она следует [политике](https://code.claude.com/docs/ru/approvals-policy.md) — файлу в вашем репозитории, который может задавать, сколько людей должны одобрить изменение пути и где Claude может давать одобрение.

> [!TIP]
>
> Чтобы включить Claude Approvals в репозитории, следуйте инструкциям в разделе [Настройка Claude Approvals](https://code.claude.com/docs/ru/approvals-setup.md).

Чтобы оценить pull request, Approvals читает политику, находит применимые правила и подсчитывает одобрения:

![Схема того, как Claude Approvals оценивает pull request. Approvals читает политику в ветке по умолчанию, находит применимые правила, выбирает самое строгое и подсчитывает одобрения. В pull request появляются проверка и комментарий. Если политика это разрешает, также появляется одобряющее ревью.](https://mintcdn.com/claude-code/sMH7RDpTvyWlAkrg/images/approvals-flow.svg?fit=max\&auto=format\&n=sMH7RDpTvyWlAkrg\&q=85\&s=29bc7cd0a0a49c1986cab5afdf57ca3b)

Используйте Approvals, чтобы задать, сколько людей должны одобрить изменение: больше для рискованных изменений и меньше для рутинных. Например, для кода биллинга могут требоваться два человека, а для тестовых фикстур — один человек после успешного прохождения [Code Review](https://code.claude.com/docs/ru/code-review.md).

> [!NOTE]
>
> О запросах разрешений в сессии Claude Code см. [Настройка разрешений](https://code.claude.com/docs/ru/permissions.md).

## Где найти Claude Approvals в pull request

Approvals добавляет проверку с именем **Claude Approvals** в pull request, которые он оценивает. Заголовок проверки сообщает, что ещё требуется, например **Waiting on human review from any person (1/2)**. Заголовок, начинающийся с **(observe mode)**, означает, что на момент запуска проверки политика не применялась принудительно. В [режиме наблюдения](#set-up-claude-approvals) проверка показывает, какое решение приняла бы ваша политика.

Claude также публикует комментарий с обоснованием. Там, где политика это разрешает, Claude может опубликовать одобряющее ревью:

* **В репозиториях на github.com, где проверку публикует Claude GitHub App**: это ревью приходит от `claude[bot]`
* **В pull request, который открыл `claude[bot]`**: это ревью приходит от `claude-approvals[bot]` после того, как вы добавите [Claude Approvals GitHub App](https://code.claude.com/docs/ru/approvals-pull-requests.md#pull-requests-that-claude-opens)

Распространённые заголовки и действия для каждого из них описаны в разделе [Как узнать статус одобрения и что делать дальше](https://code.claude.com/docs/ru/approvals-pull-requests.md#find-your-approval-status-and-what-to-do-next). Если у pull request нет проверки, см. [Проверка Claude Approvals не появилась](https://code.claude.com/docs/ru/approvals-troubleshooting.md#no-claude-approvals-check-appeared).

## Пример политики

Политика записывается в виде списка правил в `.claude/approvals.yml`.

Эта политика содержит одно правило, которое требует двух человек для каждого изменения:

```yaml theme={null}
# .claude/approvals.yml
version: 1
mode: observe
rules:
  - purpose: "A change takes two people, and Claude doesn't approve."
    paths: ["**"]
    verdict: { claude: comments, seats: 2 }
    advisory: [claude/code_review]
```

Каждая часть политики задаёт что-то одно:

* **`mode: observe`**: запускает политику в [режиме наблюдения](#set-up-claude-approvals)
* **`purpose`**: объясняет, зачем существует правило
* **`paths`**: указывает файлы, которым соответствует правило, — здесь это все файлы
* **`seats: 2`**: требует двух человек, одним из которых [может быть автор](https://code.claude.com/docs/ru/approvals-policy.md#whether-a-pull-request’s-author-counts)
* **`claude: comments`**: означает, что Claude не даёт одобрение
* **`advisory`**: [сохраняет автоматические ревью Code Review](#keep-automatic-code-reviews)

Также правилу можно задать условие, которое может использовать факты о pull request и ответы классификаторов:

* **[Факты](https://code.claude.com/docs/ru/approvals-policy.md#if) о pull request**: например, сколько строк изменено, кто его открыл и в какую ветку он направлен
* **Ответ [классификатора](https://code.claude.com/docs/ru/approvals-classifiers.md)**: суждение модели по вопросу, например насколько рискованно изменение

Условие не может читать результаты CI, поэтому оставьте CI отдельной обязательной проверкой в GitHub.

## Прежде чем включить Approvals

Прежде чем добавлять файл политики в репозиторий, убедитесь, что ваша организация соответствует требованиям, и выясните, кто может включать и отключать Approvals. Затем ознакомьтесь с тем, что Approvals меняет в слияниях, Code Review и биллинге.

### Доступность

Approvals доступен в публичной бета-версии для организаций Claude на планах [Team и Enterprise](https://code.claude.com/docs/ru/feature-availability.md#features-that-require-a-claude-subscription) как часть [Claude Ship](https://code.claude.com/docs/ru/claude-ship.md). Он работает на github.com, включая GitHub Enterprise Cloud. Настройки соответствия требованиям ограничивают круг тех, кто может его использовать:

* **Недоступно**: при включённом [Zero Data Retention](https://code.claude.com/docs/ru/zero-data-retention.md), применённой [конфигурации HIPAA](https://code.claude.com/docs/ru/hipaa-setup.md) или при использовании ключей шифрования, управляемых клиентом (CMEK)
* **Невозможно запустить Approvals**: при настройках FERPA или Access Transparency

### Кто может включать и отключать Approvals

После выполнения [предварительных требований](https://code.claude.com/docs/ru/approvals-setup.md#prerequisites) любой, кто может выполнить слияние файла политики в ветку по умолчанию, может включить Approvals. Owner организации Claude может [отключить Approvals](https://code.claude.com/docs/ru/approvals-setup.md#turn-off-approvals) для всей организации, и тогда он остаётся отключённым даже при слиянии файла политики.

### Слияния без ревью человеком

Pull request может быть слит, когда его не просматривал никто, кроме автора. Проверьте свою политику и правила GitHub на наличие таких случаев:

* **Проверка не является обязательной**: проверка **Claude Approvals** блокирует слияние, только если вы сделаете её обязательной проверкой в GitHub, и обычно не блокирует в режиме наблюдения
* **Политика не требует никого другого**: автор может занять место, поэтому при `seats: 1` никому другому просматривать не нужно. При `seats: 0` pull request, написанный ботом, может быть слит, когда его не просматривал ни один человек
* **GitHub учитывает одобрение Claude**: если правило ветки GitHub требует одного одобрения, одобряющее ревью Claude может быть этим одобрением
* **Claude одобряет без ревью**: правило с `claude: approves` само по себе не запускает Code Review, поэтому Claude может одобрить изменение, которое никто не проверял. Чтобы сначала получить ревью, [разрешите Claude давать одобрение только после успешного прохождения Code Review](https://code.claude.com/docs/ru/approvals-setup.md#let-claude-approve-when-code-review-passes)

Другие случаи, а также правило, требующее человека, который не является автором, описаны в разделе [Слияния без ревью человеком](https://code.claude.com/docs/ru/approvals-github-rules.md#merges-without-human-review).

### Сохранение автоматических ревью Code Review

[Code Review](https://code.claude.com/docs/ru/code-review.md), другой агент Claude Ship, может автоматически проводить ревью каждого pull request. Добавление файла политики может остановить эти ревью. Если каждый файл, изменяемый pull request, подпадает под файл политики, автоматические ревью обычно прекращаются, за исключением случаев, когда правило для этих файлов указывает `claude/code_review`. Это справедливо как в [режиме наблюдения](#set-up-claude-approvals), так и при принудительном применении политики.

Чтобы сохранить автоматические ревью, [укажите `claude/code_review` в правиле](https://code.claude.com/docs/ru/approvals-policy#advisory), как это сделано в разделе `advisory` [примера политики](#example-policy).

### Биллинг Approvals

Approvals списывает [кредиты использования](https://support.claude.com/en/articles/12429409-extra-usage-for-paid-claude-plans) вашей организации по токенам за ревью Code Review и запуски классификаторов, которые инициирует политика. См. [что приводит к списанию](https://code.claude.com/docs/ru/approvals-setup.md#what-approvals-costs).

## Настройка Claude Approvals

Чтобы настроить Approvals, запустите политику в режиме наблюдения, в котором проверка **Claude Approvals** показывает, какое решение приняла бы ваша политика. Ревью и запуски классификаторов оплачиваются и в режиме наблюдения. Начальные политики и шаги настройки описаны в разделе [Настройка Claude Approvals](https://code.claude.com/docs/ru/approvals-setup.md).

## Связанные ресурсы

* [Работа с Claude Approvals в pull request](https://code.claude.com/docs/ru/approvals-pull-requests.md): заголовки проверок и команды в комментариях
* [Approvals и ваши правила GitHub](https://code.claude.com/docs/ru/approvals-github-rules.md): обязательные ревью, CODEOWNERS и очереди слияния
* [Справочник по файлу политики](https://code.claude.com/docs/ru/approvals-policy.md): ключи и пример политики
* [Устранение неполадок Claude Approvals](https://code.claude.com/docs/ru/approvals-troubleshooting.md): когда проверка не появляется или файл политики отклоняется
* [Настройка разрешений](https://code.claude.com/docs/ru/permissions.md): запросы разрешений в Claude Code
