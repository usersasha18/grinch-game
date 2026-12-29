# Архитектура Algogol

Клиентская часть сайта-игры **Algogol**: четыре вкладки сайта, полностью рабочие «Настройки»,
заглушка игрового окна на вкладке «Игра» и подключённый игровой движок, сцена которого пока
скрыта. «Знакомство» и «Кодеры» наполнены материалами команд (`E:\arhiv2011` и `E:\zpbr`).

Стек: чистые **ES-модули + Canvas 2D + DOM**, без сборщика и зависимостей. Запускается в любом
современном браузере и на GitHub Pages.

## Принципы

1. **Ядро не знает о конкретной игре.** `game` использует сервисы `core`; `ui` и `api` —
   самостоятельные адаптеры; `Game` — композиционный корень, который собирает сервисы (включая
   `UIManager`) и передаёт их сценам. `src/main.js` — единственное место, где соединяются сайт,
   вкладки, настройки и игра.
2. **Два уровня интерфейса не смешиваются.**
   - **Сайт** — вкладки «Знакомство», «Кодеры», «Игра», «Настройки»: `TabNavigation`,
     `SettingsPanel`, `Toast`; разметка в `index.html`, стили в `css/main.css`.
   - **Игровая сцена** — `#game-stage` внутри вкладки «Игра»: canvas и DOM-экраны `UIManager`
     (`data-screen`, `data-action`, `data-ui`). Сейчас сцена скрыта до подключения бэкенда.
3. **Бэкенд изолирован в `src/api`.** Сцены и UI не вызывают `fetch` напрямую — только методы
   `ApiClient`. Появится реальное API — правится один слой.
4. **Связь модулей — через события** (`EventBus`) и явные сервисы в `game`. Глобальные
   переменные — только `window.__algogol` и `window.__algogolSite` для отладки.
5. **Фиксированный шаг логики** (`1/60` с) и переменный рендер — предсказуемое движение
   при любой частоте монитора.
6. **Настройки — единая точка правды.** `SettingsManager` применяет значения к `AudioManager`
   и `Renderer`, сохраняет их в `Storage` и сообщает об изменениях событием `settings:changed`.
   UI только отображает состояние и вызывает методы сервиса.

## Структура проекта

```
algogol/
├── index.html                  # шапка, 4 вкладки, панели, скрытая игровая сцена, toast
├── css/
│   └── main.css                # дизайн-система, компоненты, адаптивность, reduced motion
├── assets/
│   ├── favicon.svg             # иконка в палитре проекта
│   ├── fonts/
│   │   ├── nunito-cyrillic.woff2
│   │   ├── nunito-latin.woff2
│   │   └── OFL.txt             # лицензия шрифта
│   ├── images/                 # графика (пока пусто)
│   ├── audio/                  # звуки и музыка (пока пусто)
│   └── data/                   # JSON-данные: уровни, баланс и т. п. (пока пусто)
├── src/
│   ├── main.js                 # bootstrap: конфиг → Game → UI сайта → вкладки → start()
│   ├── config/
│   │   └── gameConfig.js       # CONFIG (версия, viewport, цикл, settings, API) и KEY_BINDINGS
│   ├── core/                   # Движок и общие сервисы
│   │   ├── Game.js             # Сборка сервисов, связка цикла и сцен
│   │   ├── GameLoop.js         # requestAnimationFrame + фиксированный шаг + пауза
│   │   ├── Scene.js            # Базовый класс сцены (enter/update/render/exit)
│   │   ├── SceneManager.js     # Регистрация и переключение сцен
│   │   ├── Renderer.js         # Canvas 2D: DPR, resize, setMaxPixelRatio, clear
│   │   ├── InputManager.js     # Клавиатура (действия) и указатель; setEnabled
│   │   ├── AssetLoader.js      # Загрузка изображений/аудио/JSON по манифесту
│   │   ├── AudioManager.js     # Звук, mute/volume (хранятся в Storage)
│   │   ├── SettingsManager.js  # Звук + графика + движение: применение, сохранение, сброс
│   │   ├── Storage.js          # localStorage с префиксом и JSON
│   │   ├── EventBus.js         # Подписки/события
│   │   └── events.js           # Имена событий (EVENTS)
│   ├── game/                   # Всё, что специфично для Algogol
│   │   ├── assets.js           # Манифест ресурсов для AssetLoader (пока пуст)
│   │   ├── scenes/
│   │   │   ├── BootScene.js    # Загрузка ресурсов → меню
│   │   │   ├── MenuScene.js    # Меню движка (сейчас в скрытой сцене)
│   │   │   └── GameScene.js    # Песочница-заглушка (сейчас в скрытой сцене)
│   │   ├── state/
│   │   │   └── GameState.js    # Состояние сессии (счёт, статус), события изменений
│   │   ├── entities/
│   │   │   ├── Entity.js       # Базовая сущность мира
│   │   │   ├── Player.js       # Игрок (заглушка)
│   │   │   └── Target.js       # Цель (заглушка)
│   │   └── systems/            # (создать при необходимости) физика, коллизии, ИИ, правила
│   ├── ui/
│   │   ├── UIManager.js        # Экраны и HUD игровой сцены, setText, делегирование data-action
│   │   ├── TabNavigation.js    # Вкладки сайта: клики, клавиатура, хэш, tab:changed
│   │   ├── SettingsPanel.js    # Контроллер вкладки «Настройки»
│   │   └── Toast.js            # Всплывающие уведомления
│   ├── api/
│   │   ├── HttpClient.js       # fetch-обёртка: baseUrl, таймаут, JSON, токен, ApiError
│   │   └── ApiClient.js        # Методы будущего API (auth, профиль, матчи, рейтинг)
│   └── utils/
│       └── math.js             # clamp, lerp, randomRange, randomInt, distance
├── docs/
│   └── ARCHITECTURE.md         # Этот документ
├── scripts/
│   └── serve.ps1               # Локальный статический сервер для Windows
├── .editorconfig
├── .gitignore
├── .nojekyll                   # Для GitHub Pages
└── README.md
```

## Как это работает

### Запуск

`src/main.js`:

1. Читает конфиг (в т. ч. `<meta name="algogol-api">`) и создаёт `Game`. Конструктор `Game`
   собирает `bus`, `storage`, `renderer`, `input`, `assets`, `audio`, `settings` (`SettingsManager`),
   `ui` (`UIManager`), `api` и `scenes`.
2. Регистрирует сцены `boot`, `menu`, `game` (они работают внутри `#game-stage`).
3. Создаёт `Toast`, `SettingsPanel` (связывает форму настроек с `game.settings`) и
   `TabNavigation`, вызывает `tabs.init()` — активной становится вкладка из хэша адреса
   или первая («Знакомство»). Начальная вкладка выбирается без события `tab:changed`.
4. Подписывается на `tab:changed` и `scene:changed`, чтобы управлять игровым циклом и вводом:
   - игровой цикл снимается с паузы только на вкладке «Игра»;
   - `input.setEnabled(true)` включается только когда открыта вкладка «Игра» **и** активна
     сцена `game`; настройки, вкладки и остальной сайт не теряют стрелки/Esc из-за игровых
     привязок. При выключении зажатые действия и указатель сбрасываются.
5. Запускает `game.start()`: цикл стартует, `BootScene` загружает манифест ресурсов и переходит
   в `menu`. Вся эта жизнь идёт в скрытом `#game-stage`, пока бэкенд не подключён.
6. Выставляет `document.querySelectorAll('[data-app-version]')` версию из конфига.

Если стартовая вкладка не «Игра», цикл сразу ставится на паузу (при этом `render` продолжает
вызываться, чтобы движок был готов к показу).

### Вкладки сайта

Разметка в `index.html`:

```html
<nav class="tabs" id="site-tabs" role="tablist" aria-label="Разделы сайта">
  <button role="tab" id="tab-game" aria-controls="panel-game" data-tab="game">Игра</button>
  ...
</nav>
...
<section id="panel-game" role="tabpanel" aria-labelledby="tab-game" data-tab-panel="game" hidden>
  ...
</section>
```

`TabNavigation` (`src/ui/TabNavigation.js`):

- находит кнопки `[role="tab"][data-tab]` внутри `#site-tabs` и панели по `aria-controls`;
- `select(name)` выставляет `aria-selected`, `tabIndex` (0 у активной, −1 у остальных),
  скрывает/показывает панели через `hidden`, обновляет хэш (`history.replaceState`) и испускает
  `EVENTS.TAB_CHANGED` `{ tab, previous }`, только если вкладка действительно сменилась;
- обрабатывает клики, **← / →**, **Home / End** (фокус переходит на выбранную вкладку),
  `hashchange` и элементы `[data-tab-link="name"]` из любого места страницы (например, кнопка
  на витрине «Игры» ведёт в «Настройки» и переводит фокус на вкладку);
- при реальной смене вкладки прокручивает страницу к началу;
- `init()` выбирает вкладку из `location.hash`, иначе `initial` или первую; принимает
  `#intro`, `#coders`, `#game`, `#settings`.

`UIManager` управляет только экранами внутри `#game-stage` (`data-screen`) и к вкладкам сайта
отношения не имеет.

#### Владение вкладками

| Вкладка | Разметка | Статус | Кто меняет |
| --- | --- | --- | --- |
| Знакомство | `<section id="panel-intro" class="tab-panel--intro">`: `.intro-hero`, `.intro-footer` | Контент из `E:\arhiv2011` | другая команда |
| Кодеры | `<section id="panel-coders" class="tab-panel--coders">`: `.team-grid` (14 `.coder-card`) | Контент из `E:\zpbr` | другая команда |
| Игра | `<section id="panel-game">`: `.game-window[data-game-wait]` + скрытый `#game-stage` | Заглушка окна | наша команда |
| Настройки | `<section id="panel-settings">`, `[data-settings]` | Готово | наша команда |

Изменяя «Знакомство» и «Кодеры», сохраняйте `id` панели, `role="tabpanel"`,
`aria-labelledby`, `data-tab-panel`, `tabindex="0"` — шапка, вкладки, подвал, стили и навигация
останутся рабочими. Внутри панелей используются общие классы `.panel-head`, `.eyebrow`, `.title`,
`.title__accent`, `.lead` и собственные `.intro-*` / `.team-grid` / `.coder-card`. Вкладка
«Кодеры» повторяет сетку и оформление из `E:\zpbr` (5 в ряд, 3 на ≤950px, 2 на ≤600px; круглые
аватары 150×150 с пунктирной гирляндой). Фото команды в `E:\zpbr` отсутствуют: в
`.coder-card__avatar` показаны инициалы; фото подставляются заменой `<span>` на
`<img src="assets/images/team/photoN.jpg" alt="Имя">`.

### Вкладка «Игра» и заглушка окна

Пока бэкенд не готов, вкладка «Игра» показывает заглушку `[data-game-wait].game-window`:

- титульную полосу окна: цветные точки, логотип Algogol и метку «Скоро»;
- тёмный экран с декором из `assets/images/` (гирлянда, шар, колокольчики, подарок) и центром
  с иконкой геймпада и подписью «Здесь появится игра».

Игровая сцена `#game-stage` (canvas `#game-canvas` + `#ui-root` с экранами `loading`, `menu`,
`hud`, `pause`) лежит в той же панели, но имеет атрибут `hidden` и нулевой размер для
пользователя. `GameScene` (песочница) остаётся зарегистрированной, но посетителю недоступна:
кнопки «Играть» внутри скрытой сцены не видны и не нажимаются.

**Когда бэкенд появится:**

1. В `index.html` скрыть `[data-game-wait]` и снять `hidden` с `#game-stage` (при необходимости
   перенести заглушку окна в стартовый экран сцены).
2. Реализовать контракт в `src/api/ApiClient.js` и вызывать его из сцен через `this.game.api`.
3. Заменить `GameScene`/`Player`/`Target` на реальный геймплей; при необходимости добавить
   системы в `src/game/systems/` и новые экраны `UIManager` (`data-screen="..."`), не меняя
   вкладки и настройки.
4. Если игровые экраны должны открываться сразу на вкладке «Игра» без меню, поправить
   `BootScene`/`MenuScene` и стартовую сцену в `Game.start()`.
5. `main.js` уже снимает цикл с паузы на вкладке «Игра» и включает `input` при активной сцене
   `game`, так что дополнительная синхронизация не нужна.

### Кадр

```
requestAnimationFrame
  └─ GameLoop:
       update(1/60) × N   →  SceneManager.update → Scene.update
       render(alpha)      →  Renderer.clear() → SceneManager.render → Scene.render
  └─ Game.#update: после шагов вызывается input.endFrame() (сброс wasPressed)
```

`alpha` (0..1) — доля времени до следующего шага логики; нужна для плавной интерполяции
отрисовки, если она понадобится. `loop.pause()` останавливает только `update`, `render`
продолжает работать; `loop.resume()` сбрасывает накопленное время, чтобы игра не «прыгнула».

### Сцены

Сцена — наследник `Scene` с методами `enter(params)`, `update(dt)`, `render(alpha)`, `exit()`.
Доступ к сервисам — через `this.game` (`renderer`, `input`, `ui`, `bus`, `scenes`, `api`,
`storage`, `assets`, `audio`, `settings`, `config`, `loop`).

Сцена может сама вызвать `this.game.scenes.goTo('menu')` из `enter()` (так делает `BootScene`
после загрузки ресурсов).

**Как добавить сцену (например, экран результатов):**

1. `src/game/scenes/ResultsScene.js`:

   ```js
   import { Scene } from '../../core/Scene.js';

   export class ResultsScene extends Scene {
     enter(params) {
       this.game.ui.show('results');
       this.game.ui.setText('final-score', params.score ?? 0);
     }
     exit() {}
   }
   ```

2. В `index.html` добавить экран внутрь `#ui-root`:

   ```html
   <section class="screen" data-screen="results" hidden>
     <h2>Результат: <span data-ui="final-score">0</span></h2>
     <button class="btn btn--primary" data-action="to-menu">В меню</button>
   </section>
   ```

3. В `src/main.js` зарегистрировать: `game.scenes.register('results', new ResultsScene(game))`.
4. Переходить: `this.game.scenes.goTo('results', { score })`.

Помните: пока `#game-stage` скрыт, экраны `UIManager` видны только после снятия `hidden`
(см. раздел про вкладку «Игра»).

### События (EventBus)

`game.bus.on(type, handler)` возвращает функцию отписки. Подписки, оформленные в `enter()`,
обязательно снимайте в `exit()`.

| Событие | Когда | Payload |
| --- | --- | --- |
| `ui:action` | Клик по `[data-action]` внутри `#ui-root` | `{ action, element }` |
| `input:action` | Нажата клавиша действия (работает и на паузе) | `{ action, code }` |
| `scene:changed` | Сцена стала активной | `{ name, previous }` |
| `tab:changed` | Переключена вкладка сайта | `{ tab, previous }` |
| `settings:changed` | Изменилась настройка или выполнен сброс | `{ key, value, settings }` |
| `game:state-reset` | Сброс состояния сессии | — |
| `game:score-changed` | Изменился счёт | `{ score }` |

Новые имена добавляйте в `src/core/events.js`. В `settings:changed` ключи: `audio.muted`,
`audio.volume`, `graphics.quality`, `motion.reduce`; при сбросе — `key: 'reset'`, `value: null`.
`settings` — снимок `SettingsManager.snapshot()`.

### Ввод

`KEY_BINDINGS` в `src/config/gameConfig.js` сопоставляет действие → массив `event.code`
(не зависит от раскладки). Два способа использования:

- опрос: `input.isDown('moveLeft')`, `input.wasPressed('pause')`;
- событие `input:action` — срабатывает по нажатию и работает, пока цикл на паузе
  (поэтому пауза обрабатывается через него).

`InputManager.setEnabled(enabled)` включает/выключает перехват. `main.js` держит ввод
выключенным везде, кроме вкладки «Игра» с активной сценой `game`; при выключении сбрасываются
зажатые действия и кнопка указателя. Клавиши также игнорируются, если фокус в
`input/textarea/select` или `contenteditable`.

Указатель: `input.pointer` → `{ x, y, down, pressed }` в логических координатах холста
(0..1280, 0..720).

### UI: сайт и игровая сцена

**Сайт.** Вёрстка — `index.html`, стили — `css/main.css`:

- `#site-tabs [role="tab"][data-tab]` + панели `[data-tab-panel]` — вкладки, `TabNavigation`;
- `[data-settings]` — форма настроек, `SettingsPanel`:
  - `[data-setting="sound"]` — чекбокс «Звук в игре» (включён = не muted);
  - `[data-setting="volume"]` — `input[type=range]` 0..100, шлёт `input`;
  - `[data-setting="quality"]` — радиокнопки `high | medium | low`;
  - `[data-setting="reduce-motion"]` — чекбокс «Уменьшить движение»;
  - `[data-action="reset-settings"]` — сброс;
  - `[data-ui="volume-value" | "sound-hint" | "quality-hint" | "save-state"]` — тексты;
- `[data-tab-link="name"]` — переход на вкладку из любого места;
- `[data-toast]` — live-region уведомлений, `Toast` (`show(message)`, автоскрытие через 2.4 с);
- `[data-app-version]` — версия из конфига.

**Игровая сцена** (`#ui-root`):

- `[data-screen="name"]` — экран, управляется `ui.show(name)` / `ui.hide(name)` / `ui.hideAll()`;
- `[data-action="x"]` — любой кликабельный элемент; клик уходит в шину как `ui:action`;
- `[data-ui="key"]` — текст, обновляется через `ui.setText(key, value)`.

### Настройки

`SettingsManager` (`src/core/SettingsManager.js`) — сервис без привязки к DOM:

- Читает `audio:muted`, `audio:volume` (через `AudioManager`), `graphics:quality` и
  `motion:reduce` из `Storage` при старте. Некорректные значения заменяются defaults из
  `CONFIG.settings`.
- `snapshot()` → `{ audio: { muted, volume }, graphics: { quality, maxPixelRatio, pixelRatio,
  bufferWidth, bufferHeight }, motion: { reduce } }`.
- `setMuted(bool)`, `setVolume(0..1)` (с `clamp`), `setQuality('high'|'medium'|'low')`,
  `setReduceMotion(bool)` — применяют значение, записывают в `Storage` и испускают
  `settings:changed`.
- `reset()` — возвращает значения из `CONFIG.settings`, удаляет все ключи настроек из `Storage`
  и испускает `settings:changed` с `key: 'reset'`.
- Качество графики: `Renderer.setMaxPixelRatio()` пересчитывает буфер canvas
  (`round(width × min(devicePixelRatio, maxPixelRatio))`), не меняя логическое разрешение
  1280×720 и масштаб контекста. `high` → 2, `medium` → 1.5, `low` → 1.
- Уменьшение движения: `SettingsPanel` выставляет `document.documentElement.dataset.reduceMotion`
  (`"true"` / `"false"`); CSS-правила `html[data-reduce-motion="true"]` отключают анимации,
  переходы, падающий снег и демо-точки. Системный `prefers-reduced-motion: reduce` действует
  аналогично независимо от настройки.

`SettingsPanel` (`src/ui/SettingsPanel.js`) не хранит состояние сам: по событию
`settings:changed` он перерисовывает контролы из `snapshot()`, обновляет подсказки и статус
«Сохранено» (через 2 с возвращается к «Изменения сохраняются автоматически»), а по сбросу
показывает Toast «Настройки сброшены». При выключенном звуке ползунок громкости заблокирован;
громкость `0` допустима и не подменяется значением по умолчанию (это исправлено в
`AudioManager`).

Чтобы добавить настройку: расширьте `CONFIG.settings`, добавьте ключ в `SETTINGS_KEYS`,
метод и применение в `SettingsManager`, разметку с `data-setting` в `index.html` и обработку
в `SettingsPanel` + описание в `snapshot()`.

### Состояние и сохранения

- `GameState` — данные текущей игровой сессии в памяти (счёт, статус), создаётся в
  `GameScene.enter()`.
- `Storage` — долгоживущие данные в `localStorage` с префиксом `algogol:`
  (`Storage.get/set/remove`, JSON, безопасные ошибки). Ключи настроек:
  `audio:muted`, `audio:volume`, `graphics:quality`, `motion:reduce` (полные имена —
  `algogol:audio:muted` и т. д.). Токен API хранится как `auth-token`.

### Ресурсы, шрифты и звук

- Манифест ресурсов — `src/game/assets.js` (`images`, `audio`, `json`). `BootScene` вызывает
  `assets.loadAll(ASSETS, onProgress)` и обновляет прогресс на экране загрузки. Доступ:
  `assets.getImage('player')`, `assets.getJson('levels')`; звук: `audio.play('click')`
  (ключ из манифеста). Сейчас манифест пуст, звуковых файлов нет.
- Шрифт Nunito подключён локально в `css/main.css` через `@font-face` из
  `assets/fonts/nunito-cyrillic.woff2` и `nunito-latin.woff2` (диапазоны `unicode-range`),
  поэтому сайт не делает внешних запросов. Лицензия — `assets/fonts/OFL.txt`.
- Дизайн-токены (палитра, радиусы, тени, шрифты) — CSS-переменные в `:root` в `css/main.css`.

### Интеграция с бэкендом

Бэкенд появится позже. Точка входа для него — `src/api/ApiClient.js`, база URL —
`<meta name="algogol-api" content="/api">` в `index.html` (или `CONFIG.api.baseUrl`).

- `HttpClient` умеет: JSON туда/обратно, `FormData`, query-параметры, таймаут
  (`AbortController`), заголовок `Authorization: Bearer <token>`, единый `ApiError`
  (`message`, `status`, `data`, `cause`).
- `ApiClient` хранит токен в `Storage` (ключ `auth-token`) и содержит методы-заглушки:
  `login`, `register`, `fetchMe`, `logout`, `fetchProfile`, `updateProfile`,
  `fetchLeaderboard`, `createMatch`, `fetchMatch`, `submitMatchResult`, `ping`.
- Когда появится контракт API: привести пути/тела к контракту, добавить/убрать методы,
  вызывать их из сцен. Сцены не должны использовать `fetch` напрямую.
- `config.api.baseUrl = '/api'` рассчитан на прокси/тот же домен; для отдельного
  домена укажите полный URL в `meta` или в `CONFIG`.

Пример вызова из сцены:

```js
try {
  const { token } = await this.game.api.login({ email, password });
  this.game.api.setToken(token);
  const profile = await this.game.api.fetchMe();
} catch (error) {
  if (error instanceof ApiError && error.status === 401) {
    // показать понятное сообщение пользователю
  }
}
```

### Отладка

В консоли браузера доступны:

- `window.__algogol` — экземпляр `Game`: `__algogol.scenes.currentName`,
  `__algogol.settings.snapshot()`, `__algogol.bus`, `__algogol.api`, `__algogol.loop` и т. д.;
- `window.__algogolSite` — `{ tabs, settings, toast }`: `tabs.select('game')`,
  `tabs.current`, `tabs.names`, `settings.dispose()`.

## Соглашения

- Только ES-модули, `const`/`let`, приватные поля `#`; отступ 2 пробела, `;` в конце инструкций,
  переводы строк LF (`.editorconfig`).
- Имена файлов: классы — `PascalCase.js`, остальное — `camelCase.js`.
- `core` не импортирует `game`; `game` не импортирует `ui`/`api` напрямую (только через
  `this.game.ui` / `this.game.api`). `core/Game.js` — композиционный корень, который подключает
  `UIManager`; другой связи `core` с `ui` нет.
- Тексты интерфейса — на русском; комментарии в коде — на русском.
- Сборщика нет намеренно. Если позже понадобится (TypeScript, минификация, тесты) —
  можно добавить Vite: текущая структура модулей совместима без переписывания.

## Локальный запуск

ES-модули не работают с `file://`, нужен любой статический сервер из корня проекта:

```powershell
# Windows, без Python и Node
powershell -ExecutionPolicy Bypass -File scripts\serve.ps1

# или
python -m http.server 8000
npx serve .
```

Открыть <http://localhost:8000>.

## Что дальше

- [x] Дизайн-система из Figma: палитра, Nunito, компоненты, адаптивность, reduced motion.
- [x] Вкладки сайта и доступная навигация; «Настройки» реализованы и сохраняются.
- [x] Заглушка игрового окна на вкладке «Игра»; движок и песочница скрыты.
- [x] Вкладки «Знакомство» и «Кодеры»: контент команд из `E:\arhiv2011` и `E:\zpbr`.
- [ ] Фото команды для карточек «Кодеры» (`assets/images/team/photo1..12.jpg`).
- [ ] Бэкенд: реализовать контракт в `ApiClient` и подключить `#game-stage` на вкладке «Игра».
- [ ] Геймплей: заменить `GameScene` и сущности-заглушки, добавить `src/game/systems/`.
- [ ] Мобильное управление: экранный джойстик/свайпы → новые действия в `KEY_BINDINGS`/`InputManager`.
- [ ] Звук и музыка: файлы в `assets/audio/`, манифест, `audio.play(...)`.
- [ ] GitHub Pages: Settings → Pages → Deploy from a branch → `main` / `/ (root)`.
