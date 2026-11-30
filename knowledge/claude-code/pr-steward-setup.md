> ## Documentation Index
> Fetch the complete documentation index at: https://code.claude.com/docs/llms.txt
> Use this file to discover all available pages before exploring further.

# Настройка PR Steward

> Включите PR Steward для вашей организации Claude: требуйте ревью, добавьте репозиторий, задайте лимиты расходов и выберите, когда и для каких авторов он запускается

Чтобы настроить [PR Steward](https://code.claude.com/docs/ru/pr-steward.md), включите его для вашей организации Claude, а затем для каждого репозитория. Для этого вам нужна [роль Owner](https://code.claude.com/docs/ru/server-managed-settings.md#access-control).

После включения в репозитории PR Steward отправляет коммиты в pull request этого репозитория, чтобы учесть замечания ревью, а также пытается исправить непройденные проверки и разрешить конфликты слияния. Он запускается самостоятельно или по чьей-либо просьбе — [как вы выберете для каждого репозитория](#choose-when-pr-steward-starts-in-each-repository).

## Предварительные требования

Убедитесь, что ваша организация [соответствует условиям для PR Steward](https://code.claude.com/docs/ru/pr-steward.md#availability).

В вашей организации Claude, которой вы управляете на [claude.ai](https://claude.ai/admin-settings), вам нужны:

* [Роль Owner](https://code.claude.com/docs/ru/server-managed-settings.md#access-control)
* [Кредиты использования](https://support.claude.com/en/articles/12429409-extra-usage-for-paid-claude-plans), за счёт которых оплачивается работа PR Steward
* Коннектор GitHub, включённый в [**Organization settings > Connectors**](https://claude.ai/admin-settings/connectors). Когда он включён, пользователи вашей организации могут [подключить свои аккаунты GitHub](https://code.claude.com/docs/ru/web-quickstart.md#connect-github) к Claude

На GitHub вам нужен следующий доступ (или человек, у которого он есть):

* Owner организации GitHub — чтобы установить [Claude GitHub App](https://github.com/apps/claude) и [связать его с вашей организацией Claude](https://code.claude.com/docs/ru/admin-setup.md#connected-github-accounts)
* Admin репозитория — чтобы добавить правила для веток. Для приватного репозитория также нужен [платный тарифный план GitHub](https://docs.github.com/en/get-started/learning-about-github/githubs-plans)
* Доступ на push в репозиторий для аккаунта GitHub, который вы подключаете к Claude

## Требование ревью с помощью правил для веток

Добавьте эти правила в GitHub до включения PR Steward.

**1. Требуйте одобрение**

Добавьте для ветки по умолчанию правило набора правил (ruleset), которое требует pull request как минимум с одним одобрением.

**2. Требуйте новое одобрение после push**

В этом правиле включите отзыв устаревших одобрений при отправке новых коммитов или требуйте одобрение последнего push.

**3. Проверьте список обхода набора правил**

Не добавляйте Claude GitHub App в список обхода (bypass list) набора правил. В GitHub Enterprise Server это [приложение, созданное вашей организацией](https://code.claude.com/docs/ru/github-enterprise-server.md#admin-setup). Если PR Steward работает в [самостоятельно размещённом окружении](#run-pr-steward-in-a-self-hosted-environment), не добавляйте туда и git-идентичность раннера.

**4. Защитите другие ветки**

Добавьте правила для всех остальных веток, в которые PR Steward не должен отправлять изменения, и заблокируйте force push там, где он нежелателен.

> [!NOTE]
>
> Там, где [политика Claude Approvals позволяет Claude одобрять](https://code.claude.com/docs/ru/approvals-github-rules.md#merges-without-human-review), ревью Claude может засчитываться как одобрение из шага 1. Одобрение из сессии в [самостоятельно размещённом окружении](#run-pr-steward-in-a-self-hosted-environment) также может засчитываться.

## Включение PR Steward и добавление репозиториев

Начните со страницы [**Organization settings > Claude Ship**](https://claude.ai/admin-settings/claude-ship).

Таблица **Repositories** на этой странице содержит список репозиториев с их настройкой **Steward**:

![Таблица Repositories на странице Claude Ship с кнопкой Add и тремя репозиториями, у которых настройка Steward имеет значения Manual, Off и On. В каждой строке есть кнопка Edit.](https://mintcdn.com/claude-code/cMjxXVBUSLLh9iVu/images/pr-steward-setup-repositories.png?fit=max\&auto=format\&n=cMjxXVBUSLLh9iVu\&q=85\&s=a76bbd05275c5a96053cbbe7e6f1a547)

> [!WARNING]
>
> Добавление репозитория может запустить в нём [Code Review](https://code.claude.com/docs/ru/code-review-setup.md), который оплачивается.
>
> * **Ни один репозиторий ещё не добавлен**: открывается диалоговое окно с вопросом, что Claude делает в добавляемых вами репозиториях, и по умолчанию выбран **Code review**. Если в диалоговом окне выбрать **Steward**, PR Steward включится для организации и этих репозиториев ещё до того, как вы зададите лимит расходов.
> * **Другие репозитории уже добавлены**: диалоговое окно не открывается, и новый репозиторий по умолчанию настраивается на ревью при каждом push.
>
> Чтобы это изменить, [задайте, когда запускаются ревью](https://code.claude.com/docs/ru/code-review-setup.md#set-when-reviews-run), или [отключите Code Review](https://code.claude.com/docs/ru/code-review-setup.md#turn-off-code-review-or-remove-a-repository) для репозитория.

**1. Добавьте репозиторий**

Если репозиторий уже указан в разделе **Repositories**, пропустите этот шаг. В противном случае нажмите **Add**, подключите свой аккаунт GitHub, если будет предложено, и выберите репозиторий. Если затем откроется диалоговое окно с вопросом, что Claude делает в нём, нажмите **Not now** — репозиторий останется в списке.

**2. Укажите, для каких авторов работает PR Steward**

Под переключателем **Steward** с помощью **Runs for** укажите, с чьими pull request работает PR Steward. Выберите **All eligible authors** или выберите **Listed users only**, чтобы провести пилот с несколькими людьми, и введите их имена пользователей GitHub.

В GitHub Enterprise Server выберите **All eligible authors**, потому что там PR Steward не запускается при использовании списка.

**3. Включите PR Steward для организации**

Нажмите переключатель **Steward**, затем нажмите **Turn on**.

**4. Задайте ежемесячный лимит PR Steward**

Перейдите в [**Organization settings > Usage**](https://claude.ai/admin-settings/usage). В разделе **Services** задайте лимит в строке **PR Steward**. Пока вы его не зададите, у PR Steward нет собственного лимита расходов.

**5. Включите PR Steward для репозитория**

На странице **Claude Ship** нажмите **Edit** рядом с репозиторием. Установите для **Steward** значение [**Manual (@claude steward)**](#choose-when-pr-steward-starts-in-each-repository). Нажмите **Change** рядом с **Steward spend cap** и введите предельную сумму в долларах США. См. [как работает предел расходов](#set-pr-steward’s-spend-limits).

**6. Протестируйте PR Steward**

Откройте pull request от аккаунта, у которого есть доступ на запись и который охватывается настройкой **Runs for**. Оставьте комментарий `@claude steward`. Появятся метка `claude-pr-steward-watching` и комментарий с заголовком **Claude PR Steward**.

Если они не появились, см. [Устранение неполадок PR Steward](https://code.claude.com/docs/ru/pr-steward-troubleshooting.md).

## Распространение PR Steward на большее число pull request

Когда исправления PR Steward будут соответствовать тому, что сделали бы ваши ревьюеры, установите для репозитория значение **On**. Для каждого репозитория, который вы добавите позже, сначала [настройте в нём требование ревью](#require-reviews-with-branch-rules). Затем повторите следующие шаги из раздела [Включение PR Steward и добавление репозиториев](#turn-on-pr-steward-and-add-repositories): добавьте репозиторий, включите для него PR Steward и протестируйте PR Steward. PR Steward может быть включён не более чем в 256 репозиториях.

### Выбор момента запуска PR Steward в каждом репозитории

На странице **Claude Ship** нажмите **Edit** рядом с репозиторием и откройте меню **Steward**:

![Меню Steward в диалоге Edit репозитория со списком вариантов Off, On, On (including drafts) и Manual (@claude steward), последний из которых выбран.](https://mintcdn.com/claude-code/cMjxXVBUSLLh9iVu/images/pr-steward-setup-edit-options-light.png?fit=max\&auto=format\&n=cMjxXVBUSLLh9iVu\&q=85\&s=6dd7aaf84aa00b6893b9e7533b1089d7)

Выберите, когда PR Steward должен запускаться:

| Вариант | Когда запускается PR Steward |
| :- | :- |
| **Manual (@claude steward)** | Когда человек с доступом на запись оставляет комментарий `@claude steward` или добавляет метку `claude-pr-steward-watching` |
| **On** | Когда pull request, [который PR Steward не пропускает](https://code.claude.com/docs/ru/pr-steward.md#when-pr-steward-starts), открывается, повторно открывается или помечается как готовый к ревью. Также при следующем push в открытый pull request, с которым он ещё не начинал работу |
| **On (including drafts)** | То же, что **On**, а также для черновиков pull request |
| **Off** | PR Steward не запускается в репозитории |

В репозитории с режимом **Manual** комментарий или метка могут запустить PR Steward на [черновике](https://code.claude.com/docs/ru/pr-steward-pull-requests.md#choose-what-pr-steward-works-on). Они не запускают PR Steward на других pull request, которые [PR Steward пропускает](https://code.claude.com/docs/ru/pr-steward.md#when-pr-steward-starts).

PR Steward также запускается там на pull request разработчика, который выбрал [**Act on its own**](https://code.claude.com/docs/ru/pr-steward-pull-requests.md#turn-off-or-limit-pr-steward-on-all-your-pull-requests).

### Ограничение авторов, для которых работает PR Steward

Чтобы пропускать автора, добавьте его имя пользователя GitHub в **Excluded users** под переключателем **Steward**.

## Контроль расходов PR Steward

Биллинг [продолжается, пока кредиты использования отключены](https://code.claude.com/docs/ru/claude-ship.md#how-each-claude-ship-agent-is-billed).

### Просмотр расходов PR Steward

Чтобы увидеть оценочные расходы репозитория на PR Steward, откройте его диалоговое окно **Edit**. Оценочную общую сумму по вашей организации за последние 30 дней можно посмотреть на [claude.ai/analytics/pr-steward](https://claude.ai/analytics/pr-steward).

### Настройка лимитов расходов PR Steward

Ежемесячный лимит изменяется в [**Organization settings > Usage**](https://claude.ai/admin-settings/usage), в разделе **Services**, в строке **PR Steward**. Эта строка появляется после первого включения PR Steward. Предел расходов изменяется в диалоговом окне **Edit** репозитория. Когда PR Steward достигает лимита, ищите его комментарий в pull request:

* **Его ежемесячный лимит или лимит кредитов использования вашей организации**: PR Steward приостанавливается. Он возобновляет работу при следующем push или комментарии, как только кредиты снова смогут покрывать расходы
* **Предел расходов**: PR Steward прекращает работу с этим pull request. Расходы могут превысить предел до остановки. Человек с доступом на запись может запустить его снова с полным пределом. Когда PR Steward работает с pull request дольше примерно недели, он может запустить новую [облачную сессию](https://code.claude.com/docs/ru/claude-code-on-the-web.md), и тогда снова действует полный предел

Если кредитов использования для расходования не осталось, PR Steward не запускается, а на странице **Claude Ship** отображается **Steward cannot start on pull requests**. Добавьте кредиты или повысьте лимит на странице **Usage**.

## Настройка окружения сборки PR Steward

Выберите окружение для PR Steward, когда ему требуется больше возможностей для сборки и тестирования вашего кода.

### Выбор окружения, в котором работает PR Steward

Чтобы добавить скрипт настройки, переменные окружения или другой сетевой доступ, используйте [общее окружение организации](https://code.claude.com/docs/ru/cloud-environments.md#organization-shared-environments). На странице **Claude Ship** выберите **Default environment** в разделе **Where it runs**. Чтобы переопределить его для одного репозитория, нажмите **Change** рядом с **Environment** в диалоговом окне **Edit**.

Если ни то, ни другое не задано, PR Steward может использовать [окружение по умолчанию](https://code.claude.com/docs/ru/cloud-environments.md#the-default-environment) вашей организации. Если это окружение по умолчанию [самостоятельно размещённое](#run-pr-steward-in-a-self-hosted-environment), выберите его или другое окружение для PR Steward в разделе **Where it runs**. Пока вы этого не сделаете, в pull request может появиться [комментарий о том, что PR Steward не запустился](https://code.claude.com/docs/ru/pr-steward-troubleshooting.md#pr-steward-posted-a-comment-that-says-why). Если у вашей организации нет окружения по умолчанию, PR Steward работает в окружении, размещённом Anthropic, без скрипта настройки и без переменных окружения.

### Запуск PR Steward в самостоятельно размещённом окружении

В качестве окружения, в котором работает PR Steward, можно выбрать [самостоятельно размещённое окружение](https://code.claude.com/docs/ru/self-hosted-environments). Для его раннеров требуется Claude Code v2.1.317 или новее. [Ограничения на одобрения и слияния](https://code.claude.com/docs/ru/pr-steward-security.md#limits-on-approvals-and-merges) описаны только для сессий, размещённых Anthropic. На раннере без [git под управлением Anthropic](https://code.claude.com/docs/ru/self-hosted-environments-deploy.md#use-the-anthropic-git-proxy) PR Steward отправляет изменения с собственными учётными данными git раннера.

> [!WARNING]
>
> В самостоятельно размещённом окружении Claude может обращаться к GitHub напрямую с [любыми учётными данными GitHub, которые может прочитать сессия](https://code.claude.com/docs/ru/self-hosted-environments-deploy.md#harden-your-deployment). Сервис Anthropic не может отклонить одобрение, сделанное таким способом. GitHub может засчитать его в число требуемых вами одобрений.

В самостоятельно размещённом окружении PR Steward не загружает `CLAUDE.md` или файл правил с раннера или из извлечённой на раннере копии pull request. Он не загружает [управляемый `CLAUDE.md`](https://code.claude.com/docs/ru/memory#deploy-organization-wide-claude-md). Разместите то, чему должен следовать PR Steward, [в ветке по умолчанию репозитория](https://code.claude.com/docs/ru/pr-steward-pull-requests.md#save-pr-steward-instructions-for-everyone-in-a-repository).

### Передача PR Steward учётных данных из пакета Claude Tag

Чтобы передать PR Steward учётные данные, например логин для частного реестра пакетов, храните их в [пакете Claude Tag](https://claude.com/docs/claude-tag/concepts/glossary#bundle) и включите этот пакет для PR Steward. PR Steward может использовать пакет, когда работает в окружении, размещённом Anthropic, то есть в любом окружении, кроме [самостоятельно размещённого](#run-pr-steward-in-a-self-hosted-environment).

Чтобы поместить учётные данные в пакет, [настройте Claude Tag](https://claude.com/docs/claude-tag/admins/setup-overview) и [создайте пакет](https://claude.com/docs/claude-tag/admins/add-connections#create-a-bundle).

> [!WARNING]
>
> PR Steward работает без присмотра и [читает текст pull request, написанный другими людьми](https://code.claude.com/docs/ru/pr-steward-security.md#pr-steward’s-session-environment), что может повлиять на то, как он использует учётные данные. [Ограничьте каждые учётные данные](https://claude.com/docs/claude-tag/admins/add-connections#limit-access-to-specific-resources) теми хостами и разрешениями, которые нужны для сборки и тестирования вашего кода.

Чтобы включить пакет для PR Steward:

**1. Откройте пакет**

Перейдите в [**Organization settings > Claude Tag**](https://claude.ai/admin-settings/claude-tag), выберите вкладку **Bundles** и откройте пакет.

**2. Включите PR Steward для пакета**

В разделе **Where it applies** включите переключатель в строке **PR Steward** и нажмите **Save changes**.

После этого пакет включён для PR Steward во всей вашей организации, и переключатель действует на все учётные данные в пакете.

Установка или тест в сессии PR Steward может завершиться ошибкой 403, которая начинается с этого текста:

```text wrap theme={null}
denied by policy: this host's bundle of logins and rules isn't turned on for PR Steward
```

Если этот хост нужен PR Steward для сборки или тестирования вашего кода, включите переключатель **PR Steward** для пакета, в котором хранятся учётные данные этого хоста. Это может быть и пакет с включённым параметром **Everywhere**, поскольку эти два переключателя независимы. Если в пакете больше, чем нужно PR Steward, [создайте пакет](https://claude.com/docs/claude-tag/admins/add-connections#create-a-bundle) только с этими учётными данными и включите PR Steward для него.

## Отключение PR Steward

Когда вы отключаете PR Steward, новые запуски прекращаются. Некоторое время он продолжает работать с pull request, у которых уже есть метка `claude-pr-steward-watching`. Если вы отключаете его для одного автора, это время может составлять около недели.

Чтобы остановить PR Steward и там, сначала удалите метку из pull request, которых касается изменение.

Затем отключите PR Steward на странице **Claude Ship**:

| Чтобы отключить PR Steward для | Действие |
| :- | :- |
| Организации | Нажмите переключатель **Steward** |
| Одного репозитория | Нажмите **Edit** рядом с репозиторием и установите для **Steward** значение **Off** |
| Одного автора | Добавьте его имя пользователя GitHub в **Excluded users** |

Если вы сначала отключили его, удалите метки после этого, чтобы остановить PR Steward, за исключением случаев, когда ваша организация GitHub связана более чем с одной организацией Claude.

## Следующие шаги

* [Работа с PR Steward](https://code.claude.com/docs/ru/pr-steward-pull-requests.md)
* [К чему имеет доступ PR Steward](https://code.claude.com/docs/ru/pr-steward-security.md)
