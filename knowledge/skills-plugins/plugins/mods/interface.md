> ## Documentation Index
> Fetch the complete documentation index at: https://code.claude.com/docs/llms.txt
> Use this file to discover all available pages before exploring further.

# Рисование в интерфейсе с помощью мода

> Рисуйте панели, полосу над промптом, кнопки и текстовые поля из мода Claude Code, обрабатывайте нажатия и ввод, и сохраняйте состояние между перерисовками и сессиями.

Мод может рисовать свой собственный интерфейс в Claude Code и изменять части интерфейса, которые уже рисует Claude Code. Каждое место, где мод может рисовать, называется [сайтом рендеринга](https://code.claude.com/docs/ru/plugins/mods/reference.md#render-sites), например панель, полоса над промптом или спиннер. Claude Code вызывает событие [`ui.render`](https://code.claude.com/docs/ru/plugins/mods/reference#interface) каждый раз, когда собирается рисовать сайт рендеринга, и ваш хук для этого события возвращает то, что нужно рисовать там.

На этой карте показано, где мод может рисовать в сессии терминала:

![Карта сессии терминала Claude Code в полноэкранном режиме отрисовки. Мод может добавить панель в виде боковой панели справа, всплывающее уведомление в правом верхнем углу транскрипта, строку лога в транскрипте, полосу над промптом и строку состояния под промптом. Мод может перерисовывать сообщения, строки вызовов инструментов и спиннер. Промпт принадлежит самому Claude Code.](https://mintcdn.com/claude-code/dgiVO_Od1X1faduV/images/mods-screen-map.svg?fit=max\&auto=format\&n=dgiVO_Od1X1faduV\&q=85\&s=5fda26b6609c62b68c6f9e528c1590ea)

В более узком терминале панель находится над промптом вместо того, чтобы находиться рядом с транскриптом.

Создайте свой [первый мод](https://code.claude.com/docs/ru/plugins/mods/create.md) перед тем, как начать здесь. Начните с рабочего примера, который создает панель с двумя вкладками и счетчиком, затем прочитайте раздел для каждой части, которую вы хотите изменить.

> [!NOTE]
>
> Чтобы найти одно свойство или ограничение, см. [справку](https://code.claude.com/docs/ru/plugins/mods/reference.md#render-sites).

## Создание панели с вкладками

В этом разделе вы создаете мод, который добавляет команду `/hello-tabs`, и команда открывает панель. Панель — это боковая панель рядом с транскриптом в широком полноэкранном терминале или обрамленная область над промптом в противном случае. Эта панель показывает две вкладки, и вторая вкладка имеет кнопку, которая добавляет единицу к счетчику. Счет остается там после перезагрузки Claude Code.

Готовый мод выглядит так. Запись открывает панель, переключается на вторую вкладку, нажимает кнопку несколько раз и возвращается на первую вкладку:

<video autoPlay muted loop playsInline controls src="https://mintcdn.com/claude-code/dgiVO_Od1X1faduV/images/mods-hello-tabs-light.mp4?fit=max&auto=format&n=dgiVO_Od1X1faduV&q=85&s=49d520094d87b5b44bfe50fa49677f06" aria-label="The /hello-tabs command is typed at the Claude Code prompt and a framed pane opens above it, with '1: One' and '2: Two' across the top and the text 'This is the first tab.' The second tab shows an 'Add one' button beside 'Count: 1', and the count rises to 3. The pane then returns to the first tab." />

Вкладки — это две кнопки в ряду. Мод отслеживает, какая из них активна, и рисует содержимое этой вкладки под рядом.

**1. Создание плагина**

Мод — это плагин с манифестом, `hooks.json`, который указывает на ваш код, и файл кода. [Создание мода](https://code.claude.com/docs/ru/plugins/mods/create.md#write-a-mod-yourself) объясняет каждый из них. Создайте каталог с именем `hello-tabs` с каталогами `.claude-plugin` и `hooks` внутри него, затем сохраните первые два файла.

Сохраните манифест как `hello-tabs/.claude-plugin/plugin.json`:

```json hello-tabs/.claude-plugin/plugin.json theme={null}
{
  "name": "hello-tabs",
  "version": "0.1.0",
  "description": "Opens a pane with two tabs and a counter",
  "author": { "name": "Your Name" }
}
```

Назовите точку входа в `hello-tabs/hooks/hooks.json`:

```json hello-tabs/hooks/hooks.json theme={null}
{
  "modules": ["./register.js"]
}
```

**2. Написание кода**

В этом списке указано, что делает каждый хук, в том порядке, в котором они появляются в коде:

* Добавляет команду `/hello-tabs` и загружает счет, сохраненный предыдущей сессией
* Открывает панель при запуске этой команды
* Рисует содержимое панели: ряд вкладок и тело открытой вкладки

Две переменные уровня модуля, `tab` и `count`, содержат состояние панели.

Сохраните это как `hello-tabs/hooks/register.js`:

```javascript hello-tabs/hooks/register.js theme={null}
// The pane's id, used to open the pane and to recognize it when drawing
const PANE = 'hello-tabs'

// What the pane shows: which tab is open, and the counter's value
let tab = 'one'
let count = 0

export function register(on) {
  // Runs before your first prompt, and again after a reload
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'hello-tabs', description: 'Open the hello-tabs pane' })
    // Load the count an earlier session saved, if there is one
    const saved = await $.store.get('count')
    if (typeof saved === 'number') count = saved
    return next(e)
  })

  // Runs when you type /hello-tabs
  on('command.run', { command: 'hello-tabs' }, async ($) => {
    // Open the pane, give it the keyboard, and let Esc close it
    await $.ui.open({ id: PANE, title: 'Hello tabs', focus: true, closeOnEscape: true })
    // Print nothing in the transcript
    return {}
  })

  // Runs each time Claude Code draws a pane
  on('ui.render', { component: 'Pane' }, async ($, e, next) => {
    // Leave other mods' panes alone
    if (e.requestId !== PANE) return next(e)
    // Get the elements this app can draw
    const { Box, Text, Button } = $.ui.resolve(e)
    // Ask Claude Code to run this hook again
    const redraw = () => $.ui.invalidate('ui.render')

    // One tab: a button that switches to its tab when pressed
    const tabButton = (name, label, hotkey) =>
      Button({
        key: 'tab-' + name,
        label,
        hotkey,
        plain: true,
        // Dim the tab that isn't open
        dimColor: tab !== name,
        onPress: () => {
          tab = name
          redraw()
        },
      })

    // What goes under the tabs, depending on which one is open
    const body =
      tab === 'one'
        ? [Text({ children: ['This is the first tab.'] })]
        : [
            Box({
              flexDirection: 'row',
              columnGap: 2,
              children: [
                Button({
                  key: 'more',
                  label: 'Add one',
                  hotkey: 'a',
                  onPress: async () => {
                    count += 1
                    redraw()
                    // Save the count so it's there after a restart
                    await $.store.set('count', count)
                  },
                }),
                Text({ children: ['Count: ' + count] }),
              ],
            }),
          ]

    // The whole pane: the row of tabs, a blank line, then the body
    return Box({
      flexDirection: 'column',
      children: [
        Box({
          flexDirection: 'row',
          columnGap: 3,
          children: [tabButton('one', 'One', '1'), tabButton('two', 'Two', '2')],
        }),
        Text({ children: [' '] }),
        ...body,
      ],
    })
  })
}
```

Каждый хук также делает что-то, что код не делает явным:

* **[`session.start`](https://code.claude.com/docs/ru/plugins/mods/reference#session)** также читает сохраненный счет из [`$.store`](#keep-state), хранилища ключ-значение, которое сохраняется между сессиями на вашем компьютере.
* **[`command.run`](https://code.claude.com/docs/ru/plugins/mods/api#add-a-command)** только сообщает Claude Code, что панель существует. Открытие панели ничего не рисует само по себе: Claude Code затем вызывает `ui.render`, чтобы спросить, что в ней находится.
* **`ui.render`** возвращает дерево элементов, `Box`, который содержит другие боксы, текст и кнопки, и создает его заново из `tab` и `count` каждый раз, когда он запускается.

Нажатие кнопки запускает ее обратный вызов `onPress`, который изменяет переменную и вызывает `redraw`. Claude Code затем запускает хук `ui.render` снова, и хук создает новое дерево из новых значений. Каждое интерактивное рисование использует этот цикл рендеринга: обратный вызов изменяет состояние, и хук рисует снова из нового состояния.

**3. Открытие панели**

В вашей оболочке запустите Claude Code с помощью `claude --plugin-dir ./hello-tabs`. В промпте Claude Code запустите `/hello-tabs`. Панель открывается с `1: One` и `2: Two` в верхней части. Нажмите `2`, затем нажмите `a`, горячую клавишу для **Add one**, несколько раз. Счет растет.

**4. Проверка того, что счет был сохранен**

Нажмите Esc, чтобы закрыть панель, затем выйдите из сессии. В вашей оболочке запустите Claude Code снова с той же командой `claude --plugin-dir ./hello-tabs`, и в промпте Claude Code запустите `/hello-tabs`. Счет находится там, где вы его оставили.

Чтобы очистить счет, попросите мод вызвать `$.store.delete('count')`. [Сохранение состояния](#keep-state) охватывает, как долго длится каждый вид значения.

## Выбор места для рисования

Чтобы выбрать точку отрисовки, в которой рисует хук `ui.render`, передайте фильтр, называемый [matcher](https://code.claude.com/docs/ru/plugins/mods/events.md#filter-which-events-a-hook-handles), в качестве второго аргумента для `on`. `{ component: 'Pane' }` запускает хук только для панелей. В хуке `e.component` называет точку отрисовки, `e.surface` говорит, какое приложение рисует, а `e.props` содержит собственные данные точки отрисовки. Для панели `e.requestId` — это `id`, с которым вы ее открыли.

Панель и полоса пусты, пока мод их не заполнит. Выберите вкладку, чтобы увидеть, что представляет собой каждая из них и как в ней рисовать:

> [tab] Pane
>
> Панель — это боковая панель рядом с транскриптом в широком полноэкранном терминале или обрамленная область над промптом в противном случае. При открытии нескольких панелей каждая получает вкладку, которая показывает ее название.
>
> Панель появляется, когда ваш мод вызывает `$.ui.open` с `id`, который вы выбираете, как в `$.ui.open({ id: 'hello-tabs' })`. [Открытие панели в нужное время](#open-a-pane-at-the-right-time) охватывает другие поля и случаи, когда панель ждет более широкого терминала.
>
> Чтобы рисовать в вашей панели, отфильтруйте по `{ component: 'Pane' }` и проверьте, что `e.requestId` — это ваш `id`.

> [tab] Band above the prompt
>
> Полоса — это полоса прямо над полем ввода промпта. Каждый мод, который рисует в ней, получает собственную строку, и строки располагаются сверху вниз в [порядке запуска модов](https://code.claude.com/docs/ru/plugins/mods/events.md#the-order-mods-run-in).
>
> Чтобы нарисовать строку вашего мода, отфильтруйте по `{ component: 'AbovePrompt' }` и верните [дерево](#build-a-tree-from-elements). Чтобы ничего не рисовать, верните `next(e)`.
>
> До v2.1.323 все моды использовали в полосе один общий рисунок, и ваше дерево заменяло то, что рисовали моды после вашего. Чтобы поддерживать и эти версии, поместите результат `await next(e)` среди дочерних элементов [`Box`, который остается корректным](https://code.claude.com/docs/ru/plugins/mods/troubleshoot#another-mods-band-shows-and-yours-doesnt). В v2.1.323 или новее этот дочерний элемент не рисует строки других модов.

Мод также может [поместить собственную строку в транскрипт](#place-a-row-in-the-transcript).

### Изменение того, что уже рисует Claude Code

Чтобы изменить часть, которую рисует Claude Code, отфильтруйте ваш хук `ui.render` по точке отрисовки из этой таблицы:

| Сайт | Что это такое |
| :- | :- |
| `UserMessage`, `AssistantMessage` | Сообщение в транскрипте |
| `ToolUse`, `ToolResult`, `ToolGroup` | Строка вызова инструмента, его результат и свернутая группа вызовов |
| `CommandOutput` | Строка, которую напечатала команда |
| `AskUserQuestion` | Диалоговое окно, которое Claude открывает, чтобы задать вам вопрос. Хук `ui.render` не может его заменить. |
| `Spinner`, `ToolProgress`, `TurnDuration` | Строки состояния для хода: строка, которая анимируется, пока Claude работает, строка текущего прогресса работающего инструмента и строка, которая закрывает ход |
| `InfoNotice`, `SessionMode`, `PromptHint` | Строки состояния под логотипом, метки режима в нижнем колонтитуле и строка подсказки под промптом |
| `AgentRow` | Строка субагента или участника команды на панели агентов |

`Pane`, `AbovePrompt`, `AskUserQuestion`, `Spinner`, `UserMessage`, `AssistantMessage` и точки отрисовки вызовов инструментов работают в терминале, приложении Desktop и расширении VS Code. Таблица [точек отрисовки](https://code.claude.com/docs/ru/plugins/mods/reference.md#render-sites) указывает, где вызывается каждая из остальных. Чтобы изменить пузыри и шрифт сообщений в приложении Desktop без хука `ui.render`, [оформите сообщения с помощью темы](#style-messages-in-the-desktop-app).

Выберите вкладку, чтобы увидеть, как хук изменяет деталь спиннера, заменяет спиннер или оставляет его в покое. Примеры читают переменную `calls`, которую подсчитывает другой хук, как в [учебном моде](https://code.claude.com/docs/ru/plugins/mods/create.md#write-a-mod-yourself).

> [tab] Change a detail
>
> Чтобы сохранить рисование Claude Code и изменить одну его часть, передайте `next` копию события с измененными `props`. Этот хук изменяет текст после слова спиннера:
>
> ```javascript theme={null}
> on('ui.render', { component: 'Spinner' }, async ($, e, next) => {
>   // Keep Claude Code's spinner, and change the text after its word
>   return next({ ...e, props: { ...e.props, suffix: ' · tool calls: ' + calls + '…' } })
> })
> ```
>
> Спиннер сохраняет свою анимацию и свое слово, и ваш текст следует за словом:
>
> ```text theme={null}
> Thinking · tool calls: 2…
> ```

> [tab] Replace the drawing
>
> Чтобы нарисовать что-то свое на месте сайта, верните дерево и не вызывайте `next`. Этот хук рисует одну строку текста там, где был бы спиннер:
>
> ```javascript theme={null}
> on('ui.render', { component: 'Spinner' }, async ($, e) => {
>   const { Text } = $.ui.resolve(e)
>   // No call to next, so this line is drawn in the spinner's place
>   return Text({ children: ['Claude has made ' + calls + ' tool calls'] })
> })
> ```
>
> Пока Claude работает, показывается ваша строка, а спиннер Claude Code не показывается:
>
> ```text theme={null}
> Claude has made 2 tool calls
> ```

> [tab] Leave it alone
>
> Чтобы оставить сайт таким, каким его рисует Claude Code, верните `next(e)`. Хук часто делает это для одних событий и не делает для других. Этот хук оставляет спиннер в покое, пока нечего считать:
>
> ```javascript theme={null}
> on('ui.render', { component: 'Spinner' }, async ($, e, next) => {
>   // Nothing to show yet, so pass the event on unchanged
>   if (calls === 0) return next(e)
>   return next({ ...e, props: { ...e.props, suffix: ' · tool calls: ' + calls + '…' } })
> })
> ```
>
> До первого вызова инструмента спиннер выглядит так, как он выглядит без мода:
>
> ```text theme={null}
> Thinking…
> ```

На этих сайтах `next(e)` возвращает ссылку на рисование Claude Code, `{ type: 'engine', ref }`, если только мод, который запускается после вашего, не вернул собственное дерево. Чтобы изменить то, что находится в этом рисовании, передайте `next` копию события с другими props, как это сделано на вкладке **Change a detail**. Вы можете вернуть ссылку как есть или поместить ее в `Box` рядом с собственными элементами:

```javascript theme={null}
on('ui.render', { component: 'Spinner' }, async ($, e, next) => {
  const { Box, Text } = $.ui.resolve(e)
  const theirs = await next(e)
  return Box({ flexDirection: 'column', children: [theirs, Text({ children: ['under the spinner'] })] })
})
```

Пока Claude работает, спиннер анимируется как прежде, а под ним появляется `under the spinner`.

Запрос разрешения не является точкой отрисовки, поэтому мод не может изменить то, что он показывает. Диалог вопроса, `AskUserQuestion`, является точкой отрисовки, поэтому мод может изменить этот диалог, когда Claude задает вопрос. Дерево для диалога должно содержать ссылку ровно один раз, а ваши элементы — над ней. В противном случае Claude Code рисует собственный диалог.

### Открытие панели в нужное время

Панель появляется только тогда, когда ваш мод ее открывает. То, как и когда вы ее открываете, определяет, получает ли она фокус клавиатуры, сколько места она запрашивает и появляется ли она вообще в узком терминале.

Чтобы открыть панель, вызовите [`$.ui.open`](https://code.claude.com/docs/ru/plugins/mods/reference#mods-api-methods) с `id`, который вы выбираете. `id` — это имя панели: ваш хук `ui.render` проверяет его, и вы передаете его снова, чтобы закрыть панель. Если у другого мода уже открыта панель с этим `id`, вызов завершается отклонением.

```javascript theme={null}
await $.ui.open({ id: 'hello-tabs', title: 'Hello tabs', focus: true })
```

Чтобы закрыть панель, вызовите `$.ui.close` с `id`, с которым вы ее открыли:

```javascript theme={null}
await $.ui.close({ id: 'hello-tabs' })
```

Помимо `id`, `$.ui.open` принимает эти необязательные поля:

| Поле | Что оно делает |
| :- | :- |
| `title` | Метка вкладки панели, когда открыто несколько панелей |
| `focus` | Запрашивает [фокус клавиатуры](#know-which-keys-your-mod-can-receive) |
| `closeOnEscape` | Позволяет закрыть панель клавишей Esc |
| `holdToasts` | В терминале удерживает всплывающие уведомления, пока показывается именно эта панель. См. [Удержание всплывающих уведомлений за диалогом](#hold-toasts-behind-a-dialog). |
| `rows` | Высота, которую нужно запросить, когда панель находится над промптом. По умолчанию треть пространства. |
| `columns` | Ширина, которую нужно запросить, когда панель находится рядом с транскриптом, — не более 45% ширины терминала. Если пользователь уже изменил размер панели рядом с транскриптом в этой или более ранней сессии, панели открываются там с заданной им шириной. К этой ширине применяется тот же предел в 45%. |

[Расширение VS Code](#draw-in-the-vs-code-extension) игнорирует `rows` и `columns` и определяет размер панели само.

`focus`, `closeOnEscape` и `holdToasts` являются необязательными и принимают только `true`. Чтобы не задавать одно из них, опустите его. Передача `false` выбрасывает ошибку, такую как `ui.open: focus is true or left out`. Чтобы установить одно из них условно, добавляйте поле только тогда, когда условие выполняется. Этот вызов запрашивает фокус клавиатуры, только когда `items` не пусто:

```javascript theme={null}
const pane = { id: 'hello-tabs', title: 'Hello tabs' }
await $.ui.open(items.length > 0 ? { ...pane, focus: true } : pane)
```

Чтобы позволить команде открыть панель, пока Claude работает, добавьте `immediate: true` при [регистрации команды](https://code.claude.com/docs/ru/plugins/mods/api.md#add-a-command). Без этого команда, введенная во время хода, ждет конца хода.

#### Удержание всплывающих уведомлений за диалогом

Передайте `holdToasts: true` в `$.ui.open`, когда панель — это диалог, на который пользователь отвечает и который затем покидает, чтобы всплывающие уведомления не появлялись, пока он принимает решение. В терминале удержание длится, пока показывается именно эта панель, а всплывающее уведомление, вызванное в это время, ждет окончания удержания.

Claude Code удерживает всплывающие уведомления других модов и собственные кратковременные уведомления, а также те, которые ваш мод вызывает с помощью [`$.ui.toast`](https://code.claude.com/docs/ru/plugins/mods/api#show-something-without-starting-a-turn). Не задавайте это поле для панели, которая остается открытой, чтобы пользователь продолжал их видеть.

#### Когда панель ждет более широкого терминала

Панель, которую ваш мод открывает без запроса, не появляется в узком терминале, поэтому она не может захватить маленький экран. Появится ли она, зависит от того, что ее открыло:

* **Открыто чем-то, что сделал пользователь**, например командой, которую он запустил, или кнопкой, которую он нажал, — панель появляется при любой ширине
* **Открыто вашим модом, действующим самостоятельно**, например из таймера или хука [`turn.start`](https://code.claude.com/docs/ru/plugins/mods/events#follow-a-turn), — панель появляется только в терминале шириной не менее 144 столбцов. После того как пользователь сам открыл эту панель хотя бы раз, достаточно 110 столбцов.

Когда панель появляется, `$.ui.open` разрешается в `{ isPlaced: true }`. Когда панель ждет, `isPlaced` имеет значение `false`, а `reason` — это строка, объясняющая причину. Ожидающая панель появляется, когда пользователь ее открывает или расширяет терминал. Чтобы сообщить, что что-то доступно, не открывая панель, вызовите `$.ui.toast('Your message')`, который показывает всплывающее уведомление.

### Рисование в расширении VS Code

В расширении VS Code то, что рисует мод, появляется на панели чата в расширении версии 2.1.299 или новее. Сессии, которая [не получает флаги функций](https://code.claude.com/docs/ru/env-vars.md#features-that-need-feature-flag-fetching), например сессии в Amazon Bedrock, требуется версия 2.1.304 или новее. В хуке `ui.render` для панели чата `e.surface` имеет значение `vscode`. Чтобы проверить, какие точки отрисовки и элементы рисует панель чата и какие пропсы она игнорирует, см. таблицы [точек отрисовки](https://code.claude.com/docs/ru/plugins/mods/reference.md#render-sites) и [элементов](https://code.claude.com/docs/ru/plugins/mods/reference.md#elements).

Чтобы мод работал на панели чата так же, как в терминале, учитывайте следующие различия:

* **Панели**: на панели чата шириной 800 пикселей или больше панели закрепляются рядом с диалогом, `e.props.placement` имеет значение `'dock'`, а `e.viewport.isFullscreen` — `true`. На более узкой панели чата панели рисуются над полем промпта, `placement` имеет значение `'inline'`, а панель показывает 12 строк, прежде чем начать прокрутку.
* **Всплывающие уведомления и строки состояния**: они располагаются в одном стеке прямо над полем промпта вместе с панелями, когда панель чата узкая, по одной строке состояния на мод. Стек скрывается, пока показывается запрос разрешения или диалоговое окно.
* **Метки**: панель чата обрамляет то, что мод рисует или переписывает, и помечает это именем плагина, например **From the token-chart plugin** или **Edited by the token-chart plugin**.
* **Клавиатура**: у кнопок нет горячих клавиш, поэтому пользователь нажимает кнопку мышью или нажимает Enter, когда она получила фокус.
* **Фокус клавиатуры**: панель чата выполняет запрос панели `focus: true` только тогда, когда панель чата находится в фокусе, Claude бездействует и не ожидает ответа на вопрос, а поле промпта пусто.
* **Диалоговое окно вопроса**: в `AskUserQuestion` панель чата сохраняет собственную карточку вопроса и рисует ваши элементы над ней. Пропсы, которые вы передаете в `next`, не изменяют карточку.
* **Предложения промпта**: `$.prompt.suggest` разрешается с `isShown: false` и ничего не показывает, потому что панель чата оставляет бледный текст предложения в поле промпта для собственных предложений Claude.
* **Ограничения текста**: панель чата обрезает строку состояния до 200 символов или двух строк, а всплывающее уведомление — до 500 символов.

### Размещение строки в транскрипте

Строка — это строка, которую ваш мод добавляет в транскрипт в терминале после последнего сообщения. Она остается на этом месте по мере продолжения диалога, и Claude ее не видит. `$.ui.place` требует Claude Code v2.1.314 или новее.

**1. Разместите строку**

Вызовите [`$.ui.place`](https://code.claude.com/docs/ru/plugins/mods/reference#mods-api-methods) с `id`. `id` — это имя, которое вы придумываете для строки, например `build-status`. Оно может содержать от 1 до 64 букв, цифр, символов `_` или `-`, и каждой строке, которая есть у вашего мода в транскрипте, нужен собственный `id`.

**2. Нарисуйте строку**

Нарисуйте строку в точке отрисовки [`Placed`](https://code.claude.com/docs/ru/plugins/mods/reference#render-sites).

Этот пример добавляет команду `/build-status`. Когда пользователь запускает команду, мод добавляет строку, которая показывает `Build: passing`. Текст зафиксирован, чтобы пример был коротким, поэтому настоящий мод рисовал бы собственный результат:

```javascript theme={null}
export function register(on) {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'build-status', description: 'Show the build status' })
    return next(e)
  })

  on('command.run', { command: 'build-status' }, async ($) => {
    const placed = await $.ui.place({ id: 'build-status' })
    // Where nothing draws the row, reply with text instead
    return placed.isPlaced ? {} : { text: 'Build: passing' }
  })

  on('ui.render', { component: 'Placed' }, async ($, e, next) => {
    // This hook runs for every mod's rows, and another mod can use the same id
    if (e.props.plugin !== $.plugin.name || e.props.id !== 'build-status') return next(e)
    const { Text } = $.ui.resolve(e)
    return Text({ children: ['Build: passing'] })
  })
}
```

Чтобы попробовать пример, поместите этот код в [мод](https://code.claude.com/docs/ru/plugins/mods/create.md). В сессии терминала запустите `/build-status` в промпте Claude Code. `Build: passing` появится как строка в конце транскрипта.

Вызов не всегда показывает строку, а строка может позже исчезнуть, поэтому обрабатывайте в своем моде следующие случаи:

* **Результат**: `{ isPlaced: true, requestId }`, когда терминал рисует строку. В противном случае `isPlaced` имеет значение `false`, а `reason` объясняет причину, например `no attached surface draws placed rows yet`. Одна из причин — [ограничение на количество строк](https://code.claude.com/docs/ru/plugins/mods/reference.md#limits), которые мод может иметь одновременно.
* **Повторный вызов с тем же `id`**: пока первая строка еще находится в транскрипте, вызов не добавляет строку и разрешается с `requestId` этой строки. Чтобы изменить то, что показывает строка, [перерисуйте строку](#redraw-when-something-changes).
* **Когда строка исчезает**: когда диалог заканчивается, когда пользователь откатывается назад за эту строку или, вне [полноэкранной отрисовки](https://code.claude.com/docs/ru/fullscreen.md), когда диалог сжимается. `--resume` не возвращает строку. Чтобы снова показать строку, вызовите `$.ui.place` еще раз.

### Размещение фона за диалогом

> [!NOTE]
>
> `$.theme.set` и `$.theme.clear` заменяют `$.ui.backdrop`, который был удален в Claude Code v2.1.319. Замените `$.ui.backdrop({ id: 'your-backdrop' })` на вызов `$.theme.set`, подобный вызову в примере этого раздела, а `$.ui.backdrop(undefined)` — на `$.theme.clear()`, который удаляет фон любого мода.

Чтобы разместить фон за диалогом в приложении Desktop или мобильном приложении, вызовите [`$.theme.set`](https://code.claude.com/docs/ru/plugins/mods/reference#mods-api-methods) с `backdrop`, а затем нарисуйте фон в точке отрисовки [`Backdrop`](https://code.claude.com/docs/ru/plugins/mods/reference#render-sites). Чтобы убрать фон, вызовите `$.theme.clear()`. Терминал фон не рисует. `$.theme.set` и `$.theme.clear` требуют Claude Code v2.1.319 или новее.

Этот пример требует Claude Code v2.1.323 или новее, поэтому сначала [проверьте свою версию](https://code.claude.com/docs/ru/plugins/mods/overview.md#turn-mods-on-or-off). Мод устанавливает фон при запуске сессии, рисует фон и добавляет команду `/plain`, которая убирает фон:

```javascript theme={null}
export function register(on) {
  // Neither a reload of this mod nor --resume keeps the backdrop, so set it here
  on('session.start', async ($, e, next) => {
    await $.theme.set({ backdrop: { scene: 'night-sky' }, overrideColorScheme: 'dark' })
    await $.command.register({ name: 'plain', description: 'Take the backdrop off' })
    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    // This hook runs for every mod's backdrop, and another mod can use the same scene
    if (e.props.plugin !== $.plugin.name || e.props.scene !== 'night-sky') return next(e)
    const { Box, Text } = $.ui.resolve(e)
    return Box({ backgroundColor: 'blue', children: [Text({ children: ['Night sky'] })] })
  })

  on('command.run', { command: 'plain' }, async ($) => {
    const cleared = await $.theme.clear()
    return { text: cleared.reason }
  })
}
```

> [!NOTE]
>
> До v2.1.323 пишите `id` вместо `scene` в вызове `$.theme.set` и в `e.props`, а `overrideColorScheme` переместите внутрь `backdrop` как `colorScheme`.

Чтобы попробовать пример, поместите этот код в [мод](https://code.claude.com/docs/ru/plugins/mods/create.md) и запустите сессию в приложении Desktop или мобильном приложении. Чтобы убрать фон, запустите `/plain` в промпте Claude Code. Транскрипт покажет `the theme is cleared` после имени мода, например `night-sky: the theme is cleared` для мода с именем `night-sky`.

Проверьте, что принимает `backdrop`, что сообщает вам результат вызова и что могут изменить другие моды:

* **Поля `backdrop`**: `scene` — это [имя](https://code.claude.com/docs/ru/plugins/mods/reference.md#limits), которое вы выбираете для фона, рисуемого вашим хуком. Об остальных полях и `overrideColorScheme` см. [типы для вашей сборки](https://code.claude.com/docs/ru/plugins/mods/create.md#get-the-types-for-your-build).
* **Рисуется ли фон**: `$.theme.set` разрешается с `isDrawn: true`, когда приложение Desktop или мобильное приложение, подключенное к сессии, сообщает, что рисует фоны. В противном случае `isDrawn` имеет значение `false`, а `reason` объясняет причину.
* **Одна тема на каждую сессию**: мод, вызывающий `$.theme.set`, заменяет фон, [цвета](#change-the-colors-of-the-desktop-app), [стиль сообщений](#style-messages-in-the-desktop-app) и [звук](#add-sound-to-a-theme) сессии, а мод, вызывающий `$.theme.clear()`, удаляет их, независимо от того, какой мод их установил. Вызывайте `$.theme.clear()` только тогда, когда об этом просит пользователь.

Если фон, который вы рисуете с помощью элемента [`Svg`](https://code.claude.com/docs/ru/plugins/mods/reference#elements), в приложении Desktop пуст, сверьте его разметку с [ограничениями `Svg` для фона](https://code.claude.com/docs/ru/plugins/mods/reference#limits).

### Анимация фона с помощью шейдера

Чтобы создать [фон](#put-a-backdrop-behind-the-conversation), который движется и следует за указателем пользователя на вкладке Code в приложении Desktop, оберните `Svg` в элемент [`Shader`](https://code.claude.com/docs/ru/plugins/mods/reference#elements). Элемент указывает файл шейдера — код, который вычисляет цвет каждого пикселя на GPU. Приложение рисует результат поверх `Svg`. `Shader` требует Claude Code v2.1.326 или новее на вкладке Code, поэтому сначала [проверьте версию там](https://code.claude.com/docs/ru/desktop.md#claude-code-version-in-the-code-tab).

Следующие шаги создают мод с именем `glow`. Он рисует свет под указателем, а щелчок по фону меняет цвет света.

**1. Сохраните манифест и hooks.json**

Из раздела [Самостоятельное написание мода](https://code.claude.com/docs/ru/plugins/mods/create.md#write-a-mod-yourself) сохраните `.claude-plugin/plugin.json` и `hooks/hooks.json` в `~/.claude/skills/glow/` и замените `first-mod` на `glow` в обоих файлах. Мод [в `~/.claude/skills/`](https://code.claude.com/docs/ru/plugins/create#scaffold-a-plugin-that-loads-every-session) загружается при запуске сессии.

**2. Напишите шейдер**

Сохраните этот файл как `~/.claude/skills/glow/hooks/glow.ts`. Модуль `claude-code/shader`, который он импортирует, предоставляет Claude Code.

Шейдер рисует свет вокруг указателя — синий, когда `warm` равно `0`, и оранжевый, когда оно равно `1`:

```typescript glow/hooks/glow.ts theme={null}
import {
  length, max, min, mix, picture, pointers, shader, smoothstep, values, vec2, vec3, vec4,
} from 'claude-code/shader'

// Declare each number the mod sets through the Shader's values, with its range
const { warm } = values({ warm: [0, 1] })

// This function runs once for every pixel and returns that pixel's color
const glow = picture(pixel => {
  let light = 0
  // The loop sees the mouse, each finger, and for one second each pointer that lifted
  // A mouse that rests for half a second counts as lifted
  for (const pointer of pointers) {
    // Subtracting two positions subtracts their x and their y, in points
    // The result is typed as a plain number, so vec2() marks it as a position again
    const near = smoothstep(200, 0, length(vec2(pixel.point - pointer.at)))
    // A pointer fades in over a quarter second, then out as gone counts from 0 to 1
    const fade = min(pointer.age * 4, 1) * (1 - pointer.gone)
    light = max(light, near * near * fade)
  }
  const color = mix(vec3(0.25, 0.55, 1), vec3(1, 0.45, 0), warm)
  const alpha = 0.7 * light
  // The color is premultiplied: red, green and blue are multiplied by alpha
  return vec4(color * alpha, alpha)
})

// A shader runs its passes in order, and this one has a single pass
export default shader({ passes: [glow] })
```

**3. Нарисуйте фон**

Сохраните этот файл как `~/.claude/skills/glow/hooks/register.js`. Мод задает тему при запуске сессии и рисует `Shader` с одним дочерним `Svg`.

Хук мода [`ui.pointer`](https://code.claude.com/docs/ru/plugins/mods/reference#interface) запускается после щелчка, переключает `warm` и запрашивает перерисовку:

```javascript glow/hooks/register.js theme={null}
const STILL =
  '<svg xmlns="http://www.w3.org/2000/svg"' +
  ' viewBox="0 0 1 1" preserveAspectRatio="none">' +
  '<rect width="1" height="1" fill="#1a3a9c"/>' +
  '</svg>'

let warm = 0

export function register(on) {
  on('session.start', async ($, e, next) => {
    // The scene is a name you choose for the backdrop your hook draws
    await $.theme.set({ backdrop: { scene: 'glow' }, overrideColorScheme: 'dark' })
    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    // This hook runs for every mod's backdrop, so pass on the others
    if (e.props.plugin !== $.plugin.name || e.props.scene !== 'glow') return next(e)
    const { Shader, Svg } = $.ui.resolve(e)
    // module must be a string literal, relative to this file
    return Shader({
      module: './glow.ts',
      values: { warm },
      children: [Svg({ source: STILL, alt: 'A dark blue background' })],
    })
  })

  on('ui.pointer', async ($, e, next) => {
    warm = 1 - warm
    $.ui.invalidate('ui.render')
    return next(e)
  })
}
```

**4. Проверьте шейдер**

Этот шаг необязателен и требует [CLI](https://code.claude.com/docs/ru/quickstart.md), у которого собственный номер версии. Перейдите в `~/.claude/skills/` в своей оболочке, выполните `claude plugin validate ./glow` и найдите в выводе `shader hooks/glow.ts: runs on any GPU`. Если вывод называет строку в `glow.ts` как ошибку, исправьте эту строку.

CLI старше v2.1.326 сообщает `"ui.pointer" is not an event`. Если ваш CLI так делает, [обновите его](https://code.claude.com/docs/ru/setup.md#update-claude-code) и выполните команду снова.

**5. Попробуйте фон**

Запустите новую локальную сессию на вкладке Code, отправив сообщение. Фон становится темно-синим. Если этого не происходит, отключите любой другой мод, который задает тему, и запустите новую сессию, потому что у сессии [одна тема](#put-a-backdrop-behind-the-conversation). Если фон по-прежнему не меняется, [выясните, почему мод ничего не делает](https://code.claude.com/docs/ru/plugins/mods/troubleshoot.md#find-out-why-a-mod-does-nothing).

Переместите указатель. За ним следует синий свет, который гаснет, когда вы останавливаетесь. Если свет не появляется, см. [Исправление фона, который показывает только `Svg`](#fix-a-backdrop-that-shows-only-the-svg).

Щелкните по пустому месту рядом с диалогом, затем снова переместите указатель. Теперь свет оранжевый. Если он все еще синий, ответьте на любой запрос разрешения или вопрос от Claude, затем щелкните один раз в стороне от сообщений и кнопок, не удерживая и не перетаскивая, и переместите указатель.

Чтобы попробовать изменение, сохраните `glow.ts` или `register.js`, и мод перезагрузится в работающей сессии. Если изменение не появляется в течение нескольких секунд, отправьте сообщение, чтобы загрузить его. Чтобы отключить мод, переместите `glow` из `~/.claude/skills/` и запустите новую сессию.

Следуйте этим правилам для ввода указателем, шейдера и `Svg`, когда развиваете пример:

* **Щелчки**: ваш мод получает `ui.pointer`, когда он задал тему и пользователь щелкает по части фона, которую приложение не закрывает. Приложение отправляет не более двух щелчков в секунду и отбрасывает остальные. Чтобы нарисовать эффект нажатия без изменения состояния мода, используйте в шейдере `pointer.down * (1 - pointer.gone)`, что равно `1` во время нажатия, а затем угасает.
* **Позиция щелчка**: `e.x` и `e.y` изменяются от `0` до `1`, начиная с левого верхнего угла фона. В шейдере `pixel.uv` имеет тот же масштаб и начинается с левого нижнего угла. Чтобы рисовать в точке щелчка, передайте `e.x` и `1 - e.y` через `values`.
* **Движение**: читайте движение указателя из `pointers` в шейдере, потому что перемещение указателя не вызывает `ui.pointer`. Для движения во времени импортируйте `time` — количество секунд с момента запуска шейдера.
* **Нажатия**: чтобы отсчитывать эффект от нажатия, проверяйте в цикле каждый указатель на `down` со значением `1` и читайте его `age` — количество секунд с момента нажатия. Нажатие приходит как новый указатель, поэтому оно не всегда первое в `pointers`.
* **`values`**: объявите в файле шейдера до восьми чисел и задавайте их пропом `values`. Когда состояние мода меняется, вызовите `$.ui.invalidate('ui.render')`, чтобы отправить новые числа.
* **Файл шейдера**: пишите на подмножестве TypeScript без циклов `while`, рекурсии и импортов из других файлов. Чтобы узнать полные правила и функции, которые можно вызывать, [получите определения типов с помощью CLI](https://code.claude.com/docs/ru/plugins/mods/create.md#get-the-types-for-your-build) и найдите в них `claude-code/shader`.
* **`Svg`**: рисуйте его как законченное изображение, потому что пользователи видят только его, когда шейдер не может выполняться.

#### Исправление фона, который показывает только `Svg`

Сначала проверьте уменьшение движения, потому что оно не дает запуститься ни одному шейдеру, а затем следующие другие причины:

* **Включено уменьшение движения**: если уменьшение движения вам не нужно, отключите его в системных настройках и установите для **Motion** значение **System** в разделе **Settings > General** приложения Desktop.
* **Файл шейдера нарушает правило**: в своей оболочке выполните `claude plugin validate` для каталога мода и исправьте строку, которую называет вывод.
* **Шейдер слишком тяжел для GPU**: если `claude plugin validate` выводит `needs a fast GPU`, упрощайте шейдер, пока вывод не скажет `runs on any GPU`. Начните со строк, которые вывод оценивает как самые затратные.
* **`Svg` содержит контент, который блокирует шейдеры**: замените источник `Svg` на `STILL` из [примера `glow`](#animate-a-backdrop-with-a-shader). Если после этого шейдер запускается, восстановите свой источник без блокирующего контента, например фильтра освещения или `feTile`.
* **Шейдер любого мода запускался, а затем остановился**: после того как приложение останавливает шейдер из-за мерцания или слишком медленной работы, оно не запускает ни одного шейдера в течение до пяти минут. Делайте сильные изменения яркости или цвета реже трех раз в секунду или упростите медленный шейдер. Затем подождите пять минут и запустите новую сессию.

### Изменение цветов приложения Desktop

Чтобы изменить цвета вкладки Code в приложении Desktop с помощью мода, [попросите Claude создать такой мод](#ask-claude-for-a-colors-mod) или [напишите его сами](#write-a-colors-mod-yourself). Оба способа требуют Claude Code v2.1.324 или новее на вкладке Code, поэтому сначала [проверьте версию там](https://code.claude.com/docs/ru/desktop.md#claude-code-version-in-the-code-tab). Claude Code в терминале сохраняет собственные цвета.

#### Запрос мода с цветами у Claude

**1. Опишите цвета**

Запустите локальную сессию на вкладке Code и скажите Claude, какие цвета вам нужны. Например, введите `make a mod that makes the app cream in light mode and dark brown in dark mode`. Claude напишет файлы мода.

**2. Одобрите мод**

Ответьте на вопросы, которые Claude Code задает о файлах мода и горячей перезагрузке. О том, что делает каждый ответ, см. [Запрос мода у Claude](https://code.claude.com/docs/ru/plugins/mods/create.md#ask-claude-for-a-mod).

**3. Проверьте цвета**

Вкладка Code меняет цвета, когда мод загружается. Чтобы скорректировать цвет, скажите Claude, что изменить. Если ничего не меняется, см. [Исправление отсутствующих цветов мода](#fix-missing-mod-colors-in-the-desktop-app).

#### Самостоятельное написание мода с цветами

`makeColors` — это функция, которая создает тему из нескольких шестнадцатеричных цветов. Следующие шаги создают мод с именем `paper`, который ее использует.

**1. Попросите Claude скопировать makeColors**

Запустите локальную сессию на вкладке Code и введите `copy make-colors.js and make-colors.d.ts from your plugin-authoring skill into ~/.claude/skills/paper/hooks/`. Убедитесь, что оба файла находятся в этом каталоге.

**2. Сохраните манифест и hooks.json**

Из раздела [Самостоятельное написание мода](https://code.claude.com/docs/ru/plugins/mods/create.md#write-a-mod-yourself) сохраните `.claude-plugin/plugin.json` и `hooks/hooks.json` в `~/.claude/skills/paper/` и замените `first-mod` на `paper` в обоих файлах. Мод [в `~/.claude/skills/`](https://code.claude.com/docs/ru/plugins/create#scaffold-a-plugin-that-loads-every-session) загружается при запуске сессии.

**3. Напишите код**

Сохраните этот файл как `~/.claude/skills/paper/hooks/register.js`. При запуске сессии код вызывает `$.theme.set` с цветами для светлого и темного режимов:

```javascript theme={null}
import { makeColors } from './make-colors.js'

const { theme } = makeColors({
  label: 'Paper',
  // surface-0 is the background, text-primary is the main text, and text-muted is the faint text
  light: {
    gray: { anchors: { 'surface-0': '#efe6d3', 'text-primary': '#2a241d', 'text-muted': '#6a5f50' } },
  },
  dark: {
    gray: { anchors: { 'surface-0': '#1f1a15', 'text-primary': '#f0e7d7', 'text-muted': '#aca08d' } },
  },
})

export function register(on) {
  on('session.start', async ($, e, next) => {
    await $.theme.set({ colors: theme })
    return next(e)
  })
}
```

Чтобы использовать собственные цвета, замените шестнадцатеричные значения другими шестизначными шестнадцатеричными цветами.

**4. Проверьте цвета**

Запустите новую локальную сессию на вкладке Code. Со значениями из примера фон становится кремовым в светлом режиме и темно-коричневым в темном режиме. Если ничего не меняется, см. [Исправление отсутствующих цветов мода](#fix-missing-mod-colors-in-the-desktop-app).

### Исправление отсутствующих цветов мода в приложении Desktop

Если вы используете [стороннего провайдера](https://code.claude.com/docs/ru/third-party-integrations.md) вместо аккаунта Claude в [Claude Desktop v5.11492.5 или более ранней версии](https://code.claude.com/docs/ru/desktop.md#check-your-version), вкладка Code сохраняет собственные цвета, поэтому пропустите эти проверки. В остальных случаях, если цвета мода не появляются на вкладке Code или исчезают, проверьте следующие причины:

* **Старая версия**: [обновите приложение Desktop](https://code.claude.com/docs/ru/desktop.md#claude-code-version-in-the-code-tab), перезапустите его и запустите новую локальную сессию на вкладке Code. Если мод написал Claude, попросите его об этом там снова.
* **Мод не загружен**: если мод написал Claude, узнайте, когда он загружается, в разделе [Запрос мода у Claude](https://code.claude.com/docs/ru/plugins/mods/create.md#ask-claude-for-a-mod). Если вы написали его сами, сравните свои файлы и их пути с разделом [Самостоятельное написание мода с цветами](#write-a-colors-mod-yourself).
* **Отклоненная тема**: попросите Claude выполнить вызов [`makeColors`](#write-a-colors-mod-yourself) из мода. Если вызов выбрасывает ошибку или в его списке `problems` есть запись, начинающаяся с `Desktop won't paint this theme`, попросите Claude исправить тему. Если вы установили мод, отправьте то, что нашел Claude, его автору.
* **Другой вызов `$.theme`**: когда любой мод в сессии вызывает `$.theme.set` или `$.theme.clear()`, цвета, [фон](#put-a-backdrop-behind-the-conversation), [стиль сообщений](#style-messages-in-the-desktop-app) и [звук](#add-sound-to-a-theme) из более раннего вызова исчезают. В собственном моде передавайте все части темы в одном и том же вызове `$.theme.set`. Используйте одновременно только один мод, задающий тему.

### Удаление цветов мода из приложения Desktop

Чтобы убрать цвета мода с вкладки Code, сначала отключите мод. Мод, который все еще включен, может снова задать свои цвета.

**1. Отключите мод**

* **Мод написал Claude**: переместите его каталог из [папки модов](https://code.claude.com/docs/ru/plugins/mods/create.md#ask-claude-for-a-mod) той сессии, в которой Claude его написал.
* **Вы поместили мод в `~/.claude/skills/`**: переместите его каталог, например `~/.claude/skills/paper/`, в место за пределами `~/.claude/skills/`.
* **Вы установили мод**: в приложении Desktop [отключите или удалите его плагин](https://code.claude.com/docs/ru/desktop.md#install-plugins) в разделе **Manage plugins**. Если вы не видите **Manage plugins** и у вас есть [CLI](https://code.claude.com/docs/ru/quickstart.md), вы можете [отключить или удалить плагин из маркетплейса в своей оболочке](https://code.claude.com/docs/ru/plugins/install.md#manage-plugins-from-your-shell).

**2. Запустите новую сессию**

Запустите новую локальную сессию на вкладке Code.

**3. Удалите оставшиеся цвета**

Если цвета все еще на месте, откройте **Settings** на вкладке Code и найдите там `code appearance`. Откройте результат и выберите **Remove colors**.

### Оформление сообщений в приложении Desktop

Чтобы задать сообщениям на вкладке Code в приложении Desktop собственные пузыри, шрифт и размер текста, напишите мод, который вызывает `$.theme.set` с объектом `style`. Для этого требуется Claude Code v2.1.329 или новее на вкладке Code, поэтому сначала [проверьте версию там](https://code.claude.com/docs/ru/desktop.md#claude-code-version-in-the-code-tab). Терминал, расширение VS Code и мобильное приложение показывают сообщения без этого стиля.

Этот мод задает для сообщений шрифт с засечками и помещает каждое сообщение в скругленный пузырь. Если `$.theme.set` отклоняет стиль, мод записывает ошибку в транскрипт:

```javascript theme={null}
const style = {
  Text: { fontFamily: ['serif'], fontSize: 15, lineHeight: 22 },
  // The corners run top left, top right, bottom right, bottom left
  UserMessage: { backgroundColor: '#1d5fd1', color: '#ffffff', radius: [18, 18, 4, 18], padding: 12 },
  AssistantMessage: { backgroundColor: '#e9e9ec', color: '#1c1c1f', radius: [18, 18, 18, 4], padding: 12 },
}

export function register(on) {
  on('session.start', async ($, e, next) => {
    try {
      await $.theme.set({ style })
    } catch (error) {
      $.ui.log(error.message)
    }
    return next(e)
  })
}
```

Чтобы попробовать пример:

**1. Сохраните мод**

Сохраните код как `~/.claude/skills/bubbles/hooks/register.js`. Из раздела [Самостоятельное написание мода](https://code.claude.com/docs/ru/plugins/mods/create.md#write-a-mod-yourself) сохраните `.claude-plugin/plugin.json` и `hooks/hooks.json` в `~/.claude/skills/bubbles/` и замените `first-mod` на `bubbles` в обоих файлах.

**2. Отключите другие моды тем**

[Отключите любой другой мод](#remove-mod-colors-from-the-desktop-app), который вызывает `$.theme.set`, потому что каждый вызов заменяет всю тему. Чтобы использовать стиль и цвета вместе, см. [Сочетание стиля с цветами или фоном](#combine-a-style-with-colors-or-a-backdrop).

**3. Проверьте стиль**

Запустите новую локальную сессию на вкладке Code и отправьте сообщение. Ваше сообщение появится в синем пузыре, а ответ Claude — в светло-сером, оба шрифтом с засечками. Если ничего не меняется, см. [Исправление отсутствующего стиля сообщений](#fix-a-missing-message-style-in-the-desktop-app).

Чтобы убрать стиль, переместите `~/.claude/skills/bubbles/` из `~/.claude/skills/` и запустите новую сессию.

#### Сочетание стиля с цветами или фоном

Чтобы использовать стиль сообщений вместе с [цветами](#write-a-colors-mod-yourself) или [фоном](#put-a-backdrop-behind-the-conversation), передайте их все в одном вызове из одного мода, например `$.theme.set({ colors: theme, style })`. Версии Claude Code до v2.1.329 отклоняют вызов, который включает `style` или [`sound`](#add-sound-to-a-theme). Чтобы сохранить цвета и фон в этих версиях, перехватите ошибку, запишите ее в лог и повторите вызов без `style` и `sound`.

#### Выбор частей диалога для оформления

Каждый ключ в объекте `style`, который вы передаете в `$.theme.set`, называет часть диалога.

| Ключ | Что он оформляет | Что можно задать |
| :- | :- | :- |
| `Text` | Слова ваших сообщений и ответов Claude там, где `UserMessage` или `AssistantMessage` не задает то же свойство | Свойства текста |
| `Heading` | Заголовки в ответах Claude, которые в противном случае используют шрифт ответа | Свойства текста |
| `UserMessage` | Ваши сообщения | Свойства текста, свойства блока и `rotate` |
| `AssistantMessage` | Каждый блок текста в ответах Claude | Свойства текста, свойства блока и `rotate` |
| `ToolUse` | Строка вызова инструмента | `color`, `fontFamily` и свойства блока |

Остальные части сохраняют вид приложения, например запросы разрешения, вопросы, которые Claude задает в диалоговом окне, блоки кода и поле промпта.

Указывайте размеры числами в пунктах, например `lineHeight: 22`. Формат и диапазон каждого значения см. в `ThemeStyle` в [типах для вашей сборки](https://code.claude.com/docs/ru/plugins/mods/create.md#get-the-types-for-your-build).

* **Свойства текста**: `color`, `fontFamily`, `fontSize`, `fontWeight`, `italic`, `letterSpacing` и `lineHeight`. Записывайте `fontFamily` как список из одного элемента, например `['serif']`. Элемент должен быть `sans`, `serif`, `mono`, `cursive` или `code`, и `$.theme.set` отклоняет любое другое значение. Используйте `code` для шрифта кода приложения.
* **Свойства блока**: `backgroundColor`, `radius`, `borderColor`, `borderWidth`, `shadow`, `fill` и отступы, такие как `padding` или `paddingTop`. Записывайте тень как `{ x: 0, y: 2, blur: 8, color: 'rgba(0, 0, 0, 0.15)' }`. Используйте `fill`, чтобы нарисовать градиент или векторный рисунок за текстом, например `{ gradient: { stops: ['#dbe8ff', '#c4d6f5'] } }`.
* **`rotate`**: число градусов, на которое наклоняется сообщение, от `-3` до `3`

Чтобы разнообразить пузыри, задайте `UserMessage` или `AssistantMessage` как список из не более чем четырех объектов. Каждое сообщение получает один из объектов в произвольном порядке и сохраняет его.

#### Цвета сообщений для светлого и темного режимов

Чтобы задать сообщениям разные цвета в светлом и темном режимах, добавьте эти цвета сообщений в `inputs.light` и `inputs.dark` темы, которую возвращает [`makeColors`](#write-a-colors-mod-yourself):

* **Ваши сообщения**: `bg-user-message` для пузыря и `text-user-message` для текста
* **Ответы Claude**: `bg-assistant-message` для пузыря и `text-assistant-message` для текста

Прежде чем добавлять их в мод, который передает `style`, удалите `color` и `backgroundColor` из соответствующего `UserMessage` или `AssistantMessage`, потому что эти свойства имеют приоритет над цветами сообщений.

Этот пример окрашивает ваши сообщения в моде `paper` из раздела [Самостоятельное написание мода с цветами](#write-a-colors-mod-yourself). В файле `register.js` этого мода добавьте следующие строки между вызовом `makeColors` и функцией `register`:

```javascript theme={null}
Object.assign(theme.inputs.light, { 'bg-user-message': '#d9c4a0', 'text-user-message': '#2a241d' })
Object.assign(theme.inputs.dark, { 'bg-user-message': '#4a3a2b', 'text-user-message': '#f0e7d7' })
```

Поместите `paper` в `~/.claude/skills/` и переместите другие моды тем, например `bubbles`, из этого каталога. Запустите новую локальную сессию и отправьте сообщение. Ваш пузырь светло-коричневый в светлом режиме и коричневый в темном режиме. Если это не так, см. [Исправление отсутствующих цветов мода](#fix-missing-mod-colors-in-the-desktop-app) и [Исправление отсутствующего стиля сообщений](#fix-a-missing-message-style-in-the-desktop-app).

#### Исправление отсутствующего стиля сообщений в приложении Desktop

Если стиль сообщений целиком или частично не появляется на вкладке Code, проверьте следующие причины:

* **Мод не загружен**: [выясните, почему мод ничего не делает](https://code.claude.com/docs/ru/plugins/mods/troubleshoot.md#find-out-why-a-mod-does-nothing)
* **Отклоненный вызов**: перехватите ошибку из `$.theme.set` и запишите ее в транскрипт, как это делает [пример](#style-messages-in-the-desktop-app). Если ошибка содержит `theme.set does not know the attribute "style"`, [обновите Claude Code](https://code.claude.com/docs/ru/plugins/mods/overview.md#turn-mods-on-or-off) в приложении, которое показывает ошибку. Если она называет свойство, например `style.Text.fontSize is a number of points, 11 to 28`, измените значение этого свойства.
* **Другой вызов `$.theme`**: если любой мод в сессии вызывает `$.theme.clear()` или вызывает `$.theme.set` без вашего `style`, стиль исчезает. В собственном моде [передавайте всю тему в одном вызове](#combine-a-style-with-colors-or-a-backdrop). Отключите любой другой мод, который задает тему.
* **Низкий контраст**: когда контраст текста с его фоном меньше 3:1, это сообщение, заголовок или строка инструмента показывается в собственных цветах приложения. `$.theme.set` не сообщает об ошибке. Выберите более далекие друг от друга цвета и проверьте и светлый, и темный режимы.
* **Фон**: поверх [фона](#put-a-backdrop-behind-the-conversation) цвет текста показывается только на сплошном или почти сплошном фоне. Задайте сплошной `backgroundColor` для `UserMessage`, `AssistantMessage` и `ToolUse` везде, где вы окрашиваете их текст, в том числе через `Text` или `Heading`.
* **Настройки специальных возможностей**: при включенной повышенной контрастности в приложении или операционной системе сообщения показываются без стиля. При шрифте для специальных возможностей, например OpenDyslexic, сообщения сохраняют этот шрифт. Чтобы увидеть весь стиль, отключите эти настройки.
* **Открытый запрос**: новый стиль ждет, пока на экране есть запрос разрешения или вопрос от Claude. Ответьте на него, чтобы увидеть стиль.

### Добавление звука в тему

Чтобы добавить в тему фоновый звук и короткие звуки для событий на вкладке Code в приложении Desktop, передайте `sound` в [`$.theme.set`](https://code.claude.com/docs/ru/plugins/mods/reference#mods-api-methods). `sound` требует Claude Code v2.1.329 или новее на вкладке Code, поэтому сначала [проверьте версию там](https://code.claude.com/docs/ru/desktop.md#claude-code-version-in-the-code-tab). Терминал, расширение VS Code и мобильное приложение не воспроизводят звук темы.

Вы описываете каждый звук как слои тонов и шума, без аудиофайла, а приложение Desktop создает звук.

Этот мод включает темный режим, воспроизводит мягкий шум на фоне и три ноты колокольчика, когда Claude завершает ход:

```javascript theme={null}
// The rest of the theme, which still works without sound
const look = { overrideColorScheme: 'dark' }

const sound = {
  ambience: {
    // A layer with drone: true plays without a break
    // A layer with scatter plays now and then
    // gain is how loud a layer is, from 0 to 1
    layers: [{ wave: 'brown', drone: true, gain: 0.2 }],
  },
  cues: {
    done: {
      // step is the seconds from one note to the next
      layers: [{ wave: 'bell', notes: ['C5', 'E5', 'G5'], step: 0.15, gain: 0.3 }],
    },
  },
}

export function register(on) {
  on('session.start', async ($, e, next) => {
    try {
      await $.theme.set({ ...look, sound })
    } catch (error) {
      // A refused call sets nothing, so set the theme again without sound
      $.ui.log(error.message)
      await $.theme.set(look)
    }
    return next(e)
  })
}
```

Остальные волны, поля и диапазоны см. в `ThemeSound` в [типах для вашей сборки](https://code.claude.com/docs/ru/plugins/mods/create.md#get-the-types-for-your-build). Чтобы услышать пример:

**1. Запустите сессию**

Поместите код в [мод](https://code.claude.com/docs/ru/plugins/mods/create.md#write-a-mod-yourself) и сохраните каталог мода [в `~/.claude/skills/`](https://code.claude.com/docs/ru/plugins/create#scaffold-a-plugin-that-loads-every-session), чтобы он загружался при запуске сессии. На вкладке Code отправьте первое сообщение, чтобы [запустить локальную сессию](https://code.claude.com/docs/ru/desktop.md#start-a-session). Если в строке заголовка сессии не появляется кнопка динамика, см. [Исправление отсутствующей кнопки динамика](#fix-a-missing-speaker-button).

**2. Включите звук темы**

Если кнопка динамика перечеркнута, выберите ее. Три ноты прозвучат один раз, подтверждая, что звук включен, и плавно появится шум. Чтобы изменить громкость или отключить шум, откройте меню рядом с кнопкой.

**3. Прослушайте звуковой сигнал**

Отправьте еще одно сообщение. Три ноты прозвучат, когда Claude закончит.

#### Когда воспроизводится каждый звук темы

Звук темы выключен, пока пользователь не включит его кнопкой динамика. После этого он остается включенным для других сессий и тем на этом устройстве, пока пользователь не выключит его, не выйдет из аккаунта или не сменит аккаунт. Выберите `gain`, подходящий для пользователя, который слышит вашу тему сразу после ее загрузки.

Приложение Desktop воспроизводит каждый звук само в следующие моменты, и мод не может запустить ни один из них:

| Звук | Когда он воспроизводится |
| :- | :- |
| `ambience` | Пока окно сессии находится в фокусе. Он приостанавливается после 10 минут без ввода и возобновляется при следующем вводе. |
| `cues.send` | Пользователь отправляет сообщение |
| `cues.tool` | Claude начинает вызов инструмента |
| `cues.compact` | Диалог сжимается |
| `cues.done` | Claude завершает ход, за исключением случаев, когда пользователь остановил его или поставил в очередь другое сообщение |
| `cues.ask` | Появляется запрос разрешения или вопрос |
| `cues.error` | Ход завершается ошибкой |
| `cues.click` | Пользователь щелкает по фону там, где его не закрывает сообщение, элемент управления или панель |

Когда пользователь включает звук или выбирает громкость, он также слышит один звуковой сигнал — первый из имеющихся в теме в таком порядке: `send`, `done`, `tool`, `compact`, `ask`, `error`.

Ожидайте меньшего числа звуков из таблицы во время неотвеченного запроса, во время речи и в окне без фокуса. Чтобы снова слышать их все:

* **Ожидает запрос разрешения или вопрос**: ответьте на него. До этого может звучать только `cues.ask`.
* **Идет диктовка, голосовой вызов или чтение ответа вслух**: завершите это. До этого фоновый звук и звуковые сигналы молчат.
* **Окно не в фокусе**: щелкните в окне. До этого может звучать только `cues.done`.

#### Исправление отсутствующей кнопки динамика

Если в строке заголовка сессии нет кнопки динамика, проверьте свою версию, загрузился ли мод и вызовы `$.theme` в сессии:

* **Старая версия**: если `/status` на вкладке Code показывает версию до v2.1.329, [обновите приложение Desktop](https://code.claude.com/docs/ru/desktop.md#claude-code-version-in-the-code-tab) и запустите новую локальную сессию. В этих версиях вызов завершается ошибкой, такой как `theme.set does not know the attribute "sound"`.
* **Мод не загружен**: следуйте разделу [Выяснение, почему мод ничего не делает](https://code.claude.com/docs/ru/plugins/mods/troubleshoot.md#find-out-why-a-mod-does-nothing).
* **Значение вне диапазона**: вызов завершается ошибкой, поэтому с блоком `catch` из примера тема загружается без звука. Найдите в транскрипте ошибку, которую записывает пример, и исправьте поле, которое она называет, например `sound.cues.done.layers[0].gain is a number, 0 to 1`.
* **Другой вызов `$.theme`**: когда любой мод делает более поздний вызов `$.theme.set` без `sound` или вызывает `$.theme.clear()`, звук и кнопка исчезают. В собственном моде передавайте `sound` в том же вызове, что и остальную тему. Отключите любой другой мод, который задает тему.

## Создание дерева из элементов

То, что возвращает хук `ui.render`, — это дерево элементов: описание того, что рисовать, состоящее из боксов, текста и элементов управления, вложенных друг в друга.

Чтобы получить элементы, вызовите `$.ui.resolve(e)` в вашем хуке, как в `const { Box, Text, Button } = $.ui.resolve(e)`. Каждый элемент — это функция. Вы передаете ей свойства, и вы помещаете элементы и строки, которые идут внутри него, в `children`.

Выберите вкладку, чтобы увидеть каждый из самых распространенных элементов и то, как терминал его рисует:

> [tab] Text
>
> `Text` рисует строку с необязательным стилем, таким как `bold` и `color`:
>
> ```javascript theme={null}
> Text({ children: ['This is the first tab.'] })
> ```
>
> ```text theme={null}
> This is the first tab.
> ```

> [tab] Box
>
> `Box` расставляет то, что находится внутри него, в ряд или столбец. Этот помещает кнопку и строку текста рядом, два столбца отдельно:
>
> ```javascript theme={null}
> Box({
>   flexDirection: 'row',
>   columnGap: 2,
>   children: [
>     Button({ key: 'more', label: 'Add one', onPress: addOne }),
>     Text({ children: ['Count: 0'] }),
>   ],
> })
> ```
>
> ```text theme={null}
> [ Add one ]  Count: 0
> ```

> [tab] Button
>
> `Button` — это элемент управления, который пользователь может нажать. Он запускает ваш обратный вызов `onPress`. С `plain: true` он не имеет скобок и показывает его горячую клавишу:
>
> ```javascript theme={null}
> Button({ key: 'more', label: 'Add one', onPress: addOne })
> Button({ key: 'tab-one', label: 'One', hotkey: '1', plain: true, onPress: showTabOne })
> ```
>
> ```text theme={null}
> [ Add one ]
> 1: One
> ```

> [tab] Input
>
> `Input` — это текстовое поле. Он запускает ваш обратный вызов `onSubmit` с текстом, когда пользователь нажимает Enter:
>
> ```javascript theme={null}
> Input({
>   key: 'new-note',
>   label: 'Note',
>   placeholder: 'Type a note and press Enter',
>   value: '',
>   submitLabel: 'add',
>   onSubmit: addNote,
> })
> ```
>
> ```text theme={null}
> Note: Type a note and press Enter
> ```
>
> Задайте для `rows` значение 2 или больше, чтобы получить [поле, вмещающее несколько строк](https://code.claude.com/docs/ru/plugins/mods/gallery.md#input).

В [галерее интерфейсов](https://code.claude.com/docs/ru/plugins/mods/gallery.md) есть примеры и снимки экрана большинства элементов. В этой таблице перечислены основные элементы:

| Элемент | Что он рисует | Где |
| :- | :- | :- |
| `Box` | Контейнер flex. Принимает пропсы макета, такие как `flexDirection`, [`borderStyle`](https://code.claude.com/docs/ru/plugins/mods/reference#box-border-styles), `width` и `overflowX`. Пропсы отступов, такие как `columnGap` и `padding`, принимают число или [имя шага](https://code.claude.com/docs/ru/plugins/mods/reference.md#box-spacing-steps) от `'xs'` до `'xl'`. Для `overflowX` требуется Claude Code v2.1.326 или новее. | Везде |
| `Text` | Стилизованный текст. Принимает `color`, `bold`, `dimColor`, `italic`, `wrap`, `maxLines` и другие, такие как [`weight`](https://code.claude.com/docs/ru/plugins/mods/reference#text-typography). `color` — это ключ темы или цвет, такой как `'red'`. `wrap` — это значение, например `'wrap'`, `'truncate'`, `'truncate-start'`, `'truncate-middle'`, `'truncate-end'` или `'clip'`. Для `maxLines` и `'clip'` требуется Claude Code v2.1.326 или новее. | Везде |
| `Button` | Элемент управления, который вызывает `onPress` | Везде |
| `Link`, `Code`, `Markdown` | Ссылка с `href` и необязательной `label`, блок кода и текст, отформатированный так, как ответы Claude. `Markdown` принимает свое содержимое в свойстве `text`, а не в `children`, и нуждается в `key`, когда вы передаете `onLinkPress`. | Везде |
| `Input`, `Select` | Текстовое поле и выпадающий список | Терминал, Desktop, VS Code |
| `Shader` | [Фон, отрисовываемый на GPU](#animate-a-backdrop-with-a-shader) поверх `Svg` | Desktop |
| `Svg` | Документ SVG | Desktop, VS Code |
| `Client` | Область, нарисованная вторым вашим файлом, для анимации и ввода указателем. Этот файл не получает API модов. Он обращается к вашим хукам путем отправки данных, которые поступают как событие `ui.message`. Если он не загружается, не рисует или не выполняется, ваши хуки получают событие [`ui.fault`](https://code.claude.com/docs/ru/plugins/mods/reference#interface). | Терминал, Desktop |
| `Raster`, `Image` | [Сетка цветных ячеек](#draw-a-grid-of-colored-cells) и изображение | Терминал |

Если ваш модуль — это файл `.tsx` или `.jsx`, вы можете написать дерево как JSX. Сначала деструктурируйте элементы из `$.ui.resolve(e)`.

Если ваш рисунок не отображается, проверьте его дерево на наличие пропа, который элемент не принимает, или дочернего элемента там, где его быть не должно. Хук, который возвращает такое дерево, [завершается сбоем](https://code.claude.com/docs/ru/plugins/mods/events.md#handle-a-hook-that-fails), а [строка `hook skipped`](https://code.claude.com/docs/ru/plugins/mods/troubleshoot#a-pane-or-band-is-empty) называет ваш мод и правило, которое нарушило дерево. Для `Text` в панели с пропом `bogusProp` эта строка выглядит так:

```text theme={null}
my-mod: ui.render hook skipped: returned the wrong shape (a tree Pane refuses: Text prop "bogusProp" is not allowed)
```

### `Link` в приложении Desktop и VS Code

В приложении Desktop и расширении VS Code `Link` отображается как обычный текст, если его `href` не соответствует следующим требованиям:

* **Схема и хост**: URL `https:` или URL `http://localhost`, например `http://localhost:3000`
* **Без `@`**: записывайте `@` в пути или запросе как `%40`
* **Написание**: то, что возвращает `new URL(href).href`, за исключением отсутствующего `/` после хоста. Это исключает хост в верхнем регистре, пробел и `:443` в URL `https:`.

В терминале эти требования не действуют.

### Когда `Client` завершается сбоем

В терминале, когда файл, который запускает `Client`, завершается сбоем, тусклая строка, например `my-mod: Client client/spinner.js: boom`, занимает место `Client`, а остальная часть вашего рисунка по-прежнему отображается.

Если ваш мод обрабатывает [`ui.fault`](https://code.claude.com/docs/ru/plugins/mods/reference#interface), Claude Code затем [рисует сайт заново](#when-claude-code-redraws-without-being-asked).

### Рисование сетки цветных ячеек

Для тепловой карты, спарклайна или игровой доски в терминале нарисуйте один `Raster`, а не `Box` для каждой ячейки. `Raster` принимает `key`, его размер в `columns` и `rows`, и `cells` — строку base64, которая упаковывает каждую ячейку. Каждая ячейка — это три числа: кодовая точка символа, его цвет и цвет фона. Цвет — это 24-битное значение RGB в шестнадцатеричной записи, например `0xc62828` для красного. Значение `0x01000000`, на единицу выше этого диапазона, означает цвет терминала по умолчанию.

Приложения, кроме терминала, не имеют `Raster`, поэтому проверьте `e.surface` и нарисуйте текст там. Это тело панели рисует тепловую карту три на два:

```javascript theme={null}
// The value that means "use the terminal's default color"
const DEFAULT_COLOR = 0x01000000

// Pack rows of [character, color] pairs into the one string a Raster takes
// One cell is three numbers: the character's code point, its color, and its background
function cellsOf(rows) {
  const numbers = rows.flat().flatMap(([char, color]) => [char.codePointAt(0), color, DEFAULT_COLOR])
  return new Uint8Array(Uint32Array.from(numbers).buffer).toBase64()
}

on('ui.render', { component: 'Pane' }, async ($, e, next) => {
  // Draw only in the pane opened with the id 'heat'
  if (e.requestId !== 'heat') return next(e)
  const { Box, Text, Raster } = $.ui.resolve(e)
  // Two rows of three cells, each a block character and its color
  const rows = [
    [['█', 0x2e7d32], ['█', 0xf9a825], ['█', 0xc62828]],
    [['█', 0x2e7d32], ['█', 0x2e7d32], ['█', 0xf9a825]],
  ]
  if (e.surface !== 'terminal') {
    return Text({ children: ['The heat map needs the terminal.'] })
  }
  return Box({
    flexDirection: 'column',
    children: [Raster({ key: 'grid', columns: 3, rows: 2, cells: cellsOf(rows) })],
  })
})
```

В терминале панель показывает сетку:

![A pane in the terminal that holds a small grid of colored blocks, two rows of three. The top row is green, amber, and red. The bottom row is green, green, and amber.](https://mintcdn.com/claude-code/dgiVO_Od1X1faduV/images/mods-heat-map.svg?fit=max\&auto=format\&n=dgiVO_Od1X1faduV\&q=85\&s=b91bcce3bad74bc851149133d4acc5d5)

Массив `rows` — это часть, которую вы бы изменили, и `cellsOf` превращает его в упакованную строку. Хук рисует только в панели, чей `id` — это `heat`, поэтому откройте один с `$.ui.open({ id: 'heat' })` из команды, как пример [`hello-tabs`](#build-a-pane-with-tabs) открывает свою панель.

Каждый символ должен быть шириной в одну ячейку. Чтобы анимировать `Raster`, который уже на экране, вызовите `$.ui.blit` с `id` панели как `requestId`, `key` `Raster`, тем же размером и новыми ячейками. Для этого примера это `$.ui.blit({ requestId: 'heat', key: 'grid', columns: 3, rows: 2, cells: cellsOf(newRows) })`. Он перерисовывает только этот элемент без повторного запуска вашего хука `ui.render`.

## Ответ на нажатия и ввод

Когда пользователь нажимает кнопку, вводит текст в поле или выбирает из списка, который нарисовал ваш мод, Claude Code вызывает обратный вызов этого элемента управления, который выполняется в вашем модуле. Каждый элемент управления принимает свои собственные обратные вызовы:

* **`Button`**: принимает `onPress(e)`, где `e.surface` — это приложение, из которого пришло нажатие
* **`Input`**: принимает `onSubmit(value)` и `onInput(value)`
* **`Select`**: принимает `onSelect(value)` с его выборами в `options`, список по крайней мере одного выбора с уникальными значениями, такой как `[{ value: 'sm', label: 'Small' }, { value: 'lg', label: 'Large' }]`

### Каким элементам управления нужен `key`

Дайте каждому `Input` и `Select` проп `key`, например `key: 'size'`. `Button` может обойтись без `key`, если у него есть проп `label` или единственный строковый дочерний элемент. Тогда его ключом служит значение `label` или эта строка.

Тесты и другие моды определяют элемент управления по его ключу:

* **Тесты**: [тест](https://code.claude.com/docs/ru/plugins/mods/test.md#test-a-drawing) нажимает или вводит текст в элемент управления по его ключу.
* **Другие моды**: Claude Code запускает [`ui.press`, `ui.input` или `ui.select`](https://code.claude.com/docs/ru/plugins/mods/reference#interface) с ключом элемента управления в `e.element` до того, как выполнить обратный вызов этого элемента управления. Хук другого мода также может [выполняться для этого события](https://code.claude.com/docs/ru/plugins/mods/events.md#hook-other-mods-drawings-and-controls). Этот хук видит, что пользователь ввел в ваш `Input`, и может изменить этот текст или не дать вашему обратному вызову выполниться. API модов не дает этому моду метода для нажатия ваших кнопок.

Если сообщение говорит `needs a key` или `is drawn twice`, [найдите причину по этому сообщению](https://code.claude.com/docs/ru/plugins/mods/troubleshoot.md#needs-a-key).

### Фокус клавиатуры и горячие клавиши

Ваш мод никогда не читает клавиатуру сам. Пользователь нажимает клавишу, Claude Code решает, для какого из ваших элементов управления она предназначена, и запускается обратный вызов этого элемента управления. Кроме [горячей клавиши цифры на полосе или привязки `action`](https://code.claude.com/docs/ru/plugins/mods/reference#elements), это происходит только пока ваша панель или полоса имеет фокус клавиатуры. Остальное время клавиши идут в промпт.

В [расширении VS Code](#draw-in-the-vs-code-extension) у кнопок нет горячих клавиш: пользователь щелкает по кнопке или нажимает на ней Enter и вводит текст в поля.

#### Как панель получает фокус клавиатуры

Панель получает фокус клавиатуры, когда:

* Ваш мод открывает ее с `focus: true` из команды или нажатия
* Пользователь нажимает Ctrl+X, затем Tab
* Пользователь щелкает по ней, для чего в терминале нужен [полноэкранный рендеринг](https://code.claude.com/docs/ru/fullscreen.md)

Claude Code предоставляет `focus: true` только пока промпт пуст и ничто другое не имеет фокус клавиатуры. Панель, которая открывается, пока пользователь печатает, не берет его нажатия клавиш.

#### Что делает каждая клавиша

Эта таблица перечисляет, что делает клавиша, пока ваша панель или полоса имеет фокус клавиатуры:

| Клавиша | Что она делает |
| :- | :- |
| Tab | Переходит к следующему элементу управления |
| Up и Down | Перемещаются между элементами управления, пока ваше рисование подходит. Когда панель или полоса имеет больше строк, чем может показать, они прокручивают ее. В `Input` в терминале они [перемещают между строками поля](https://code.claude.com/docs/ru/plugins/mods/gallery.md#input), а с его первой или последней строки переходят к элементу управления перед ним или после него. |
| Enter | Нажимает сфокусированный `Button`, отправляет сфокусированный `Input` или выбирает в `Select` |
| Горячая клавиша кнопки | Нажимает эту кнопку. Пока `Input` имеет фокус, каждая печатаемая клавиша идет в поле. |
| Page Up, Page Down, Home и End | Прокручивают вашу панель или полосу, когда в ней больше строк, чем она может показать |
| Ctrl+X, затем клавиша со стрелкой | Изменяет размер вашей панели. Left или Up дают ей больше места, а Right или Down возвращают место обратно. Панель рядом с транскриптом перестает расширяться на 45% ширины терминала. |
| Ctrl+X, затем X | Закрывает вашу панель, даже пока одно из ее полей имеет фокус |
| Ctrl+X, затем Ctrl+A | [Сворачивает полосу](#when-the-user-collapses-the-band) до одной строки, пока в ней рисует мод, или снова разворачивает ее. Эти клавиши работают и тогда, когда фокус находится в промпте. |
| Esc | Возвращает фокус клавиатуры в промпт. С `closeOnEscape: true`, он также закрывает панель. |

Мод не может привязать Tab или клавиши со стрелками к чему-либо еще, поэтому игра управляется с помощью `w`, `a`, `s` и `d`.

#### Установка горячей клавиши и первого фокуса

* **`hotkey`**: чтобы позволить пользователю нажать `Button` одной клавишей, дайте ему `hotkey` одной цифры или одной строчной буквы, как в `hotkey: 'a'`
* **`autoFocus`**: чтобы выбрать, какой элемент управления имеет фокус при открытии панели, добавьте `autoFocus: true` к нему. В [расширении VS Code](#draw-in-the-vs-code-extension) `autoFocus` ничего не делает: элемент управления рисуется так, как если бы вы его не указали, и вам не нужно ничего менять. Проп принимает только `true`, поэтому не указывайте его для остальных элементов управления.

То, как горячая клавиша показывается, зависит от кнопки и приложения:

| Кнопка | В терминале | В приложении Desktop | В расширении VS Code |
| :- | :- | :- | :- |
| С скобками, по умолчанию | `[ Add one ]`, без показанной горячей клавиши | Метка с маленькой клавишей рядом | Метка, а горячая клавиша ничего не делает |
| С `plain: true` | `1: One` | Метка с маленькой клавишей рядом | Метка, а горячая клавиша ничего не делает |

В терминале назовите клавишу в метке кнопки в скобках или используйте `plain: true`, чтобы пользователь мог видеть, что нажать. [Справка элементов](https://code.claude.com/docs/ru/plugins/mods/reference.md#elements) имеет другие правила `Button`: `action`, горячие клавиши цифр на полосе и две кнопки на одной горячей клавише.

#### Когда пользователь сворачивает полосу

В терминале, пока мод рисует в полосе, пользователь может свернуть полосу до одной строки, чтобы она не мешала:

* **Щелкнуть `[-]`**: пока полоса развернута, Claude Code рисует эту отметку у правого края ее первой строки. В [полноэкранном рендеринге](https://code.claude.com/docs/ru/fullscreen.md) пользователь щелкает по ней, чтобы свернуть полосу.
* **Нажать Ctrl+X, затем Ctrl+A**: это работает независимо от того, где находится фокус клавиатуры — в промпте, в полосе или в панели. Пользователь может [привязать к этому другие клавиши](https://code.claude.com/docs/ru/keybindings.md#above-prompt-actions) через действие `abovePrompt:toggle`.

Свернутая полоса скрывает все, что моды рисуют в ней, и вместо этого показывает одну тусклую строку, в которой названы клавиши для ее разворачивания в соответствии с привязками пользователя:

```text theme={null}
▸ plugin panel hidden · ctrl+x ctrl+a or click to show
```

Те же клавиши, а в полноэкранном рендеринге — щелчок по этой строке, снова разворачивают полосу. До этого ничто не нажимает кнопки в ней: ни горячая клавиша, ни цифра, введенная в пустой промпт, ни сочетание клавиш для [`action`](https://code.claude.com/docs/ru/plugins/mods/reference#elements) кнопки. Если полоса имеет фокус клавиатуры в момент, когда пользователь ее сворачивает, фокус возвращается в промпт, а Ctrl+X, затем Tab пропускает полосу, пока она свернута.

Полоса остается свернутой, пока пользователь ее не развернет, даже после `/clear`, и снова разворачивается при следующем запуске Claude Code. Ваш мод не может развернуть ее. Не делайте полосу единственным местом, где ваш мод показывает то, на что пользователь должен ответить. Чтобы показывать это в другом месте только пока полоса свернута, читайте `e.props.isCollapsed` в вашем хуке `ui.render`, который продолжает выполняться. `isCollapsed` требует Claude Code v2.1.321 или новее.

### Получение введенного текста и рисование строки для каждого элемента

Многие панели — это текстовое поле со списком под ним. Пример в этом разделе — панель заметок: вы вводите заметку и нажимаете Enter, чтобы добавить ее, и каждая заметка имеет кнопку `x`, которая удаляет ее. С двумя добавленными заметками терминал рисует панель таким образом:

```text theme={null}
╭────────────────────────────────────────────────────────✕─╮
│ Note: Type a note and press Enter ⏎ add                  │
│ x buy milk │
│ x call bob │
╰──────────────────────────────────────────────────────────╯
```

`✕` на верхней границе — это собственная отметка Claude Code для закрытия панели.

Пример использует следующие техники:

* **Получение введенного текста**: `Input` вызывает `onSubmit(value)` с текстом поля, когда пользователь нажимает Enter, и `onInput(value)` при каждом изменении
* **Рисование списка**: отобразите ваши данные в одну строку каждый, и дайте каждой кнопке строки свой собственный `key`

Этот хук рисует содержимое панели:

```javascript theme={null}
// The list the pane draws
let notes = []

on('ui.render', { component: 'Pane' }, async ($, e, next) => {
  // Draw only in the pane opened with the id 'notes'
  if (e.requestId !== 'notes') return next(e)
  const { Box, Text, Button, Input } = $.ui.resolve(e)
  const redraw = () => $.ui.invalidate('ui.render')

  return Box({
    flexDirection: 'column',
    children: [
      Input({
        key: 'new-note',
        label: 'Note',
        placeholder: 'Type a note and press Enter',
        // The text the field starts with
        value: '',
        submitLabel: 'add',
        autoFocus: true,
        // Runs when you press Enter in the field
        onSubmit: async (value) => {
          // Ignore an empty line
          if (!value.trim()) return
          notes = [...notes, value.trim()]
          redraw()
          await $.store.set('notes', notes)
        },
      }),
      // One row for each note: a delete button, then the note's text
      ...notes.map((note, i) =>
        Box({
          flexDirection: 'row',
          columnGap: 1,
          children: [
            Button({
              // A key of its own, so each row's button can be told apart
              key: 'delete-' + i,
              label: 'x',
              plain: true,
              onPress: async () => {
                notes = notes.filter((_, j) => j !== i)
                redraw()
                await $.store.set('notes', notes)
              },
            }),
            Text({ children: [note] }),
          ],
        }),
      ),
    ],
  })
})
```

Чтобы попробовать панель:

* **Добавить заметку**: введите строку и нажмите Enter. Строка появляется как новая строка, и поле очищается.
* **Удалить заметку**: нажимайте Tab, пока кнопка `x` заметки не получит фокус, затем нажмите Enter. `x` — это метка кнопки, а не горячая клавиша, поэтому ввод буквы не нажимает ее.

Каждое изменение следует тому же циклу рендеринга, что и `hello-tabs`: обратный вызов изменяет `notes`, вызывает `redraw` и сохраняет список в `$.store`. Если ваш хук снова рисует панель, пока пользователь вводит заметку, поле сохраняет его текст, пока хук каждый раз передает одно и то же `value`. Чтобы заменить его текст своим, передайте другое `value`.

Пример сохраняет заметки и не загружает их. Чтобы вернуть их в следующей локальной сессии, прочитайте их в хуке `session.start`, как `hello-tabs` читает `count`.

Следующие свойства составляют строку поля, `Note: Type a note and press Enter ⏎ add`:

| Свойство | В примере | Что это такое |
| :- | :- | :- |
| `label` | `Note` | Текст перед полем. Терминал рисует `: ` после него. |
| `placeholder` | `Type a note and press Enter` | Тусклый текст, который показывается, пока поле пусто |
| `value` | `''` | Текст, с которого начинается поле. Здесь он пуст, поэтому показывается `placeholder`. |
| `submitLabel` | `add` | Слово после `⏎`, которое говорит, что делает Enter |

Отправка `Input` не запускает ход, если ваш обратный вызов не вызывает [`$.prompt.submit`](https://code.claude.com/docs/ru/plugins/mods/api#start-a-turn-from-a-background-job).

## Перерисовка сайта

Рисование — это снимок: оно показывает то, что ваш хук `ui.render` вернул в последний раз, когда хук запустился. Чтобы показать что-то новое, хук должен запуститься снова. Claude Code запускает его снова для некоторых изменений, и ваш мод просит остальное.

### Когда Claude Code перерисовывает без запроса

Claude Code запускает ваш хук `ui.render` снова, когда пропсы сайта изменяются или ширина терминала изменяется. Когда `Client` в сайте завершается сбоем и ваш мод обрабатывает [`ui.fault`](https://code.claude.com/docs/ru/plugins/mods/reference#interface), Claude Code запускает хук ещё раз после того, как ваши хуки `ui.fault` вернут результат, чтобы ваш хук `ui.render` мог исключить этот `Client`. Он не запускает хук на таймере и не может сказать, когда переменная в вашем модуле изменяется.

### Перерисовка при изменении ваших данных

Чтобы ваши сайты были нарисованы снова после изменения ваших собственных данных, вызовите `$.ui.invalidate('ui.render')`. Эта панель считает нажатия. Обратный вызов кнопки изменяет `count`, затем просит перерисовку:

```javascript theme={null}
let count = 0

on('ui.render', { component: 'Pane' }, async ($, e, next) => {
  if (e.requestId !== 'counter') return next(e)
  const { Box, Text, Button } = $.ui.resolve(e)
  return Box({
    flexDirection: 'row',
    columnGap: 2,
    children: [
      Button({
        key: 'more',
        label: 'Add one',
        onPress: () => {
          count += 1
          // The data changed, so ask Claude Code to draw the pane again
          $.ui.invalidate('ui.render')
        },
      }),
      Text({ children: ['Count: ' + count] }),
    ],
  })
})
```

Каждое нажатие поднимает число в панели. Пример [`hello-tabs`](#build-a-pane-with-tabs) оборачивает тот же вызов в свою функцию `redraw`.

Значение, которое вы сохраняете в [`$.state`](#keep-a-value-in-\$-state), не нуждается в вызове, потому что написание значения перерисовывает сайты, которые его читают.

### Перерисовка на таймере

Чтобы сохранить часы, обратный отсчет или значение извне сессии в актуальном состоянии, перерисовывайте по расписанию. Запустите таймер в хуке `session.start` модуля. Если модуль уже имеет один, как `hello-tabs`, добавьте строку [`$.clock.every`](https://code.claude.com/docs/ru/plugins/mods/api#run-work-in-the-background) к нему:

```javascript theme={null}
on('session.start', async ($, e, next) => {
  // Every 1000 milliseconds, ask Claude Code to draw your sites again
  $.clock.every(1000, () => $.ui.invalidate('ui.render'))
  return next(e)
})
```

Теперь Claude Code запускает ваш хук `ui.render` раз в секунду. Таймер останавливается после перезагрузки модуля, и новый экземпляр модуля запускает собственный таймер.

### Как часто сайт может перерисовываться

Claude Code ограничивает частоту перерисовок сайта, поэтому ваш мод может вызывать `$.ui.invalidate` так часто, как изменяются его данные. О том, как часто может перерисовываться каждый сайт, см. [таблицу лимитов](https://code.claude.com/docs/ru/plugins/mods/reference.md#limits).

Вызовы, которые приходят быстрее, чем лимит, объединяются в одну перерисовку. Эта перерисовка запускает ваш хук один раз, и хук читает ваши данные такими, какие они есть в этот момент, поэтому показывается последнее значение и значения между ними не показываются. Анимация не может работать быстрее, чем лимит.

## Сохранение состояния

От того, где мод хранит значение, зависит, как долго оно существует: пока модуль не перезагрузится, пока сессия не закончится или от одной сессии к другой. Выбирайте по тому, как долго значение должно существовать:

| Сохраняйте это в | Это длится до | Используйте это для |
| :- | :- | :- |
| Переменная уровня модуля | Модуль перезагружается, что происходит каждый раз, когда вы сохраняете файл во время разработки | Значения, которые вы можете потерять, как `tab` в `hello-tabs` |
| `$.state` | Сессия заканчивается, или пользователь запускает `/clear`, `/resume` или `/branch` | Значения, от которых зависит отрисовка и которые должны пережить перезагрузку |
| `$.store` | Ваш мод удаляет его, или ни одна сессия не читает и не пишет в хранилище в течение [`cleanupPeriodDays`](https://code.claude.com/docs/ru/settings-reference#cleanupperioddays). В облачной сессии, размещенной Anthropic, [значения могут пропасть раньше](#store-in-cloud-sessions). | Настройки, история, все, что пользователь ожидает найти в следующий раз |

`$.store` — это хранилище ключ-значение, сохраненное как собственный файл JSON вашего плагина в `~/.claude/plugins/store/`. `$.store.get(key)` разрешается в значение или `undefined`, а `$.store.set(key, value)` принимает любое значение JSON.

### Обработка отсутствующих значений `$.store` в облачных сессиях

В размещенной Anthropic [облачной среде](https://code.claude.com/docs/ru/cloud-environments.md) Claude Code сохраняет `$.store` на виртуальной машине сессии, поэтому `$.store.get` разрешается в `undefined` для ключа, который ваш мод сохранил только на другом компьютере или другой виртуальной машине. Задавайте каждому значению значение по умолчанию, как в `(await $.store.get('count')) ?? 0`, чтобы учесть такие случаи:

* **Пользователь запускает новую облачную сессию**: она начинается без значений, сохраненных предыдущими локальными или облачными сессиями
* **Пользователь повторно открывает сессию после того, как ее виртуальная машина была [освобождена](https://code.claude.com/docs/ru/claude-code-on-the-web.md#environment-expired)**: сессия запускается на новой виртуальной машине, без значений, которые она сама сохранила

### Сохранение значения в `$.state`

`$.state` хранит значения на протяжении сессии и выполняет перерисовку за вас. Это реактивное состояние: хук `ui.render`, который читает значение, подписывается на него, поэтому Claude Code перерисовывает это место каждый раз, когда вы записываете значение, и вам не нужно вызывать `$.ui.invalidate`. Значение в `$.state` также переживает перезагрузку модуля, чего переменная не делает.

Чтобы настроить его, объявите ваши значения, укажите в манифесте путь к объявлению, затем определите и используйте каждое значение. Примеры перемещают `count` из `hello-tabs` в `$.state`.

#### Объявление значений

Объявите значения в файле объявления типов. Внешний ключ — это имя вашего плагина, а каждая запись под ним — это значение и его тип. Сохраните это как `hello-tabs/types/index.d.ts`:

```typescript hello-tabs/types/index.d.ts theme={null}
declare module 'claude-code' {
  interface PluginState {
    'hello-tabs': {
      tab: 'one' | 'two'
      count: number
    }
  }
}
```

#### Указание манифеста на объявление

Чтобы `claude plugin validate` мог проверить ваш код по этому файлу, добавьте в манифест поле `types` с его путем:

```json hello-tabs/.claude-plugin/plugin.json theme={null}
{
  "name": "hello-tabs",
  "version": "0.1.0",
  "description": "Opens a pane with two tabs and a counter",
  "author": { "name": "Your Name" },
  "types": "./types/index.d.ts"
}
```

#### Определение, чтение и запись значения

В вашем модуле определите каждое значение со значением по умолчанию, прочитайте его при отрисовке и запишите его из обратного вызова. `atom` задает имя значения и его значение по умолчанию, `read` возвращает его, а `update` записывает его. Эти три помощника вызывают `$.state.get` и `$.state.set` за вас:

```javascript theme={null}
import { atom, read, update } from 'claude-code'

// At the top of the module: name the value and give its default
const count = atom({ plugin: 'hello-tabs', key: 'count' }, 0)

// In the ui.render hook: read the value to draw it
const n = await read($, count)

// In a Button: write a new value from the old one
onPress: () => update($, count, (value) => value + 1)
```

Поскольку хук `ui.render` прочитал `count`, Claude Code запускает хук снова каждый раз, когда кнопка записывает его.

К коду применяются следующие правила:

* **Пишите `plugin` и `key` как строковые литералы**: `claude plugin validate` читает их из вашего исходного кода
* **Храните результат каждого вызова `atom` в `const`**: если вы объявите `count` с помощью `let`, валидация завершится ошибкой `takes a source the scan can read`
* **Объявите каждое значение в файле объявления типов**: в противном случае валидация завершится ошибкой `hello-tabs.count is not declared`
* **Записывайте из обратного вызова или хука другого события**: хук `ui.render` может читать состояние, но не может записывать его, поэтому записывайте из `onPress`, `onSubmit` или хука для другого события

#### Изменение `hello-tabs` для использования `$.state`

Чтобы переместить `count` в `hello-tabs` в `$.state`, измените каждую строку, которая его использует:

* **В верхней части модуля**: добавьте строку `import` и замените `let count = 0` на строку `atom`
* **В хуке `ui.render`**: добавьте строку `read` перед `tabButton` и отрисуйте `'Count: ' + n` в `Text`
* **В кнопке Add one**: замените `onPress` на вариант из раздела [Сохранение из более чем одной сессии](#save-from-more-than-one-session), который сохраняет счетчик, а также записывает его
* **В хуке `session.start`**: замените две строки, которые читают `saved`, на вызов `loadCount` из раздела [Повторная загрузка сохраненного значения после `/clear`](#load-a-saved-value-again-after-clear)

Оставьте `redraw` для кнопок вкладок, потому что `tab` по-прежнему является переменной.

### Повторная загрузка сохраненного значения после `/clear`

Если ваш мод копирует сохраненное значение из `$.store` в `$.state` при `session.start`, он должен скопировать его снова после `/clear`, `/resume` или `/branch`. Эти команды сбрасывают каждое значение `$.state` к значению по умолчанию, а `session.start` повторно не срабатывает. [`classic.SessionStart`](https://code.claude.com/docs/ru/plugins/mods/events#hook-the-settings-hook-events) же срабатывает после каждой из них, с `e.source`, установленным в `clear`, `resume` или `fork`, поэтому скопируйте значение снова в хуке на это событие. В противном случае ваша отрисовка покажет значение по умолчанию, а обратный вызов, который сохраняет значение `$.state`, запишет значение по умолчанию поверх того, что вы сохранили.

Этот код загружает `count` из обоих хуков. Он основан на версии `hello-tabs` с `$.state`, где `count` — это атом, а `update` импортирован. Поместите `loadCount` выше `register` и добавьте вызов `loadCount` в уже имеющийся у вас хук `session.start`. `classic.SessionStart` также срабатывает при запуске и после сжатия контекста, которое не сбрасывает `$.state`, поэтому фильтр по `source` ограничивает хук тремя сбросами:

```javascript theme={null}
// Copy the saved count from $.store into $.state, or 0 if nothing is saved
async function loadCount($) {
  const saved = Number((await $.store.get('count')) ?? 0)
  await update($, count, () => saved)
}

// Runs before your first prompt, and again after a reload
on('session.start', async ($, e, next) => {
  await loadCount($)
  return next(e)
})

// Runs again after /clear, /resume, and /branch, which reports fork
on('classic.SessionStart', { source: ['clear', 'resume', 'fork'] }, async ($, e, next) => {
  await loadCount($)
  return next(e)
})
```

С обоими хуками панель показывает после `/clear` сохраненный счетчик, а не `0`, и следующее нажатие **Add one** прибавляет к сохраненному счетчику.

`loadCount` записывает сохраненное значение поверх того, что находится в `$.state`, а `session.start` срабатывает снова каждый раз, когда модуль перезагружается. Чтобы хранилище не отставало, сохраняйте при каждом изменении, как это делает кнопка **Add one**.

Чтобы проверить перезагрузку без сессии, [протестируйте отрисовку после `/clear`](https://code.claude.com/docs/ru/plugins/mods/test#test-a-drawing-after-clear).

### Сохранение из более чем одной сессии

Локальные сессии на вашем компьютере, которые запускают ваш мод, используют одно общее `$.store`. `get`, за которым следует `set`, не является атомарной операцией. Когда две сессии каждая читают значение, изменяют его и записывают обратно, возникает гонка, и вторая запись заменяет первую.

Чтобы сделать это менее вероятным:

* **Дайте каждому элементу собственный ключ**: `set` изменяет только свой ключ, поэтому сессии, которые записывают разные ключи, не перезаписывают друг друга
* **Читайте повторно прямо перед записью**: для значения, которое изменяют несколько сессий, выполните `get` для ключа в обратном вызове и сформируйте новое значение на его основе, а не на основе копии, загруженной при `session.start`. Запись другой сессии все равно будет потеряна, если она произойдет между вашими `get` и `set`.

Эта кнопка прибавляет единицу к тому, что сейчас содержится в хранилище, затем обновляет отрисовку:

```javascript theme={null}
onPress: async () => {
  // Read what the store holds now, which another session may have changed
  const saved = Number((await $.store.get('count')) ?? 0)
  // Save the new count, then show it
  await $.store.set('count', saved + 1)
  await update($, count, () => saved + 1)
}
```

Если вторая сессия нажала свою кнопку три раза с момента запуска этой сессии, это нажатие покажет и сохранит счетчик, который включает эти три нажатия.

## Следующие шаги

* [Реагирование на события](https://code.claude.com/docs/ru/plugins/mods/events.md): питайте ваше рисование из вызовов инструментов и ходов
* [Использование API модов](https://code.claude.com/docs/ru/plugins/mods/api.md): питайте ваше рисование из таймеров и вызовов модели
* [Тестирование рисования](https://code.claude.com/docs/ru/plugins/mods/test.md#test-a-drawing): нажимайте ваши кнопки из теста, на более чем одной поверхности
* [Сайты рендеринга](https://code.claude.com/docs/ru/plugins/mods/reference.md#render-sites) и [элементы](https://code.claude.com/docs/ru/plugins/mods/reference.md#elements): свойства каждого сайта и свойства каждого элемента
