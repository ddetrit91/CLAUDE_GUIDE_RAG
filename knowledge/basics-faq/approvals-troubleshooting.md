> ## Documentation Index
> Fetch the complete documentation index at: https://code.claude.com/docs/llms.txt
> Use this file to discover all available pages before exploring further.

# Устранение неполадок Claude Approvals

> Исправьте проверку Claude Approvals, которая не появилась или не проходит, файл политики, который Approvals отклоняет, и классификатор, который не дает ответа

[Claude Approvals](https://code.claude.com/docs/ru/approvals.md) — это проверка в pull request на GitHub, которая сообщает, кто еще должен дать одобрение. Начните отсюда, если проверка не появилась или не проходит, если Approvals отклоняет файл политики или если классификатор не дает ответа.

Если у проверки **Claude Approvals** в вашем pull request заголовок, который здесь не рассматривается, см. раздел [Как узнать статус одобрения и что делать дальше](https://code.claude.com/docs/ru/approvals-pull-requests.md#find-your-approval-status-and-what-to-do-next).

## Проверка Claude Approvals не появилась

Когда [Claude Approvals](https://code.claude.com/docs/ru/approvals.md) не может запуститься, он может вообще ничего не опубликовать.

### Проверьте pull request и файл политики

Начните с причин, которые вы можете проверить самостоятельно:

| Причина | Что делать |
| :- | :- |
| Pull request является черновиком | Отметьте его как готовый к ревью |
| [Файл политики](https://code.claude.com/docs/ru/approvals-policy.md#where-to-put-a-policy-file) находится не там, где его ищет Approvals | Поместите его в `.claude/approvals.yml` в корне репозитория, в ветке по умолчанию, с `version: 1` |
| После слияния файла ничего не произошло | Отправьте коммит в pull request |
| Политика находится в режиме наблюдения, а pull request нацелен на ветку, отличную от ветки по умолчанию | Проверка не появится, за исключением случаев, когда pull request изменяет файл политики или классификатора |
| Политика применяется принудительно, и ни одно правило не охватывает ни один файл, который изменяет pull request | См. раздел [что происходит, когда ни одно правило не охватывает файл](https://code.claude.com/docs/ru/approvals-policy.md#how-rules-combine-into-one-verdict) |

### Claude оставил комментарий, а проверки Approvals нет

Найдите текст комментария Claude и выполните действие, указанное рядом с ним:

| Комментарий гласит | Что делать |
| :- | :- |
| Approvals "did not run on this change" | Сделайте то, что сказано в комментарии. Одна из причин — pull request, который перемещает файл внутрь путей, охватываемых правилами политики, или за их пределы. Выполните такое перемещение в двух pull request: один добавляет файл под новым именем, а другой удаляет старый |
| "More than one Claude organization is connected to this GitHub account" | Попросите владельца (Owner) организации Claude, которая должна запускать Approvals, нажать **Connect** рядом с организацией GitHub этого репозитория на странице [**Organization settings > Claude Ship**](https://claude.ai/admin-settings/claude-ship). Затем отправьте коммит |

### Попросите владельца проверить вашу организацию Claude

Попросите владельца (Owner) проверить каждый из следующих пунктов для вашей организации Claude:

| Что проверить | Где |
| :- | :- |
| Соответствует ли организация требованиям | [Доступность](https://code.claude.com/docs/ru/approvals.md#availability) |
| Имеет ли [Claude GitHub App](https://github.com/apps/claude) доступ к репозиторию и связано ли оно | [**Organization settings > Git providers**](https://claude.ai/admin-settings/source-control) |
| Не отключен ли здесь Approvals | Столбец **Approvals** и строка **Approve** на странице [**Organization settings > Claude Ship**](https://claude.ai/admin-settings/claude-ship) |

### Проверьте наличие списка разрешённых IP-адресов GitHub

GitHub отклоняет запросы Approvals с адреса, которого нет в списке разрешённых IP-адресов организации, из-за чего может не появиться ни проверки, ни комментария.

Спросите владельца организации GitHub или enterprise, к которой относится репозиторий, ограничивает ли она доступ по IP-адресу. Если да, попросите владельца разрешить все исходящие адреса Anthropic, как описано в разделе [Списки разрешённых адресов GitHub и брандмауэры](https://code.claude.com/docs/ru/network-config.md#github-allow-lists-and-firewalls). После того как адреса будут разрешены, отправьте коммит в свой pull request.

## Approvals не проходит после того, как вы разрешили ветку обсуждения ревью

Проверьте, указаны ли вы в списке [`findings`](https://code.claude.com/docs/ru/approvals-policy#findings) вашей политики.

Если ваше разрешение не засчитывается, отправьте исправление или попросите кого-нибудь из списка разрешить ветку обсуждения.

## Approvals пройден, но GitHub по-прежнему блокирует слияние

Прочитайте правило, которое указано в блоке слияния GitHub. Если оно требует ревью, значит, правила ветки GitHub требуют ревью, которого не требует политика, поэтому попросите кого-нибудь, кроме автора, одобрить изменения в ревью GitHub. О том, что учитывает GitHub, см. раздел [Обязательные ревью и CODEOWNERS](https://code.claude.com/docs/ru/approvals-github-rules.md#required-reviews-and-codeowners).

## Исправление файла политики, который Approvals отклоняет

Найдите заголовок проверки **Claude Approvals** в этой таблице:

| Заголовок | Проблемная копия | Сообщения | Что делать |
| :- | :- | :- | :- |
| **This change breaks a policy file** | Копия самого pull request | **Policy files in this change**, в сводке проверки | Исправьте ее в этом pull request |
| **Default branch policy file cannot be used**, **Default branch policy file must be version 1**, **Default branch policy file is too large** | Корневой файл политики в ветке по умолчанию | Сводка проверки | Исправьте его в новом pull request из ветки этого репозитория. Его раздел **Policy files in this change** показывает, загружается ли новая копия. Проверка этого pull request завершится неудачей, как и проверка любого pull request, как в режиме наблюдения, так и в режиме принудительного применения. Если ветка требует эту проверку, попросите кого-нибудь, кто может обходить правила ветки, выполнить слияние |
| **A policy file cannot be used** | Файл политики каталога в ветке по умолчанию | Сводка проверки | Исправьте его так же, как корневой файл политики |

После слияния исправления подождите пять минут, затем оставьте комментарий [`@claude approvals rerun`](https://code.claude.com/docs/ru/approvals-pull-requests#comment-commands-for-approvals) в каждом открытом pull request, проверка которого не обновилась. Для pull request из форка [сначала прочитайте изменение и добавьте полный SHA последнего коммита](https://code.claude.com/docs/ru/approvals-pull-requests.md#pull-requests-from-forks-and-outside-contributors).

### Сообщения об отклонении файла политики

Одно отклонение делает весь файл политики непригодным для использования, а предупреждение ни к какому сбою не приводит.

Найдите здесь начало вашего сообщения:

| Сообщение | Исправление |
| :- | :- |
| "no key of this name is read at this place" | Сверьте написание ключа и его уровень с разделами [Ключи верхнего уровня](https://code.claude.com/docs/ru/approvals-policy.md#top-level-keys) и [Ключи правил](https://code.claude.com/docs/ru/approvals-policy.md#rule-keys) |
| "this names no fact and no usable classifier" | Сверьте имя с [фактами](https://code.claude.com/docs/ru/approvals-policy.md#if). Для `repo/<name>` проверьте, что `.claude/classifiers/<name>/def.yml` загружается — рядом с файлом политики или в каталоге выше него |
| "a condition has no NOT" | Напишите противоположный оператор |
| "a login goes in single quotes inside a condition" | Если слово является логином, заключите его в одинарные кавычки, как в `"pr/opened_by = 'ana-acme'"`. Для бота напишите `bot:` и его имя без кавычек, как в `"pr/opened_by = bot:dependabot"` |
| "no local has this name" | Определите local в этом файле или в файле политики выше него. Указывайте логин или команду без `@` |
| "this is not YAML" | Поищите рядом со строкой, указанной в сообщении, незакрытую кавычку или скобку либо символ табуляции. Используйте для отступов пробелы |

## Классификатор не дал ответа или его определение отклонено

Чтобы увидеть состояние каждого запуска [классификатора](https://code.claude.com/docs/ru/approvals-classifiers.md) и причину отсутствия ответа, откройте **Classifier results** в комментарии Claude в pull request:

* **Запуск исчерпал свой бюджет**: разделите pull request или увеличьте `time` или `cost`, которые ниже своего [максимума](https://code.claude.com/docs/ru/approvals-classifiers.md#budget)
* **Запуску нужно было прочитать больше, чем может обработать один запуск**, например большой diff: попробуйте pull request меньшего размера

Затем найдите здесь заголовок проверки **Claude Approvals**:

| Заголовок | Что делать |
| :- | :- |
| **A classifier definition is not valid** или **This change breaks a policy file**, где файл политики указывает этот классификатор | Исправьте определение в этом pull request. Сообщения об отклонении находятся в разделе **Policy files in this change** |
| **A classifier's definition cannot be used** | Исправьте определение в ветке по умолчанию. Pull request, который его изменяет, показывает, почему оно отклонено |
| **Cannot evaluate: classifier outside advisory** | При наличии файла политики в подкаталоге некоторые пользовательские классификаторы [допустимы только в `advisory`](https://code.claude.com/docs/ru/approvals-policy#policy-files-in-subdirectories). Переместите классификатор туда |
| **repo/change\_risk reached its run limit** с именем вашего классификатора или **A classifier reached its run limit** | Отправьте изменение в diff. Или оставьте комментарий `@claude approvals rerun` для еще одного запуска, который может сбросить результаты всех классификаторов, в том числе успешные |

## Связанные ресурсы

* [Работа с Claude Approvals в pull request](https://code.claude.com/docs/ru/approvals-pull-requests.md): заголовки проверок и команды в комментариях
* [Настройка Claude Approvals](https://code.claude.com/docs/ru/approvals-setup.md): требования, начальная политика и обязательная проверка
* [Справочник по файлу политики Claude Approvals](https://code.claude.com/docs/ru/approvals-policy.md): ключи файла политики
