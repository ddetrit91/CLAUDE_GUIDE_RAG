> ## Documentation Index
> Fetch the complete documentation index at: https://code.claude.com/docs/llms.txt
> Use this file to discover all available pages before exploring further.

# Claude Code на Amazon Bedrock

> Узнайте о настройке Claude Code через Amazon Bedrock, включая установку, конфигурацию IAM и устранение неполадок.

**Deploying Claude Code across your organization?** Talk to sales about enterprise plans, SSO, and centralized billing.

View plans
Contact sales

На этой странице описана настройка Amazon Bedrock для Claude Code CLI и расширений IDE.

> [!NOTE]
>
> Чтобы использовать Amazon Bedrock на вкладке **Code** в приложении Claude Desktop, приложение должны настроить вы или ваш администратор:
>
> * **Приложение установила ваша организация**: попросите администратора [настроить его для Amazon Bedrock](https://claude.com/docs/third-party/claude-desktop/bedrock)
> * **Вы устанавливаете приложение самостоятельно**: выполните [шаги настройки для одного компьютера](https://claude.com/docs/third-party/claude-desktop/installation#single-machine-setup) и введите [значения подключения и модели для Amazon Bedrock](https://claude.com/docs/third-party/claude-desktop/bedrock#configure-the-app)

## Предварительные требования

Перед настройкой Claude Code с Amazon Bedrock убедитесь, что у вас есть:

* Учетная запись AWS с включенным доступом к Amazon Bedrock
* Доступ к нужным моделям Claude (например, Claude Sonnet 4.6) в Amazon Bedrock
* AWS CLI установлен и настроен (опционально - требуется только если у вас нет другого механизма получения учетных данных)
* Соответствующие разрешения IAM

Чтобы войти со своими собственными учетными данными Amazon Bedrock, следуйте инструкциям [Вход с Amazon Bedrock](#sign-in-with-bedrock) ниже. Чтобы развернуть Claude Code в команде, используйте шаги [ручной установки](#set-up-manually) и [закрепите версии вашей модели](#4-pin-model-versions) перед развертыванием.

## Вход через Bedrock

Если у вас есть учетные данные AWS и вы хотите начать использовать Claude Code через Amazon Bedrock, мастер входа проведет вас через этот процесс. Вы выполняете предварительные требования на стороне AWS один раз для каждого аккаунта; мастер обрабатывает сторону Claude Code.

**1. Включите модели Anthropic в вашем аккаунте AWS**

В [консоли Amazon Bedrock](https://console.aws.amazon.com/bedrock/) откройте каталог моделей, выберите модель Anthropic и отправьте форму с описанием варианта использования. Доступ предоставляется сразу после отправки. См. [Отправка деталей варианта использования](#1-submit-use-case-details) для AWS Organizations и [конфигурация IAM](#iam-configuration) для разрешений, которые требуются вашей роли.

**2. Запустите Claude Code и выберите Amazon Bedrock**

Запустите `claude`. При запросе входа выберите **3rd-party platform**, затем **Amazon Bedrock**. Если вы уже вошли и видите приглашение чата, запустите `/setup-bedrock` для открытия мастера. До установки `CLAUDE_CODE_USE_BEDROCK=1`, Claude Code [скрывает команду из меню команд](https://code.claude.com/docs/ru/commands.md#how-the-command-menu-matches-what-you-type); введите ее полностью.

**3. Следуйте подсказкам мастера**

Выберите способ аутентификации в AWS: профиль AWS, обнаруженный из вашего каталога `~/.aws`, ключ API Amazon Bedrock, ключ доступа и секрет, или учетные данные, уже находящиеся в вашей среде. Мастер запрашивает ваш регион, проверяет, какие модели Claude может вызывать ваш аккаунт, и позволяет вам закрепить их. Он сохраняет результат в блок `env` вашего [файла пользовательских настроек](https://code.claude.com/docs/ru/settings.md), поэтому вам не нужно самостоятельно экспортировать переменные окружения.

После входа запустите `/setup-bedrock` в любое время, чтобы повторно открыть мастер и изменить ваши учетные данные, регион или закрепленные модели. Шаг закрепления модели начинается с ваших текущих закрепленных моделей. Мастер записывает в `~/.claude/settings.json`, или в `$CLAUDE_CONFIG_DIR/settings.json` когда установлена [`CLAUDE_CONFIG_DIR`](https://code.claude.com/docs/ru/env-vars#variables).

## Ручная настройка

Для настройки Amazon Bedrock через переменные окружения вместо мастера, например в CI или при развёртывании в масштабах предприятия, выполните следующие шаги.

### Отправьте сведения о варианте использования

Перед первым вызовом модели Anthropic отправьте сведения о варианте использования. Это нужно сделать один раз для каждого аккаунта AWS.

1. Убедитесь, что у вас есть необходимые разрешения IAM, описанные ниже
2. Перейдите на [консоль Amazon Bedrock](https://console.aws.amazon.com/bedrock/)
3. Выберите модель Anthropic из **каталога моделей**
4. Заполните форму варианта использования. Доступ предоставляется сразу после отправки.

Если вы используете AWS Organizations, вы можете отправить форму один раз с управляющего аккаунта, используя API [`PutUseCaseForModelAccess`](https://docs.aws.amazon.com/bedrock/latest/APIReference/API_PutUseCaseForModelAccess.html). Этот вызов требует разрешение IAM `bedrock:PutUseCaseForModelAccess`. Одобрение автоматически распространяется на дочерние аккаунты.

### Настройте учётные данные AWS

Claude Code использует цепочку учётных данных AWS SDK по умолчанию. Если машина уже предоставляет учётные данные этой цепочке, например через профиль экземпляра Amazon EC2 или учётные данные задачи Amazon ECS, перейдите к [шагу 3](#3-configure-claude-code).

AWS [не рекомендует использовать ключи доступа пользователя IAM](https://docs.aws.amazon.com/cli/latest/userguide/cli-authentication-user.html) при разработке специализированного программного обеспечения или работе с реальными данными. Настройте учётные данные одним из следующих способов:

* [`aws configure`](#use-aws-configure): сохраните ключ доступа пользователя IAM в профиле в каталоге `~/.aws`
* [Переменные окружения с ключом доступа](#export-an-access-key): задайте ключ доступа или временные учётные данные с токеном сессии только в текущей оболочке
* [Профиль SSO](#use-an-sso-profile): войдите через IAM Identity Center в браузере и получите временные учётные данные. Используйте этот способ, если вы получаете доступ к аккаунту AWS через IAM Identity Center.
* [Учётные данные AWS Management Console](#use-aws-management-console-credentials): войдите через браузер с учётными данными AWS Management Console и получите временные учётные данные. AWS [рекомендует этот способ](https://docs.aws.amazon.com/signin/latest/userguide/command-line-sign-in.html), если вы получаете доступ к аккаунту AWS как пользователь root, как пользователь IAM или через федерацию с IAM.
* [API-ключ Amazon Bedrock](#use-an-amazon-bedrock-api-key): аутентифицируйтесь с помощью Bearer-токена, который работает только для Amazon Bedrock, вместо учётных данных AWS

#### Использование `aws configure`

Выполните `aws configure` и введите идентификатор ключа доступа, секретный ключ доступа и регион по умолчанию, когда появится запрос:

```bash theme={null}
aws configure
```

AWS CLI сохраняет ключ в профиль `default` в файле `~/.aws/credentials`, откуда его считывает цепочка учётных данных.

#### Экспорт ключа доступа

Экспортируйте ключ доступа в виде переменных окружения. `AWS_SESSION_TOKEN` требуется только для временных учётных данных, поэтому опустите эту строку, если ваш ключ доступа принадлежит пользователю IAM:

```bash theme={null}
export AWS_ACCESS_KEY_ID=your-access-key-id
export AWS_SECRET_ACCESS_KEY=your-secret-access-key
export AWS_SESSION_TOKEN=your-session-token
```

#### Использование профиля SSO

Создайте профиль с помощью `aws configure sso`, если у вас его нет. Затем войдите в IAM Identity Center и установите `AWS_PROFILE`, чтобы цепочка учётных данных использовала этот профиль. Замените `your-profile-name` на имя вашего профиля AWS перед выполнением этих команд.

```bash theme={null}
aws sso login --profile=your-profile-name

export AWS_PROFILE=your-profile-name
```

Claude Code запрашивает учётные данные роли из региона IAM Identity Center, указанного в параметре `sso_region` профиля, который не обязательно должен совпадать с регионом, в котором вы запускаете Amazon Bedrock.

#### Использование учётных данных AWS Management Console

Команда `aws login` требует AWS CLI 2.32.0 или более поздней версии. Политику IAM, необходимую вашему удостоверению, см. в [инструкциях AWS для `aws login`](https://docs.aws.amazon.com/signin/latest/userguide/command-line-sign-in.html).

Выполните команду, чтобы войти через браузер с учётными данными AWS Management Console:

```bash theme={null}
aws login
```

Сессия действует до 12 часов, после чего нужно снова выполнить `aws login`.

#### Использование API-ключа Amazon Bedrock

API-ключ Amazon Bedrock — это Bearer-токен, который аутентифицирует ваши запросы вместо учётных данных AWS. AWS выдаёт [два типа ключей](https://docs.aws.amazon.com/bedrock/latest/userguide/api-keys.html):

* **Краткосрочные ключи**: действуют до 12 часов. Для производственных сред AWS предпочитает их долгосрочным ключам.
* **Долгосрочные ключи**: действуют до заданной вами даты истечения. AWS рекомендует их только для ознакомления.

Экспортируйте ключ как `AWS_BEARER_TOKEN_BEDROCK`:

```bash theme={null}
export AWS_BEARER_TOKEN_BEDROCK=your-bedrock-api-key
```

Когда установлена `AWS_BEARER_TOKEN_BEDROCK`, Claude Code аутентифицируется с помощью ключа. [Узнайте больше об API-ключах Amazon Bedrock](https://aws.amazon.com/blogs/machine-learning/accelerate-ai-development-with-amazon-bedrock-api-keys/).

#### Кэширование учётных данных и время ожидания разрешения

Claude Code разрешает цепочку поставщика учётных данных AWS по умолчанию один раз и сохраняет разрешённые учётные данные в памяти. Он повторно использует их до пяти минут перед истечением срока действия или в течение одного часа, когда у них нет срока действия, поэтому профиль на основе SSO запрашивает учётные данные из IAM Identity Center примерно один раз за время жизни учётных данных. Ошибка учётных данных из API очищает кэш, и повторная попытка разрешает свежие учётные данные.

Кэш охватывает все способы получения учётных данных, перечисленные в начале этого шага, кроме API-ключа Amazon Bedrock, который не использует цепочку поставщика. Чтобы вместо этого разрешать цепочку при каждом запросе, установите [`CLAUDE_CODE_SKIP_AWS_CRED_CACHE=1`](https://code.claude.com/docs/ru/env-vars).

Разрешение, которое заполняет кэш, прерывается по таймауту через 60 секунд. Если шаг в цепочке зависает, например вспомогательный процесс `credential_process`, который ожидает входных данных, которые он не может получить, запрос завершается с ошибкой [`AWS default-chain credential resolve timed out`](https://code.claude.com/docs/ru/errors#aws-default-chain-credential-resolve-timed-out). Если ваша цепочка запускает интерактивный вход, который законно требует больше времени, например браузерный SSO с MFA через оболочку типа `aws-vault`, повысьте лимит в миллисекундах с помощью [`CLAUDE_CODE_AWS_CHAIN_RESOLVE_TIMEOUT_MS`](https://code.claude.com/docs/ru/env-vars). Если установлено `CLAUDE_CODE_SKIP_AWS_CRED_CACHE=1`, каждый запрос к API разрешает цепочку без этого лимита.

За исключением случаев, когда вы аутентифицируетесь с помощью ключа API Amazon Bedrock, [мастер настройки](#sign-in-with-bedrock) применяет тот же лимит к каждому вызову AWS, который он делает при проверке учётных данных, и к поиску учётных данных перед каждой проверкой модели. Во время проверки учётных данных проверка, которая превышает лимит, завершается с ошибкой [`Timed out after 60s waiting for AWS`](https://code.claude.com/docs/ru/errors#bedrock-setup-verification-timed-out-waiting-for-aws).

#### Расширенная конфигурация учётных данных

Claude Code поддерживает автоматическое обновление учётных данных для AWS SSO и корпоративных поставщиков удостоверений. Добавьте эти параметры в файл параметров Claude Code (см. [Параметры](https://code.claude.com/docs/ru/settings.md) для расположения файлов).

Эти два параметра имеют разные условия срабатывания:

* **`awsAuthRefresh`**: запускается только когда Claude Code обнаруживает, что ваши учётные данные AWS истекли, либо локально на основе их временной метки, либо когда API возвращает ошибку учётных данных, затем повторяет запрос с обновлёнными учётными данными.
* **`awsCredentialExport`**: запускается при запуске сеанса и при каждой перезагрузке учётных данных, даже когда учётные данные в цепочке поставщика учётных данных AWS по умолчанию всё ещё действительны. Используйте это, когда ваш аккаунт Amazon Bedrock требует учётные данные между аккаунтами, которые отличаются от тех, которые разрешила бы цепочка поставщика по умолчанию.

Перед выполнением команды `awsAuthRefresh` Claude Code делает вызов STS `GetCallerIdentity`, чтобы подтвердить, что ваши учётные данные действительно истекли, и пропускает команду, когда они всё ещё работают. Claude Code отправляет эту проверку через вашу [конфигурацию прокси](https://code.claude.com/docs/ru/network-config.md#proxy-configuration), соблюдая `HTTPS_PROXY` и `NO_PROXY`. До v2.1.239 Claude Code отправлял эту проверку напрямую и зависал при запуске в сетях, которые разрешают исходящий трафик только через прокси.

##### Пример конфигурации

```json theme={null}
{
  "awsAuthRefresh": "aws sso login --profile myprofile",
  "env": {
    "AWS_PROFILE": "myprofile"
  }
}
```

##### Объяснение параметров конфигурации

**`awsAuthRefresh`**: используйте это для команд, которые изменяют каталог `.aws`, например обновление учётных данных, кэша SSO или файлов конфигурации. Вывод команды отображается пользователю, но интерактивный ввод не поддерживается. Это хорошо работает для браузерных потоков SSO, где CLI отображает URL или код, и вы завершаете аутентификацию в браузере.

**`awsCredentialExport`**: используйте это только если вы не можете изменить `.aws` и должны напрямую вернуть учётные данные. Вывод захватывается молча и не показывается пользователю. Команда должна вывести JSON в этом формате:

```json theme={null}
{
  "Credentials": {
    "AccessKeyId": "value",
    "SecretAccessKey": "value",
    "SessionToken": "value",
    "Expiration": "2026-01-01T00:00:00Z"
  }
}
```

Плоский вывод из `aws configure export-credentials --format process` также принимается, с теми же ключами на верхнем уровне вместо вложения под `Credentials`.

`Expiration` является необязательным. Когда команда возвращает действительный ISO 8601 `Expiration`, Claude Code кэширует учётные данные до пяти минут перед этим временем. Без него учётные данные кэшируются на один час.

Когда вы настраиваете `awsCredentialExport` без `awsAuthRefresh`, Claude Code использует экспортированные учётные данные напрямую и не переразрешает цепочку поставщика учётных данных AWS по умолчанию при запуске.

### Настройте Claude Code

Установите следующие переменные окружения для включения Amazon Bedrock:

```bash theme={null}
# Включить интеграцию Bedrock
export CLAUDE_CODE_USE_BEDROCK=1
export AWS_REGION=us-east-1  # необязательно, если ваш профиль AWS уже устанавливает регион

# Необязательно: переопределить регион AWS для модели small/fast (Bedrock и Mantle).
# На Bedrock не имеет эффекта без ANTHROPIC_DEFAULT_HAIKU_MODEL
# или устаревшего ANTHROPIC_SMALL_FAST_MODEL.
export ANTHROPIC_SMALL_FAST_MODEL_AWS_REGION=us-west-2

# Необязательно: переопределить URL конечной точки Bedrock для пользовательских конечных точек или шлюзов
# export ANTHROPIC_BEDROCK_BASE_URL=https://bedrock-runtime.us-east-1.amazonaws.com
```

При включении Amazon Bedrock для Claude Code имейте в виду следующее:

* Вам нужно установить `AWS_REGION` только для переопределения региона вашего профиля AWS или когда ваш профиль не имеет региона. Claude Code разрешает регион в этом порядке:

  * `AWS_REGION`
  * `AWS_DEFAULT_REGION`
  * `region`, установленный на вашем активном профиле AWS, прочитанный сначала из файла общих учётных данных AWS, а затем из файла общей конфигурации, соответствуя приоритету AWS SDK
  * `us-east-1`

  Если значение из любого из этих источников не похоже на имя региона, Claude Code рассматривает его как неустановленное и продолжает вниз по порядку. Например, Claude Code рассматривает значение, содержащее косую черту, точку или пробел, как неустановленное.

  Активный профиль — это `AWS_PROFILE`, если установлен, иначе `default`. Установите `AWS_SHARED_CREDENTIALS_FILE` или `AWS_CONFIG_FILE`, чтобы указать на пути к файлам, отличные от стандартных.

  Запустите `/status`, чтобы увидеть разрешённый регион. Когда регион поступил из ваших файлов конфигурации AWS или стандартного резервного варианта, Claude Code также отмечает источник в выводе `/status`.
* При использовании Amazon Bedrock команда `/logout` недоступна, так как аутентификация обрабатывается через учётные данные AWS.
* Инструмент WebSearch недоступен на Amazon Bedrock. См. [поведение инструмента WebSearch](https://code.claude.com/docs/ru/tools-reference.md#websearch-tool-behavior).
* Вы можете использовать файлы параметров для переменных окружения, таких как `AWS_PROFILE`, которые вы не хотите утечь в другие процессы. См. [Параметры](https://code.claude.com/docs/ru/settings.md) для получения дополнительной информации.

### Закрепите версии моделей

> [!WARNING]
>
> Закрепите конкретные версии моделей при развёртывании для нескольких пользователей. Без закрепления псевдонимы моделей, такие как `sonnet` и `opus`, разрешаются в встроенное значение по умолчанию Claude Code для Amazon Bedrock, которое может отставать от последнего выпуска и может быть недоступно в вашем аккаунте. Claude Code [переходит](#startup-model-checks) на более раннюю или модель более низкого уровня при запуске, когда значение по умолчанию недоступно, но закрепление позволяет вам контролировать, когда ваши пользователи переходят на новую модель.

Установите эти переменные окружения на конкретные ID моделей Amazon Bedrock.

Без `ANTHROPIC_DEFAULT_OPUS_MODEL` псевдоним `opus` на Amazon Bedrock разрешается в Opus 5.5. Без `ANTHROPIC_DEFAULT_SONNET_MODEL` псевдоним `sonnet` разрешается в Sonnet 4.5 или в Sonnet 5 в сессии, которая использует только [Mantle](#use-the-mantle-endpoint).

Этот пример закрепляет каждый псевдоним на конкретную версию:

```bash theme={null}
export ANTHROPIC_DEFAULT_OPUS_MODEL='us.anthropic.claude-opus-4-8'
export ANTHROPIC_DEFAULT_SONNET_MODEL='us.anthropic.claude-sonnet-4-6'
export ANTHROPIC_DEFAULT_HAIKU_MODEL='us.anthropic.claude-haiku-4-5-20251001-v1:0'
```

Эти ID используют префикс профиля кросс-регионального вывода `us.`. Если вы используете другой префикс региона или профили вывода приложения, отрегулируйте соответственно. В регионах AWS GovCloud используйте префикс `us-gov.`.

Чтобы сохранить встроенные модели по умолчанию и изменить только их предпочтительный префикс, установите [`ANTHROPIC_BEDROCK_REGION_PREFIX`](#cross-region-inference-profile-prefixes) вместо закрепления. Разница видна в том, на что разрешается псевдоним `opus`:

| Вы установили | Псевдоним `opus` разрешается в |
| :- | :- |
| `ANTHROPIC_DEFAULT_OPUS_MODEL='us.anthropic.claude-opus-4-8'` | `us.anthropic.claude-opus-4-8`, точный ID, который вы закрепили |
| `ANTHROPIC_BEDROCK_REGION_PREFIX=eu` | `eu.anthropic.claude-opus-5-5`, встроенное значение по умолчанию с вашим предпочтительным префиксом |

Для текущих и устаревших ID моделей см. [Обзор моделей](https://platform.claude.com/docs/en/about-claude/models/overview). Для полного списка переменных окружения закрепления см. [Конфигурация модели](https://code.claude.com/docs/ru/model-config.md#pin-models-for-third-party-deployments).

Claude Code использует эти модели по умолчанию, когда переменные закрепления не установлены:

| Тип модели | Модель по умолчанию |
| :- | :- |
| Основная модель | Opus 5.5, например `us.anthropic.claude-opus-5-5` в регионе `us-*` |
| Модель small/fast | Sonnet 4.5 в Invoke API, например `us.anthropic.claude-sonnet-4-5-20250929-v1:0` в регионе `us-*` |

До v2.1.280 основная модель на Amazon Bedrock по умолчанию была Opus 5, и псевдоним `opus` разрешался в Opus 5 с v2.1.219.

Фоновые задачи, такие как генерация заголовка сессии, используют модель small/fast, обычно модель класса Haiku. В Invoke API Claude Code использует модель Sonnet по умолчанию для фоновых задач, потому что Haiku может быть не включён в каждом аккаунте или регионе. В сессии, которая использует только [Mantle](#use-the-mantle-endpoint), фоновые задачи используют основную модель. Два выбора изменяют, какая модель их выполняет:

* Когда вы выбираете основную модель с `--model`, `ANTHROPIC_MODEL` или параметром `model`, фоновые задачи используют эту модель. Когда Claude Code запускает сеанс на модели, которую вы установили с помощью [`ANTHROPIC_DEFAULT_MODEL`](https://code.claude.com/docs/ru/model-config#set-a-default-model-for-new-sessions), фоновые задачи также используют эту модель. Установка `ANTHROPIC_DEFAULT_OPUS_MODEL` без `ANTHROPIC_DEFAULT_SONNET_MODEL` также считается выбором, потому что встроенная модель Sonnet может быть не включена в аккаунте, который управляет своим собственным Opus.
* Чтобы использовать Haiku для фоновых задач, установите `ANTHROPIC_DEFAULT_HAIKU_MODEL` на ID модели, который доступен в вашем аккаунте.

> [!WARNING]
>
> Модели Opus имеют более высокую цену за токен, чем модели Sonnet, поэтому, если вы не закрепите основную модель, оплата будет взиматься по цене Opus. Чтобы использовать Sonnet 4.5 в качестве основной модели, установите `ANTHROPIC_MODEL` на его полный ID модели. В Invoke API развёртывание, которое управляет значением по умолчанию с помощью `ANTHROPIC_DEFAULT_SONNET_MODEL` и не устанавливает `ANTHROPIC_DEFAULT_OPUS_MODEL`, сохраняет свою управляемую модель Sonnet в качестве значения по умолчанию, за исключением случаев, когда включён [`enforceAvailableModels`](https://code.claude.com/docs/ru/model-config#enforce-the-allowlist-for-the-default-model).

Чтобы дополнительно настроить модели, используйте один из этих методов:

```bash theme={null}
# Использование ID профиля вывода
export ANTHROPIC_MODEL='us.anthropic.claude-sonnet-4-6'
export ANTHROPIC_DEFAULT_HAIKU_MODEL='us.anthropic.claude-haiku-4-5-20251001-v1:0'

# Использование ARN профиля вывода приложения
export ANTHROPIC_MODEL='arn:aws:bedrock:us-east-2:your-account-id:application-inference-profile/your-model-id'

# Необязательно: отключить prompt caching, если необходимо
# export DISABLE_PROMPT_CACHING=1

# Необязательно: запросить TTL кэша prompt на 1 час вместо стандартного 5 минут
# export ENABLE_PROMPT_CACHING_1H=1
```

TTL кэша на 1 час выставляется по более высокой цене, чем стандартный 5-минутный. См. [время жизни кэша](https://code.claude.com/docs/ru/prompt-caching.md#cache-lifetime). Чтобы установить разные TTL для вашего основного разговора и для запросов, которые Claude Code делает вне его, [выберите TTL самостоятельно](https://code.claude.com/docs/ru/prompt-caching.md#choose-the-ttl-yourself).

> [!NOTE]
>
> Prompt caching может быть недоступен во всех регионах Amazon Bedrock. Если количество токенов кэша остаётся нулевым, проверьте [поддерживаемые модели, регионы и ограничения](https://docs.aws.amazon.com/bedrock/latest/userguide/prompt-caching.html#prompt-caching-models) в документации Amazon Bedrock.

#### Сопоставьте каждую версию модели с профилем вывода

Переменные окружения `ANTHROPIC_DEFAULT_*_MODEL` настраивают один профиль вывода на семейство моделей. Если вашей организации нужно предоставить несколько версий одного семейства в средстве выбора `/model`, каждая маршрутизируется на свой ARN профиля вывода приложения, используйте параметр `modelOverrides` в вашем [файле параметров](https://code.claude.com/docs/ru/settings.md#where-settings-live) вместо этого.

Этот пример сопоставляет четыре версии Opus с отдельными ARN, чтобы пользователи могли переключаться между ними без обхода профилей вывода вашей организации:

```json theme={null}
{
  "modelOverrides": {
    "claude-opus-4-7": "arn:aws:bedrock:us-east-2:123456789012:application-inference-profile/opus-47-prod",
    "claude-opus-4-6": "arn:aws:bedrock:us-east-2:123456789012:application-inference-profile/opus-46-prod",
    "claude-opus-4-5-20251101": "arn:aws:bedrock:us-east-2:123456789012:application-inference-profile/opus-45-prod",
    "claude-opus-4-1-20250805": "arn:aws:bedrock:us-east-2:123456789012:application-inference-profile/opus-41-prod"
  }
}
```

Когда пользователь выбирает одну из этих версий в `/model`, Claude Code вызывает Amazon Bedrock с сопоставленным ARN. То же сопоставление применяется, когда вы передаёте ID модели Anthropic напрямую через `--model` или `ANTHROPIC_MODEL`. Версии без переопределения переходят на встроенный ID модели Amazon Bedrock или любой соответствующий профиль вывода, обнаруженный при запуске. До v2.1.200 значения `--model` и `ANTHROPIC_MODEL` достигали Amazon Bedrock как есть без прохождения через карту переопределения. См. [Переопределить ID моделей для каждой версии](https://code.claude.com/docs/ru/model-config.md#override-model-ids-per-version) для деталей о том, как переопределения взаимодействуют с `availableModels` и другими параметрами модели.

## Проверки модели при запуске

Когда Claude Code запускается с настроенным Amazon Bedrock, он проверяет, доступны ли модели, которые он намеревается использовать, в вашей учётной записи.

Возможно, вы закрепили версию модели, которая старше текущего значения по умолчанию Claude Code. Если ваша учётная запись может вызывать более новую версию, Claude Code предлагает вам обновить закрепление. Принятие записывает новый ID модели в ваш [файл пользовательских настроек](https://code.claude.com/docs/ru/settings.md) и перезапускает Claude Code. Отклонение запоминается до следующего изменения версии по умолчанию.

Claude Code не проверяет следующие закрепления и не предлагает их обновить:

* Закрепление в блоке `env` [управляемых настроек](https://code.claude.com/docs/ru/managed-settings.md)
* Закрепление, указывающее на [ARN профиля вывода приложения](#map-each-model-version-to-an-inference-profile), так как им управляет ваш администратор

Если запрос на обновление по-прежнему появляется для закрепления в управляемых настройках, обновите Claude Code до v2.1.314 или новее. До v2.1.314 управляемое закрепление оставалось в силе после вашего согласия, поэтому запрос появлялся снова при следующем запуске.

Если вы не закрепили модель и текущее значение по умолчанию недоступно в вашей учётной записи, Claude Code переходит на резервный вариант для текущей сессии и показывает уведомление. Сначала он пытается использовать более ранние версии модели по умолчанию и, когда моделью по умолчанию является модель Opus и ни одна версия Opus недоступна, переходит на модель Sonnet по умолчанию. Резервный вариант не сохраняется. Включите более новую модель в вашей учётной записи Amazon Bedrock или [закрепите версию](#4-pin-model-versions), чтобы сделать выбор постоянным.

### Запуск сессии на конкретной модели

Когда вы запускаете сессию на конкретной версии Sonnet или Opus, например с помощью `--model`, `ANTHROPIC_MODEL` или параметра [`model`](https://code.claude.com/docs/ru/settings-reference#model), эта версия действует как закреплённое значение по умолчанию сессии для соответствующего псевдонима `sonnet` или `opus`. Claude Code пропускает проверку доступности встроенного значения по умолчанию, которое заменяет ваша модель, и запускается на настроенной вами модели без уведомления о резервном варианте.

Следующие варианты не действуют как закрепления, когда вы запускаете на них сессию:

* Псевдоним модели, например `opus`
* ID модели, который Claude Code не распознаёт, например ARN профиля вывода приложения

### Запомненные отказы в доступе к модели

Когда проверки модели при запуске находят модель, которую ваша учётная запись не может вызвать, Claude Code может запомнить отказ на этом компьютере на срок до одного дня. Если с момента последней проверки прошло десять минут, Claude Code при запуске снова проверяет запомненный отказ для текущей модели по умолчанию. После этого значение по умолчанию, которое ваш администратор повторно включил, вернётся. Чтобы отключить память, установите [`CLAUDE_CODE_SKIP_MODEL_ACCESS_MEMORY=1`](https://code.claude.com/docs/ru/env-vars).

### Когда ваша организация применяет список разрешённых моделей

Чтобы ограничить проверки модели при запуске и их [резервный вариант](#startup-model-checks) моделями, разрешёнными вашим списком `availableModels`, задайте [`enforceAvailableModels`](https://code.claude.com/docs/ru/model-config#enforce-the-allowlist-for-the-default-model) в управляемых настройках. Это применяется к Amazon Bedrock Invoke API и требует Claude Code v2.1.287 или новее.

Проверки сравнивают каждую запись с ID профиля вывода, который они отправили бы, включая его [префикс региона](#cross-region-inference-profile-prefixes), поэтому записывайте список в виде этих ID.

Этот пример разрешает Opus 4.8 и Sonnet 4.5 для развёртывания, модели которого разрешаются в профили `us.`:

```json theme={null}
{
  "availableModels": ["us.anthropic.claude-opus-4-8", "us.anthropic.claude-sonnet-4-5-20250929-v1:0"],
  "enforceAvailableModels": true
}
```

Сведения о псевдонимах, префиксах версий и записях `modelOverrides` см. в разделе [Закрепление моделей для сторонних развёртываний](https://code.claude.com/docs/ru/model-config.md#pin-models-for-third-party-deployments).

### Когда модель отключена во время сессии

Когда Amazon Bedrock отклоняет модель вашей сессии как недоступную для вашей учётной записи, Claude Code переключает сессию на другую модель, и вы можете продолжать работу. Вы увидите сообщение, которое начинается с `Switched to <fallback> because <model> is not available`. Это происходит, например, когда администратор отключает модель или новейшая модель ещё не доступна для вашей учётной записи.

Если вы настроили [цепочку резервных моделей](https://code.claude.com/docs/ru/model-config.md#fallback-model-chains), Claude Code вместо этого переключается на ваш настроенный резервный вариант. Без цепочки запрос завершается ошибкой, например в следующих случаях:

* Ваша сессия работает на закреплённой модели, на выбранной вами конкретной версии или на [ARN профиля вывода приложения](#map-each-model-version-to-an-inference-profile)
* Ни одна из [моделей, которые пробует Claude Code](#startup-model-checks), не доступна. В [авторежиме](https://code.claude.com/docs/ru/permission-modes.md#enable-auto-mode-on-bedrock-agent-platform-or-foundry) Claude Code переключается только на модель, которую авторежим поддерживает на Amazon Bedrock.

Чтобы продолжить работу, выполните `/model` в сессии и нажмите `s` на модели, которую может использовать ваша учётная запись; при этом ваше значение по умолчанию не изменится. Ошибка `403` отображается как [AWS authentication failed](https://code.claude.com/docs/ru/errors.md#aws-authentication-failed).

Чтобы отклонённые запросы завершались ошибкой вместо переключения, установите [`CLAUDE_CODE_DISABLE_MODEL_ACCESS_FALLBACK=1`](https://code.claude.com/docs/ru/env-vars). Если вы настроили цепочку резервных моделей, удалите и её, так как Claude Code всё равно переключится на этот резервный вариант.

## Префиксы профилей кросс-региональной инференции

В Amazon Bedrock [Invoke API](https://docs.aws.amazon.com/bedrock/latest/APIReference/API_runtime_InvokeModelWithResponseStream.html), Claude Code разрешает свои встроенные модели по умолчанию на [ID профилей кросс-региональной инференции](https://docs.aws.amazon.com/bedrock/latest/userguide/inference-profiles-support.html); чтобы маршрутизировать версии моделей через ваши собственные профили инференции, см. [Сопоставить каждую версию модели с профилем инференции](#map-each-model-version-to-an-inference-profile). В этой таблице показан предпочитаемый Claude Code префикс для каждого разрешённого региона AWS:

| Регион AWS | Префикс |
| :- | :- |
| `us-gov-*` (AWS GovCloud) | `us-gov.` |
| `us-*` | `us.` |
| `eu-*` | `eu.` |
| `ap-*` | `apac.` |
| Все остальные регионы | `global.` |

Установите `ANTHROPIC_BEDROCK_REGION_PREFIX` для выбора префикса, который Claude Code пытается использовать в первую очередь. Допустимые значения: `us`, `eu`, `apac`, `jp`, `au` и `global`. Например, установите его на `global`, когда в вашей учётной записи включены профили `global.`, но Claude Code выведет географически специфичный из вашего региона AWS.

Этот пример маршрутизирует модели по умолчанию через профили `global.`:

```bash theme={null}
export ANTHROPIC_BEDROCK_REGION_PREFIX=global
# В регионе us-*, основная модель теперь разрешается на
# global.anthropic.claude-opus-5-5 вместо us.anthropic.claude-opus-5-5
```

Предпочитаемый префикс — это предпочтение, а не гарантия, независимо от того, исходит ли оно из вашего региона или из переменной. То, как Claude Code его применяет, зависит от того, может ли он проверить доступность профиля в вашей учётной записи:

* Когда Claude Code может [перечислить профили инференции](#iam-configuration) в вашей учётной записи, он разрешает каждую модель в этом порядке:
  1. Профиль с вашим предпочитаемым префиксом.
  2. Любой соответствующий профиль для модели, у которой нет профиля с этим префиксом.
  3. Встроенный ID модели с вашим предпочитаемым префиксом для модели, у которой вообще нет соответствующего профиля. Claude Code применяет этот ID без проверки доступности на этом этапе; [проверки модели при запуске](#startup-model-checks) по-прежнему охватывают модели по умолчанию сеанса.
* Когда обнаружение профиля недоступно, Claude Code применяет префикс без проверки доступности. Если в вашей учётной записи не включены профили инференции с этим префиксом, запросы завершаются с ошибкой 400.

Claude Code не переписывает ID профилей инференции Amazon Bedrock или ARN, которые вы настраиваете самостоятельно, или значения [`modelOverrides`](#map-each-model-version-to-an-inference-profile); ID моделей в формате Anthropic разрешаются через [то же сопоставление, что и средство выбора `/model`](#map-each-model-version-to-an-inference-profile). Claude Code также игнорирует переменную в двух случаях:

* В регионах AWS GovCloud Claude Code всегда использует `us-gov.`, единственный префикс, который маршрутизирует в разделе GovCloud.
* Когда вы устанавливаете значение, которое не является одним из допустимых значений, Claude Code переходит на предпочитаемый префикс, полученный из региона.

## Конфигурация IAM

Создайте политику IAM с необходимыми разрешениями для Claude Code:

```json theme={null}
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "AllowModelAndInferenceProfileAccess",
      "Effect": "Allow",
      "Action": [
        "bedrock:InvokeModel",
        "bedrock:InvokeModelWithResponseStream",
        "bedrock:ListInferenceProfiles",
        "bedrock:GetInferenceProfile"
      ],
      "Resource": [
        "arn:aws:bedrock:*:*:inference-profile/*",
        "arn:aws:bedrock:*:*:application-inference-profile/*",
        "arn:aws:bedrock:*:*:foundation-model/*"
      ]
    },
    {
      "Sid": "AllowMarketplaceSubscription",
      "Effect": "Allow",
      "Action": [
        "aws-marketplace:ViewSubscriptions",
        "aws-marketplace:Subscribe"
      ],
      "Resource": "*",
      "Condition": {
        "StringEquals": {
          "aws:CalledViaLast": "bedrock.amazonaws.com"
        }
      }
    }
  ]
}
```

Для более ограничительных разрешений вы можете ограничить Resource конкретными ARN профилей вывода.

`bedrock:GetInferenceProfile` позволяет Claude Code разрешить [ARN профиля вывода приложения](#map-each-model-version-to-an-inference-profile) в его базовую модель фундамента, которая используется для выбора правильной формы запроса для этой модели.

Если токену не хватает этого разрешения, Claude Code автоматически восстанавливается, повторив попытку один раз с альтернативной формой, поэтому запросы все еще успешны, но каждая новая модель добавляет дополнительный обход туда и обратно. Предоставление разрешения избегает повтора. Это применяется чаще всего к развертываниям `AWS_BEARER_TOKEN_BEDROCK`, где политика токена обычно уже, чем полная роль IAM.

Для получения подробной информации см. [документацию Bedrock IAM](https://docs.aws.amazon.com/bedrock/latest/userguide/security-iam.html).

> [!NOTE]
>
> Создайте выделенную учетную запись AWS для Claude Code, чтобы упростить отслеживание затрат и контроль доступа.

## Окно контекста 1M токенов

Модели Fable, Sonnet 5 и более поздние версии, а также Opus 4.7 и более поздние версии по умолчанию работают с [контекстным окном 1M токенов](https://platform.claude.com/docs/en/build-with-claude/context-windows#context-window-sizes-by-model) на Amazon Bedrock как на Invoke API, так и на [эндпоинте Mantle](#use-the-mantle-endpoint), без необходимости в суффиксе `[1m]`. ARN профиля инференса приложения получает окно 1M, если запись [`modelOverrides`](#map-each-model-version-to-an-inference-profile) сопоставляет с ним его модель. Чтобы вместо этого сохранить окно 200K, установите [`CLAUDE_CODE_DISABLE_1M_CONTEXT=1`](https://code.claude.com/docs/ru/model-config#turn-off-1m-context).

Opus 4.6 и Sonnet 4.6 на Invoke API получают окно 1M, если вы выбираете их вариант `[1m]`. [Мастер установки](#sign-in-with-bedrock) предлагает опцию контекста 1M при закреплении моделей. Чтобы включить его для вручную закрепленной модели вместо этого, добавьте `[1m]` к ID модели. См. [Pin models for third-party deployments](https://code.claude.com/docs/ru/model-config.md#pin-models-for-third-party-deployments) для получения подробной информации, включая способы использования окна 1M без изменения закрепления.

До версии v2.1.287 модели Fable, а также Opus 4.7 и более поздние версии по умолчанию работали с окном 200K на Invoke API и получали там окно 1M с помощью суффикса `[1m]`.

## Уровни обслуживания

[Уровни обслуживания Amazon Bedrock](https://docs.aws.amazon.com/bedrock/latest/userguide/service-tiers-inference.html) позволяют вам выбирать между стоимостью и задержкой. Установите `ANTHROPIC_BEDROCK_SERVICE_TIER` на `default`, `flex` или `priority`:

```bash theme={null}
export ANTHROPIC_BEDROCK_SERVICE_TIER=priority
```

Claude Code отправляет это как заголовок `X-Amzn-Bedrock-Service-Tier` в каждом запросе [Invoke API](https://docs.aws.amazon.com/bedrock/latest/APIReference/API_runtime_InvokeModelWithResponseStream.html) из сессии, в которой задана эта переменная, за исключением [проверок доступа к моделям](#startup-model-checks). Эта настройка не влияет на запросы к [эндпоинту Mantle](#use-the-mantle-endpoint) или через [шлюз Claude apps](https://code.claude.com/docs/ru/claude-apps-gateway). Доступность уровня варьируется по модели и региону.

Чтобы охватить [фоновые сессии](https://code.claude.com/docs/ru/agent-view.md#settings-and-provider), которые вы запускаете из терминала, задайте `ANTHROPIC_BEDROCK_SERVICE_TIER` в блоке [`env`](https://code.claude.com/docs/ru/settings-reference#env) ваших настроек. Эти сессии получают значение, которое вы экспортируете, только если оно было экспортировано в оболочке, запустившей [supervisor](https://code.claude.com/docs/ru/agent-view.md#the-supervisor-process).

## AWS Guardrails

[Amazon Bedrock Guardrails](https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails.html) позволяют вам реализовать фильтрацию контента для Claude Code. Создайте Guardrail в [консоли Amazon Bedrock](https://console.aws.amazon.com/bedrock/) и опубликуйте версию. Включите Cross-Region inference на вашем Guardrail, если вы используете профили вывода между регионами.

Чтобы применить Guardrail через [Claude apps gateway](https://code.claude.com/docs/ru/claude-apps-gateway), следуйте инструкциям в разделе [Применение Amazon Bedrock guardrail](https://code.claude.com/docs/ru/claude-apps-gateway-config.md#apply-an-amazon-bedrock-guardrail). Без Claude apps gateway добавьте заголовки Guardrail в ваш [файл настроек](https://code.claude.com/docs/ru/settings.md).

Пример конфигурации файла настроек:

```json theme={null}
{
  "env": {
    "ANTHROPIC_CUSTOM_HEADERS": "X-Amzn-Bedrock-GuardrailIdentifier: your-guardrail-id\nX-Amzn-Bedrock-GuardrailVersion: 1"
  }
}
```

Когда guardrail блокирует ответ на полпути, уже переданный в потоке текст сохраняется, а ответ завершается сообщением, настроенным в guardrail для заблокированных ответов.

## Используйте конечную точку Mantle

Mantle - это конечная точка Amazon Bedrock, которая обслуживает модели Claude через форму собственного API Anthropic, а не через Amazon Bedrock Invoke API. Она использует те же [учетные данные AWS](#2-configure-aws-credentials) и [`awsAuthRefresh` конфигурацию](#advanced-credential-configuration).

Mantle имеет свои собственные действия IAM с префиксом `bedrock-mantle:`, поэтому действия `bedrock:` в [конфигурации IAM](#iam-configuration) его не охватывают. Предоставьте вашему удостоверению IAM `bedrock-mantle:CreateInference` для вывода и `bedrock-mantle:CountTokens` для подсчета токенов. См. [Making inference requests](https://docs.aws.amazon.com/bedrock/latest/userguide/inference.html) и [Counting tokens](https://docs.aws.amazon.com/bedrock/latest/userguide/count-tokens.html) в документации AWS, а также [справочник авторизации сервиса](https://docs.aws.amazon.com/service-authorization/latest/reference/list_amazonbedrockpoweredbyawsmantle.html) для каждого действия Mantle.

### Включите Mantle

С уже настроенными учётными данными AWS установите `CLAUDE_CODE_USE_MANTLE` и ваш регион AWS:

```bash theme={null}
export CLAUDE_CODE_USE_MANTLE=1
export AWS_REGION=us-east-1
```

Claude Code конструирует URL конечной точки из региона AWS, разрешаемого с той же приоритетностью, что и [Amazon Bedrock выше](#3-configure-claude-code). Чтобы переопределить URL для пользовательской конечной точки или шлюза, установите `ANTHROPIC_BEDROCK_MANTLE_BASE_URL`.

Запустите `/status` внутри Claude Code для подтверждения. Строка поставщика показывает `Amazon Bedrock (Mantle)`, когда Mantle активен.

### Выберите модель Mantle

Mantle использует ID моделей с префиксом `anthropic.` и без суффикса версии, например `anthropic.claude-sonnet-5` или `anthropic.claude-haiku-4-5`. Модели, доступные вашей учетной записи, зависят от того, что было предоставлено вашей организацией; дополнительные ID моделей указаны в ваших материалах по подключению от AWS. Свяжитесь с вашей командой учетной записи AWS, чтобы запросить доступ к разрешенным моделям.

Установите модель с флагом `--model` или с `/model` внутри Claude Code:

```bash theme={null}
claude --model anthropic.claude-haiku-4-5
```

### Запустите Mantle рядом с Invoke API

Модели, доступные вам на Mantle, могут не включать каждую модель, которую вы используете сегодня. Если вы подключаетесь без шлюза, установите как `CLAUDE_CODE_USE_BEDROCK`, так и `CLAUDE_CODE_USE_MANTLE`, чтобы вызывать Mantle и Invoke API из одной сессии. ID моделей, соответствующие формату Mantle, маршрутизируются на Mantle, а все остальные ID моделей идут на Amazon Bedrock Invoke API.

```bash theme={null}
export CLAUDE_CODE_USE_BEDROCK=1
export CLAUDE_CODE_USE_MANTLE=1
```

Чтобы отобразить модель Mantle в средстве выбора `/model`, перечислите ее ID в `availableModels` в вашем [файле параметров](https://code.claude.com/docs/ru/settings.md). Этот параметр также ограничивает средство выбора перечисленными записями. Перечисление `anthropic.claude-haiku-4-5` удаляет простой псевдоним `haiku` из средства выбора, поэтому также перечислите префиксы версий или полные ID для версий, которые вы хотите сохранить доступными. ID Mantle и псевдоним `haiku` разрешаются в одно семейство моделей, поэтому объединение сохраняет только более конкретную запись. См. [Merge behavior](https://code.claude.com/docs/ru/model-config.md#merge-behavior):

```json theme={null}
{
  "availableModels": ["opus", "sonnet", "claude-haiku-4-5", "anthropic.claude-haiku-4-5"]
}
```

Записи с префиксом `anthropic.` добавляются как пользовательские опции средства выбора, а те из них, которые соответствуют формату Mantle, маршрутизируются на Mantle. Замените `anthropic.claude-haiku-4-5` на ID модели, который был предоставлен вашей учётной записи. См. [Restrict model selection](https://code.claude.com/docs/ru/model-config.md#restrict-model-selection) для получения информации о том, как `availableModels` взаимодействует с другими настройками модели.

Когда оба поставщика активны, `/status` показывает `Amazon Bedrock + Amazon Bedrock (Mantle)`.

### Маршрутизируйте Mantle через шлюз

Если ваша организация маршрутизирует трафик модели через централизованный [LLM gateway](https://code.claude.com/docs/ru/llm-gateway), который внедряет учетные данные AWS на стороне сервера, отключите аутентификацию на стороне клиента, чтобы Claude Code отправлял запросы без подписей SigV4 или заголовков `x-api-key`:

```bash theme={null}
export CLAUDE_CODE_USE_MANTLE=1
export CLAUDE_CODE_SKIP_MANTLE_AUTH=1
export ANTHROPIC_BEDROCK_MANTLE_BASE_URL=https://your-gateway.example.com
```

### Переменные окружения Mantle

Эти переменные специфичны для конечной точки Mantle. См. [Environment variables](https://code.claude.com/docs/ru/env-vars.md) для полного списка.

| Переменная | Назначение |
| :- | :- |
| `CLAUDE_CODE_USE_MANTLE` | Включите конечную точку Mantle. Установите на `1` или `true`. |
| `ANTHROPIC_BEDROCK_MANTLE_BASE_URL` | Переопределите URL конечной точки Mantle по умолчанию |
| `CLAUDE_CODE_SKIP_MANTLE_AUTH` | Пропустите аутентификацию на стороне клиента для настроек прокси |
| `ANTHROPIC_SMALL_FAST_MODEL_AWS_REGION` | Переопределите регион AWS для модели класса Haiku (общее с Amazon Bedrock) |

## Устранение неполадок

### Цикл аутентификации с SSO и корпоративными прокси

Если вкладки браузера для входа продолжают открываться при использовании AWS SSO, удалите настройку `awsAuthRefresh` из вашего [файла настроек](https://code.claude.com/docs/ru/settings.md).

Цикл может возникнуть, когда корпоративные VPN или прокси-серверы с проверкой TLS прерывают браузерный поток SSO. Claude Code рассматривает прерванное соединение как ошибку аутентификации. Когда последующий запрос обнаруживает, что учётные данные по-прежнему просрочены, Claude Code повторно запускает `awsAuthRefresh`, который открывает ещё одну вкладку.

Если ваша сетевая среда мешает автоматическим браузерным потокам SSO, используйте `aws sso login` вручную перед запуском Claude Code вместо того, чтобы полагаться на `awsAuthRefresh`.

### Ошибки сертификата за прокси-сервером с проверкой TLS

Claude Code применяет конфигурацию вашего [хранилища сертификатов CA](https://code.claude.com/docs/ru/network-config.md#ca-certificate-store) к своим запросам к AWS, включая:

* Обнаружение модели
* Подсчет токенов
* Вызовы STS и SSO для получения учетных данных роли, которые разрешают ваши учетные данные AWS
* Проверку учетных данных и проверку моделей [мастера установки](#sign-in-with-bedrock)

Для этих запросов корневой сертификат компании в хранилище доверия ОС или пакете `NODE_EXTRA_CA_CERTS` не требует специальной настройки Amazon Bedrock.

До версии v2.1.260 Claude Code применял вашу конфигурацию CA к этим запросам только когда они проходили через настроенный прокси, а при прямом соединении они доверяли только хранилищу сертификатов по умолчанию среды выполнения.

До версии v2.1.261 поиск учетных данных за проверкой моделей мастера установки с опцией **Use credentials already in my environment** по-прежнему доверял только хранилищу сертификатов по умолчанию среды выполнения. За прокси-сервером с проверкой TLS, корневой сертификат которого находится только в хранилище ОС, затронутые запросы завершались с ошибкой `unable to get local issuer certificate`, или мастер показывал модели как `unreachable`, в то время как запросы вывода были успешными. Обновитесь до версии v2.1.261 или более поздней.

### Проблемы с регионом

Если вы столкнулись с проблемами региона:

* Проверьте доступность модели: `aws bedrock list-inference-profiles --region your-region`
* Переключитесь на поддерживаемый регион: `export AWS_REGION=us-east-1`
* Рассмотрите использование профилей вывода для доступа между регионами

Если вы получили ошибку "on-demand throughput isn't supported":

* Укажите модель как ID [профиля вывода](https://docs.aws.amazon.com/bedrock/latest/userguide/inference-profiles-support.html)

### Ошибки потоковой передачи за шлюзом или прокси

Amazon Bedrock передает ответы `InvokeModelWithResponseStream` в двоичном формате event-stream с заголовком `Content-Type: application/vnd.amazon.eventstream`. Шлюз или прокси между Claude Code и Amazon Bedrock должны передавать тело ответа и его заголовки, включая `Content-Type`, так как их отправил Amazon Bedrock.

Если шлюз переписывает `Content-Type` на другое значение, Claude Code отклоняет ответ с ошибкой, которая начинается с `Bedrock streaming response has content-type`, указывая полученное значение. Чаще всего значение переписывается на `text/event-stream` интеграцией, которая повторно передает поток как события, отправляемые сервером. О переменной `CLAUDE_CODE_DISABLE_BEDROCK_CONTENT_TYPE_GUARD`, которую называет сообщение об ошибке, см. [Bedrock streaming response has an unexpected content-type](https://code.claude.com/docs/ru/errors.md#bedrock-streaming-response-has-an-unexpected-content-type).

Если шлюз удаляет или очищает заголовок, Claude Code предполагает, что тело — это поток событий Amazon Bedrock и декодирует его, поэтому тело, которое шлюз передал без изменений, продолжает передаваться потоком.

Если шлюз, который удаляет заголовок, также повторно передает поток как события, отправляемые сервером, Claude Code не может декодировать тело и переходит на более медленный путь без потоковой передачи на каждом ходу: каждый ответ появляется только после его завершения вместо потоковой передачи. В этом случае установите [`CLAUDE_CODE_DISABLE_BEDROCK_CONTENT_TYPE_DEFAULT=1`](https://code.claude.com/docs/ru/env-vars), чтобы Claude Code читал тело как события, отправляемые сервером.

Чтобы исправить ошибку или резервный вариант, настройте шлюз на передачу тела ответа `InvokeModelWithResponseStream` и его заголовка `Content-Type` без изменений.

Шлюз, который преобразует поток в события, отправляемые сервером, больше не обслуживает API Amazon Bedrock. Если он также принимает запросы Anthropic Messages API, подключитесь к нему как к [шлюзу LLM](https://code.claude.com/docs/ru/llm-gateway-connect.md) с `ANTHROPIC_BASE_URL` вместо `CLAUDE_CODE_USE_BEDROCK`.

### Нулевые подсчеты токенов в /context

Команда `/context` подсчитывает токены для каждой группы инструментов, отправляя схемы инструментов в API подсчёта токенов Amazon Bedrock. В версиях Claude Code до v2.1.196 Amazon Bedrock отклонял этот запрос, потому что схемы содержали поля, которые его API подсчёта токенов не принимает, поэтому каждая группа инструментов показывала 0 токенов.

Обновитесь до v2.1.196 или более поздней версии.

### Ошибки конечной точки Mantle

Если `/status` не показывает `Amazon Bedrock (Mantle)` после установки `CLAUDE_CODE_USE_MANTLE`, переменная не достигает процесса. Подтвердите, что она экспортирована в оболочке, где вы запустили `claude`, или установите ее в блоке `env` вашего [файла параметров](https://code.claude.com/docs/ru/settings.md).

Что означает `403` от конечной точки Mantle, зависит от того, называет ли ошибка действие IAM:

* Если ошибка называет действие `bedrock-mantle:`, предоставьте вашему удостоверению IAM это действие.
* Если ошибка не называет никакого действия и ваши учетные данные действительны, вашей учетной записи AWS не был предоставлен доступ к запрошенной модели. Свяжитесь с вашей командой учетной записи AWS, чтобы запросить доступ.

`400`, который называет ID модели, означает, что эта модель не обслуживается на Mantle. Mantle имеет свой собственный набор моделей, отдельный от стандартного каталога Amazon Bedrock, поэтому ID профилей вывода, такие как `us.anthropic.claude-sonnet-4-6`, не работают.

Чтобы устранить ошибку:

* **Без шлюза**: используйте [ID в формате Mantle](#select-a-mantle-model), который обслуживает Mantle, или [запустите Mantle вместе с Invoke API](#run-mantle-alongside-the-invoke-api), чтобы отправлять ID в других форматах в этот API.
* **Через шлюз**: узнайте у его оператора, какие ID моделей использовать.

## Дополнительные ресурсы

* [Документация Amazon Bedrock](https://docs.aws.amazon.com/bedrock/)
* [Цены Amazon Bedrock](https://aws.amazon.com/bedrock/pricing/)
* [Профили вывода Amazon Bedrock](https://docs.aws.amazon.com/bedrock/latest/userguide/inference-profiles-support.html)
* [Burndown токенов Amazon Bedrock и квоты](https://docs.aws.amazon.com/bedrock/latest/userguide/quotas-token-burndown.html)
* [Claude Code на Amazon Bedrock: Quick Setup Guide](https://builder.aws.com/content/2tXkZKrZzlrlu0KfH8gST5Dkppq/claude-code-on-amazon-bedrock-quick-setup-guide)
* [Claude Code Monitoring Implementation (Amazon Bedrock)](https://github.com/aws-solutions-library-samples/guidance-for-claude-code-with-amazon-bedrock/blob/main/assets/docs/MONITORING.md)
