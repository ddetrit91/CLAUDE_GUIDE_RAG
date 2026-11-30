> ## Documentation Index
> Fetch the complete documentation index at: https://code.claude.com/docs/llms.txt
> Use this file to discover all available pages before exploring further.

# Устранение неполадок PR Steward

> Исправьте ситуацию, когда PR Steward не запустился, остановился или приостановился на pull request в GitHub, и разберитесь с сообщениями, которые видит Owner во время настройки

Когда [PR Steward](https://code.claude.com/docs/ru/pr-steward.md) ведет себя на pull request не так, как вы ожидаете, сначала поищите его комментарий. Если PR Steward оставил комментарий, [найдите этот комментарий](#pr-steward-posted-a-comment-that-says-why). Если он ничего не оставил на pull request, проверьте, [почему он не запустился](#pr-steward-didn’t-start-on-a-pull-request).

## PR Steward не запустился на pull request

Некоторые причины не оставляют ничего на pull request, поэтому проверьте каждый из этих разделов.

### PR Steward не ответил на ваш комментарий

Если вы написали комментарий `@claude steward` на github.com, а PR Steward не запустился, посмотрите на свой комментарий:

| Что вы видите | Что проверить |
| :- | :- |
| Нет реакции 👀 | Что это новый комментарий, а не отредактированный, и что у вас есть доступ на запись |
| Есть реакция 👀, но после нее не появилась метка `claude-pr-steward-watching` | Что команда стоит в начале комментария верхнего уровня. Затем проверьте остальные разделы в [PR Steward не запустился на pull request](#pr-steward-didn’t-start-on-a-pull-request) |

### Pull request, на которых PR Steward не запускается

Проверьте, не относится ли ваш pull request к тем, которые PR Steward пропускает:

| Причина | Что делать |
| :- | :- |
| Pull request является черновиком | Отметьте его как готовый к ревью. О работе с черновиками см. [**Include my draft PRs**](https://code.claude.com/docs/ru/pr-steward-pull-requests.md#choose-what-pr-steward-works-on) |
| Pull request создан из форка, открыт ботом, или у его автора нет доступа на запись в репозиторий | PR Steward на таких не запускается |
| Описание содержит `<!-- claude-pr-steward-disable -->` | Удалите маркер из описания, затем напишите комментарий `@claude steward` |
| Другая сессия Claude уже отслеживает pull request, например облачная сессия с включенным [auto-fix](https://code.claude.com/docs/ru/claude-code-on-the-web.md#auto-fix-pull-requests) | Отключите auto-fix в этой сессии, затем снова напишите комментарий `@claude steward` |

### Настройка не дает PR Steward запуститься

Настройка может помешать запуску PR Steward:

| Причина | Что делать |
| :- | :- |
| Для репозитория [установлен режим **Manual**](https://code.claude.com/docs/ru/pr-steward-setup.md#choose-when-pr-steward-starts-in-each-repository), или [ваш собственный параметр](https://code.claude.com/docs/ru/pr-steward-pull-requests.md#turn-off-or-limit-pr-steward-on-all-your-pull-requests) имеет значение **Off** или **Only when tagged** | Напишите комментарий `@claude steward` |
| Pull request принадлежит коллеге, и его собственный параметр имеет значение **Off** | Попросите его написать комментарий `@claude steward` |
| PR Steward отключен для репозитория или для аккаунта GitHub автора | Попросите [Owner](https://code.claude.com/docs/ru/server-managed-settings.md#access-control) вашей организации Claude [добавить репозиторий](https://code.claude.com/docs/ru/pr-steward-setup.md#turn-on-pr-steward-and-add-repositories) или изменить, [для каких авторов работает PR Steward](https://code.claude.com/docs/ru/pr-steward-setup.md#limit-which-authors-pr-steward-works-for) |

Чтобы подтвердить последнюю причину, попросите автора открыть свою [страницу настроек PR Steward](https://claude.ai/settings/claude-code#pr-steward). На ней отображается баннер, если ваша организация отключила PR Steward. Баннер также отображается, если подключенный там аккаунт GitHub исключен.

### За короткое время открыто много pull request

Если PR Steward запустился на многих pull request в вашей организации за короткое время, напишите комментарий `@claude steward`. Если метка `claude-pr-steward-watching` все равно не появляется, напишите комментарий еще раз позже.

## PR Steward оставил комментарий с объяснением причины

Найдите текст комментария PR Steward в одной из этих таблиц.

### Комментарии, когда PR Steward не может запуститься

Если PR Steward оставил комментарий и не запустился, найдите здесь текст комментария:

| Текст комментария | Что делать |
| :- | :- |
| `PR Steward didn't start: only someone with write access` | Попросите человека с доступом на запись добавить метку `claude-pr-steward-watching` или написать комментарий `@claude steward` |
| `PR Steward hasn't started: your organization has no extra usage available` | Попросите Owner добавить кредиты использования или повысить лимит расходов в [**Organization settings > Usage**](https://claude.ai/admin-settings/usage). Если вы просили PR Steward запуститься, он запустится, когда вы попросите снова. В противном случае он запустится при следующем push |
| `PR Steward hasn't started: billing for PR Steward isn't set up` | Попросите Owner выбрать репозиторий, где PR Steward включен, и [изменить его настройку **Steward**](https://code.claude.com/docs/ru/pr-steward-setup.md#choose-when-pr-steward-starts-in-each-repository) на любой вариант, кроме **Off**. Затем ее можно сразу вернуть обратно |
| `PR Steward hasn't started: your Claude organization hasn't picked where it runs yet` | Попросите Owner [выбрать окружение для PR Steward](https://code.claude.com/docs/ru/pr-steward-setup.md#choose-the-environment-pr-steward-runs-in), затем напишите комментарий `@claude steward` |
| `PR Steward hasn't started: it can't use the environment that your Claude organization picked for it` | Попросите Owner [выбрать другое окружение для PR Steward](https://code.claude.com/docs/ru/pr-steward-setup.md#choose-the-environment-pr-steward-runs-in), затем напишите комментарий `@claude steward` |
| `PR Steward hasn't started: the self-hosted runners it would run on need Claude Code 2.1.317 or newer` | Попросите того, кто управляет вашим [самостоятельно размещенным окружением](https://code.claude.com/docs/ru/pr-steward-setup.md#run-pr-steward-in-a-self-hosted-environment), [обновить его раннеры](https://code.claude.com/docs/ru/self-hosted-environments-deploy.md#pin-the-version), затем напишите комментарий `@claude steward` |
| `Claude PR Steward couldn't start, so it isn't watching this pull request` | Добавьте метку или напишите комментарий `@claude steward`, чтобы попробовать снова |
| `Claude PR Steward couldn't start on this pull request because the setup script` | Попросите того, кто может редактировать [окружение, в котором работает PR Steward](https://code.claude.com/docs/ru/pr-steward-setup.md#choose-the-environment-pr-steward-runs-in), исправить его скрипт настройки, затем снова запустите PR Steward |
| `this repository has PR Steward enabled in more than one Claude workspace` | Попросите Owner оставить репозиторий в одной организации Claude и удалить его из остальных |

### Комментарии, когда PR Steward останавливается или приостанавливается

Если PR Steward оставил комментарий, а затем остановился или приостановился, найдите здесь начальные слова комментария:

| Текст комментария | Что это значит | Что делать |
| :- | :- | :- |
| `PR Steward is paused on this pull request` | Кредиты использования закончились, пока PR Steward работал, или настройка биллинга не завершена, как указано в комментарии | Попросите Owner добавить кредиты использования или повысить лимит расходов либо завершить настройку биллинга, как описано в комментарии. PR Steward возобновит работу при следующем push или комментарии |
| `Claude PR Steward stopped watching this pull request: this session's spend reached the repository's PR Steward budget` | Эта сессия достигла [лимита расходов](https://code.claude.com/docs/ru/pr-steward-setup.md#set-pr-steward’s-spend-limits), установленного для репозитория | Завершите оставшуюся работу самостоятельно или снова добавьте метку `claude-pr-steward-watching`, чтобы запустить новую сессию |
| `Claude PR Steward stopped watching this pull request because your organization's PR Steward settings no longer cover it` | Owner отключил PR Steward или удалил репозиторий либо автора | После того как настройки снова будут распространяться на этот pull request, добавьте метку или напишите комментарий `@claude steward` |
| `Claude PR Steward stopped watching this pull request because for <N> days no person has commented or reviewed here` | Ни один человек не оставлял комментариев и ревью, и никто, кроме PR Steward, не делал push в течение указанного в комментарии числа дней | Добавьте метку или напишите комментарий `@claude steward` |

## Auto-fix недоступен

В репозитории, где PR Steward работает с вашими pull request, переключатель **Auto-fix** в облачной сессии недоступен. Если вы попросите выполнить auto-fix для pull request, который отслеживает PR Steward, запрос завершится ошибкой. На claude.ai/code отображается сообщение `PR Steward is already watching this PR.` Чтобы использовать [auto-fix](https://code.claude.com/docs/ru/claude-code-on-the-web.md#auto-fix-pull-requests) в этом репозитории, отключите PR Steward для себя:

* **Для последующих pull request**: установите [ваш собственный параметр PR Steward](https://code.claude.com/docs/ru/pr-steward-pull-requests.md#turn-off-or-limit-pr-steward-on-all-your-pull-requests) в значение **Off**; это распространяется на ваши pull request во всех репозиториях
* **Для pull request, который PR Steward уже отслеживает**: также [остановите PR Steward на нем](https://code.claude.com/docs/ru/pr-steward-pull-requests.md#start-or-stop-pr-steward-on-one-pull-request)

## Сообщения при настройке PR Steward

Во время [настройки PR Steward](https://code.claude.com/docs/ru/pr-steward-setup.md) на странице [**Claude Ship**](https://claude.ai/admin-settings/claude-ship) вы можете увидеть следующие сообщения:

| Что вы видите | Что делать |
| :- | :- |
| **The GitHub connector is not enabled for your organization.** | Включите коннектор в [**Organization settings > Connectors**](https://claude.ai/admin-settings/connectors) |
| Репозитория нет в списке репозиториев, когда вы нажимаете **Add** | Перейдите в [**Organization settings > Git providers**](https://claude.ai/admin-settings/source-control), установите [Claude GitHub App](https://github.com/apps/claude) в вашу организацию GitHub и включите в него репозиторий |
| Сообщение о том, что ваш аккаунт GitHub «cannot push to that repository» или что для его добавления «needs write access» | Подключите аккаунт, который может делать push, или попросите Owner, который может делать push, сделать это |
| `PR Steward can't be enabled right now: billing setup is temporarily unavailable` | Повторите попытку через несколько минут |
| **PR Steward isn’t available for your organization.** | Проверьте [требования](https://code.claude.com/docs/ru/pr-steward.md#availability). Если для [**Runs for**](https://code.claude.com/docs/ru/pr-steward-setup.md#turn-on-pr-steward-and-add-repositories) выбрано **Listed users only**, добавьте имя пользователя |
| **PR Steward is on but not watching any repositories yet.** | [Включите PR Steward для репозитория](https://code.claude.com/docs/ru/pr-steward-setup.md#turn-on-pr-steward-and-add-repositories) |

## Связанные ресурсы

* [Работа с PR Steward на pull request](https://code.claude.com/docs/ru/pr-steward-pull-requests.md)
* [Настройка PR Steward](https://code.claude.com/docs/ru/pr-steward-setup.md)
* [PR Steward](https://code.claude.com/docs/ru/pr-steward.md)
