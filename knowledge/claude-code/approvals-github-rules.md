> ## Documentation Index
> Fetch the complete documentation index at: https://code.claude.com/docs/llms.txt
> Use this file to discover all available pages before exploring further.

# Claude Approvals и ваши правила GitHub

> Узнайте, как проверка Claude Approvals работает с обязательными ревью, CODEOWNERS и очередями слияния, что может быть слито без участия человека и кто может изменить политику

[Claude Approvals](https://code.claude.com/docs/ru/approvals.md) добавляет проверку к pull request в GitHub, которые оценивает. Проверка сообщает, кто должен одобрить pull request, согласно [политике](https://code.claude.com/docs/ru/approvals-policy.md) — файлу в вашем репозитории. Проверка блокирует слияние, только если вы сделаете её обязательной проверкой в GitHub, а что будет слито, решают правила вашей ветки.

Если вы администрируете репозиторий или проверяете его безопасность, убедитесь, как ваша политика и настройки GitHub работают вместе, прежде чем [применять политику](https://code.claude.com/docs/ru/approvals-setup.md#enforce-your-policy-and-require-claude-approvals):

* **[Слияния без ревью человеком](#merges-without-human-review)**: настройки, которые позволяют слить pull request без какого-либо ревью, кроме ревью его автора, и правило, требующее человека, который не является автором
* **[Обязательные ревью и CODEOWNERS](#required-reviews-and-codeowners)**: как собственные правила ревью GitHub учитывают одобряющее ревью Claude и что следует настроить
* **[Автослияние и очереди слияния](#auto-merge-and-merge-queues)**: что может быть слито без каких-либо действий с чьей-либо стороны
* **[Кто может изменить или ослабить политику](#who-can-change-or-loosen-a-policy)**: кто может редактировать файл политики, отменить требование проверки или повлиять на ответ классификатора

## Слияния без ревью человеком

При включённом Approvals pull request может быть слит, если на него не посмотрел никто, кроме автора, или вообще никто, если его написал бот. Это возможно, если GitHub не требует проверку **Claude Approvals**. Это также возможно, если проверка проходит без участия кого-либо, кроме автора, например при:

* `seats: 0`
* `seats: 1`, которое может заполнить автор
* [Списке `from`](https://code.claude.com/docs/ru/approvals-policy#people-lists), который допускает ботов
* Машинном пользователе — учётной записи пользователя, которой управляет скрипт или агент, — который [может считаться человеком](https://code.claude.com/docs/ru/approvals-policy.md#whether-a-pull-request’s-author-counts)
* [`reuse`](https://code.claude.com/docs/ru/approvals-policy#reuse), который сохраняет места после push
* Файлах, на которые не распространяется ни одно правило, когда GitHub считает нейтральный результат успешным
* Условии, которое читает ответ [классификатора](https://code.claude.com/docs/ru/approvals-classifiers.md), в `if` правила, `if` переопределения или в `reuse`. На такой ответ [может повлиять текст pull request](#classifier-answers-that-a-pull-request-can-steer)

Push напрямую в ветку по умолчанию не получает проверки. Требуйте для неё pull request в GitHub.

[Одобряющее ревью](https://code.claude.com/docs/ru/approvals.md#find-claude-approvals-on-a-pull-request) Claude может удовлетворить правилу ветки GitHub, которое требует одного одобрения.

### Требование человека, который не является автором

Чтобы проверка **Claude Approvals** требовала одного человека, не являющегося автором, для каждого пути, добавьте правило из этого файла в корневой [файл политики](https://code.claude.com/docs/ru/approvals-policy.md), который вы [применяете](https://code.claude.com/docs/ru/approvals-setup.md#enforce-your-policy-and-require-claude-approvals):

```yaml theme={null}
# .claude/approvals.yml
version: 1
rules:
  - purpose: "A change takes one person who isn't an author."
    paths: ["**"]
    nested: inherit
    verdict:
      claude: comments
      seats: [{ count: 1, from: [humans, "!pr/authors"] }]
    advisory: [claude/code_review]
```

Каждая часть этого правила выполняет свою задачу:

| Часть правила | Что она делает |
| :- | :- |
| Нет `if` или `override` | Никакой ответ классификатора не изменяет правило |
| `claude: comments` | Approvals не публикует одобрение Claude |
| `nested: inherit` | Правило также применяется в [файлах политики в подкаталогах](https://code.claude.com/docs/ru/approvals-policy.md#policy-files-in-subdirectories) |
| `humans` | [Машинный пользователь](https://code.claude.com/docs/ru/approvals-policy.md#whether-a-pull-request’s-author-counts) — учётная запись пользователя, которой управляет скрипт или агент, — может заполнить это место. Чтобы исключить его, добавьте его логин, например `[humans, "!pr/authors", "!acme-ci"]` |
| `"!pr/authors"` | Исключает авторов pull request. Для [pull request из форка](https://code.claude.com/docs/ru/approvals-pull-requests.md#pull-requests-from-forks-and-outside-contributors) ни одно одобрение не засчитывается для этого места |
| `advisory` | [Сохраняет автоматические Code Review](https://code.claude.com/docs/ru/approvals.md#keep-automatic-code-reviews) |

Для путей, которым нужно больше людей, скопируйте правило, сузьте `paths` и увеличьте `count`.

## Обязательные ревью и CODEOWNERS

Проверьте, как каждая настройка GitHub работает вместе с вашей политикой и что следует настроить:

| Настройка GitHub | Как она работает с Approvals | Что делать |
| :- | :- | :- |
| Обязательные одобрения | GitHub может засчитать одобряющее ревью Claude как одно одобрение. GitHub не засчитывает автора, заполнившего место, или комментарий [`@claude approve`](https://code.claude.com/docs/ru/approvals-pull-requests#comment-commands-for-approvals) | Там, где вы требуете проверку **Claude Approvals**, требуйте в GitHub не более одного одобрения, а дополнительных людей запрашивайте в `seats`. В противном случае pull request может оставаться заблокированным после прохождения проверки **Claude Approvals** |
| CODEOWNERS | Правило ветки может требовать ревью от Code Owner | Чтобы указать владельцев в политике, используйте [список людей](https://code.claude.com/docs/ru/approvals-policy.md#people-lists) в `seats` для их путей |
| Устаревшие одобрения | Claude публикует одобряющее ревью для одного коммита, и GitHub может продолжать засчитывать это ревью, пока оно не будет отклонено. Обычно Approvals просит GitHub отклонить ревью, когда Approvals оценивает следующий push, и GitHub может [отказать](https://code.claude.com/docs/ru/approvals-pull-requests.md#approvals-waits-for-people) | Там, где GitHub требует одобрений, включите **Dismiss stale pull request approvals when new commits are pushed** или **Require approval of the most recent reviewable push** |

## Автослияние и очереди слияния

Если вы используете автослияние GitHub или очередь слияния с политикой, которая не требует одобрения человека, изменение может быть слито без каких-либо действий с чьей-либо стороны. Чтобы проверка требовала человека, не являющегося автором, для каждого пути, [добавьте это правило](#ask-for-a-person-who-isn’t-an-author) и сделайте проверку **Claude Approvals** обязательной.

Approvals не оценивает коммиты, которые создаёт очередь слияния:

* **Коммиты очереди**: обычно Approvals помечает их как прошедшие с заголовком **Stamped for merge queue**, за исключением pull request, который оценивался только в [режиме наблюдения](https://code.claude.com/docs/ru/approvals-pull-requests.md#approvals-in-observe-mode)
* **Попадание в очередь**: это решает собственное правило GitHub, обычно после прохождения обязательных проверок pull request. Pull request также может попасть в очередь, пока проверка ещё выполняется. Если после этого проверка не пройдёт, удалите pull request из очереди
* **Pull request, которые только наблюдались**: после того как вы начнёте применять политику, [перезапустите проверку](https://code.claude.com/docs/ru/approvals-setup.md#enforce-your-policy-and-require-claude-approvals) для каждого открытого pull request, прежде чем ставить его в очередь. Пока его последний коммит не пройдёт проверку по политике, его коммит в очереди обычно не получает проверки, а там, где проверка обязательна, он может ожидать в очереди
* **Разрешение приложения**: попросите владельца вашей организации GitHub принять [разрешение **Merge queues**](https://code.claude.com/docs/ru/github-actions.md#github-app-permissions) для Claude GitHub App. Без него коммиты очереди не получают проверки, поэтому там, где GitHub требует проверку, записи в очереди ожидают

## Кто может изменить или ослабить политику

Политика — это файл в вашем репозитории, поэтому то, кто может её изменить, определяют ваши разрешения в GitHub.

| Кто | Что он может делать |
| :- | :- |
| Любой, кто может выполнять слияние в ветку по умолчанию | Изменить файл политики. Файл политики является [защищённым файлом](https://code.claude.com/docs/ru/approvals-policy.md#protected-files): pull request, который его изменяет, может потребовать человека с правом записи, и им может быть автор pull request. [Машинный пользователь](https://code.claude.com/docs/ru/approvals-policy.md#whether-a-pull-request’s-author-counts) считается человеком |
| Администратор репозитория GitHub | Отменить требование проверки **Claude Approvals** в собственных правилах веток репозитория |
| Любой, кто может обойти каждое правило, требующее проверку | Выполнить слияние в обход проверки |
| [Роль Owner](https://code.claude.com/docs/ru/server-managed-settings.md#access-control) в организации Claude | [Отключить Approvals](https://code.claude.com/docs/ru/approvals-setup.md#turn-off-approvals) для организации GitHub, репозитория, в диалоге **Edit** которого отображается **Claude Approvals**, или для всей организации Claude |

### Ответы классификатора, на которые может повлиять pull request

Approvals применяет файлы политики и ваши определения классификаторов из ветки по умолчанию. [Текст автора](https://code.claude.com/docs/ru/approvals-classifiers.md#what-a-classifier-run-can-read-and-change) pull request может повлиять на ответ классификатора.

Там, где `if` правила, `if` переопределения или условие `reuse` читает ответ, изменённый под влиянием ответ может снизить требования к pull request. Чтобы требовать одного человека, не являющегося автором, для каждого пути, [добавьте это правило](#ask-for-a-person-who-isn’t-an-author).

## Связанные ресурсы

* [Настройка Claude Approvals](https://code.claude.com/docs/ru/approvals-setup.md): применение политики и требование проверки **Claude Approvals**
* [Справочник по файлу политики Claude Approvals](https://code.claude.com/docs/ru/approvals-policy.md): места, списки людей и защищённые файлы
* [Классификаторы Claude Approvals](https://code.claude.com/docs/ru/approvals-classifiers.md): что может читать и изменять запуск классификатора
