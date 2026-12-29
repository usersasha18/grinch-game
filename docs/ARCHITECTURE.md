# Архитектура Algogol

На этом этапе готов только **клиентский каркас** веб-игры: движок, сцены, DOM-интерфейс
и изолированный слой для будущего API. Геймплей, дизайн и бэкенд подключаются позже
без перестройки основы.

Стек: чистые **ES-модули + Canvas 2D + DOM**, без сборщика и зависимостей.
Запускается в любом современном браузере и на GitHub Pages.

## Принципы

1. **Слои смотрят «внутрь»**. `core` ничего не знает об игре и UI; `game` использует `core`;
   `ui` и `api` — самостоятельные адаптеры. Направление зависимостей:
   `game → core`, `ui → core`, `api → core`, `main → все`.
2. **`core` не зависит от конкретной игры**. Движок (цикл, рендер, ввод, сцены, ресурсы)
   можно переиспользовать. Всё игровое — в `src/game` и `src/config`.
3. **Дизайн отделён от логики**. Интерфейс — это DOM-экраны в `index.html` со стилями
   в `css/main.css`. Логика общается с ними только через `UIManager`
   (`data-screen`, `data-action`, `data-ui`). Переверстать экраны можно, не трогая JS.
4. **Бэкенд изолирован в `src/api`**. Сцены и UI не вызывают `fetch` напрямую —
   только методы `ApiClient`. Появится реальное API — правится один слой.
5. **Связь модулей — через события** (`EventBus`) и явные сервисы в `game`.
   Никаких глобальных переменных (кроме `window.__algogol` для отладки).
6. **Фиксированный шаг логики** (`1/60` с) и переменный рендер — предсказуемая
   физика/движение при любой частоте монитора.

## Структура проекта

```
algogol/
├── index.html                  # Точка входа: canvas, DOM-экраны (loading/menu/hud/pause), <meta algogol-api>
├── css/
│   └── main.css                # Временные стили каркаса; все значения — в CSS-переменных
├── assets/
│   ├── favicon.svg
│   ├── images/                 # Графика (пока пусто)
│   ├── audio/                  # Звуки и музыка (пока пусто)
│   └── data/                   # JSON-данные: уровни, баланс и т. п. (пока пусто)
├── src/
│   ├── main.js                 # Bootstrap: конфиг → Game → регистрация сцен → start()
│   ├── config/
│   │   └── gameConfig.js       # CONFIG (разрешение, цикл, API) и KEY_BINDINGS (управление)
│   ├── core/                   # Движок, не знает о конкретной игре
│   │   ├── Game.js             # Сборка сервисов, связка цикла и сцен
│   │   ├── GameLoop.js         # requestAnimationFrame + фиксированный шаг + пауза
│   │   ├── Scene.js            # Базовый класс сцены (enter/update/render/exit)
│   │   ├── SceneManager.js     # Регистрация и переключение сцен
│   │   ├── Renderer.js         # Canvas 2D: DPR, resize, clear
│   │   ├── InputManager.js     # Клавиатура (действия) и указатель
│   │   ├── AssetLoader.js      # Загрузка изображений/аудио/JSON по манифесту
│   │   ├── AudioManager.js     # Звуковые эффекты, mute/volume (хранятся в Storage)
│   │   ├── Storage.js          # localStorage с префиксом и JSON
│   │   ├── EventBus.js         # Подписки/события
│   │   └── events.js           # Имена событий (EVENTS)
│   ├── game/                   # Всё, что специфично для Algogol
│   │   ├── assets.js           # Манифест ресурсов для AssetLoader
│   │   ├── scenes/
│   │   │   ├── BootScene.js    # Загрузка ресурсов → меню
│   │   │   ├── MenuScene.js    # Главное меню
│   │   │   └── GameScene.js    # Игровая сцена (сейчас — песочница-заглушка)
│   │   ├── state/
│   │   │   └── GameState.js    # Состояние сессии (счёт, статус), события изменений
│   │   ├── entities/
│   │   │   ├── Entity.js       # Базовая сущность мира
│   │   │   ├── Player.js       # Игрок (заглушка)
│   │   │   └── Target.js       # Цель (заглушка)
│   │   └── systems/            # (создать при необходимости) физика, коллизии, ИИ, правила
│   ├── ui/
│   │   └── UIManager.js        # Показ экранов, setText, делегирование data-action
│   ├── api/
│   │   ├── HttpClient.js       # fetch-обёртка: baseUrl, таймаут, JSON, токен, ApiError
│   │   └── ApiClient.js        # Методы будущего API (auth, профиль, матчи, рейтинг)
│   └── utils/
│       └── math.js             # clamp, lerp, randomRange, randomInt, distance
├── docs/
│   └── ARCHITECTURE.md         # Этот документ
├── .editorconfig
├── .gitignore
├── .nojekyll                   # Для GitHub Pages
└── README.md
```

## Как это работает

### Запуск

`src/main.js` читает конфиг (в т. ч. `<meta name="algogol-api">`), создаёт `Game`
и регистрирует сцены `boot`, `menu`, `game`. Затем `game.start()` запускает цикл
и переводит игру в `boot`.

### Кадр

```
requestAnimationFrame
  └─ GameLoop:
       update(1/60) × N   →  SceneManager.update → Scene.update
       render(alpha)      →  Renderer.clear() → SceneManager.render → Scene.render
  └─ Game.#update: после шагов вызывается input.endFrame() (сброс wasPressed)
```

`alpha` (0..1) — доля времени до следующего шага логики; нужна для плавной
интерполяции отрисовки, если она понадобится.

### Сцены

Сцена — наследник `Scene` с методами `enter(params)`, `update(dt)`, `render(alpha)`,
`exit()`. Доступ к сервисам — через `this.game` (`renderer`, `input`, `ui`, `bus`,
`scenes`, `api`, `storage`, `assets`, `audio`, `config`, `loop`).

Сцена может сама вызвать `this.game.scenes.goTo('menu')` из `enter()`
(так делает `BootScene` после загрузки ресурсов).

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

2. В `index.html` добавить экран:

   ```html
   <section class="screen" data-screen="results" hidden>
     <h2>Результат: <span data-ui="final-score">0</span></h2>
     <button class="btn btn--primary" data-action="to-menu">В меню</button>
   </section>
   ```

3. В `src/main.js` зарегистрировать: `game.scenes.register('results', new ResultsScene(game))`.
4. Переходить: `this.game.scenes.goTo('results', { score })`.

### События (EventBus)

`game.bus.on(type, handler)` возвращает функцию отписки. Подписки, оформленные
в `enter()`, обязательно снимайте в `exit()`.

| Событие | Когда | Payload |
| --- | --- | --- |
| `ui:action` | Клик по `[data-action]` | `{ action, element }` |
| `input:action` | Нажата клавиша действия (работает и на паузе) | `{ action, code }` |
| `scene:changed` | Сцена стала активной | `{ name, previous }` |
| `game:state-reset` | Сброс состояния сессии | — |
| `game:score-changed` | Изменился счёт | `{ score }` |

Новые имена добавляйте в `src/core/events.js`.

### Ввод

`KEY_BINDINGS` в `src/config/gameConfig.js` сопоставляет действие → массив `event.code`
(не зависит от раскладки). Два способа использования:

- опрос: `input.isDown('moveLeft')`, `input.wasPressed('pause')`;
- событие `input:action` — срабатывает по нажатию и **работает, пока цикл на паузе**
  (поэтому пауза обрабатывается через него).

Указатель: `input.pointer` → `{ x, y, down, pressed }` в логических координатах
холста (0..1280, 0..720). Клавиши игнорируются, если фокус в `input/textarea/select`
или в `contenteditable`.

### UI и дизайн

Вся вёрстка — в `index.html` внутри `#ui-root`, стили — в `css/main.css`.

- `[data-screen="name"]` — экран, управляется `ui.show(name)` / `ui.hide(name)` / `ui.hideAll()`.
- `[data-action="x"]` — любой кликабельный элемент; клик уходит в шину как `ui:action`.
- `[data-ui="key"]` — текст, обновляется через `ui.setText(key, value)`.

Чтобы подключить новый дизайн, достаточно переписать разметку экранов (сохранив
атрибуты) и `css/main.css`. Игровая графика рисуется в canvas (`Renderer`,
`entities`, `Scene.render`), её палитра — в `CONFIG.viewport.background` и сущностях.

### Состояние и сохранения

- `GameState` — данные текущей сессии в памяти (счёт, статус), создаётся в `GameScene.enter()`.
- `Storage` — долгоживущие данные в `localStorage` с префиксом `algogol:`
  (настройки звука, токен, будущие рекорды). Пример: `storage.get('audio:muted', false)`.

### Ресурсы и звук

Манифест — `src/game/assets.js` (`images`, `audio`, `json`). `BootScene` вызывает
`assets.loadAll(ASSETS, onProgress)` и обновляет прогресс на экране загрузки.
Доступ: `assets.getImage('player')`, `assets.getJson('levels')`; звук:
`audio.play('click')` (ключ из манифеста). Если файл не загрузился, загрузка
прерывается с понятной ошибкой в консоли.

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

В консоли браузера доступен `window.__algogol` — экземпляр `Game`:
`__algogol.scenes.currentName`, `__algogol.bus`, `__algogol.api`, `__algogol.loop` и т. д.

## Соглашения

- Только ES-модули, `const`/`let`, приватные поля `#`; отступ 2 пробела, `;` в конце инструкций.
- Имена файлов: классы — `PascalCase.js`, остальное — `camelCase.js`.
- `core` не импортирует `game`, `ui`, `api`; `game` не импортирует `ui`/`api` напрямую
  (только через `this.game.ui` / `this.game.api`).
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

- [ ] Дизайн: макеты → вёрстка экранов + `css/main.css` (атрибуты `data-*` сохранить).
- [ ] Геймплей: заменить `GameScene` и сущности-заглушки, добавить `src/game/systems/`.
- [ ] Мобильное управление: экранный джойстик/свайпы → новые действия в `KEY_BINDINGS`/`InputManager`.
- [ ] Звук и музыка: файлы в `assets/audio/`, манифест, `audio.play(...)`.
- [ ] Бэкенд: реализовать контракт в `ApiClient`, экраны входа/рейтинга, синхронизация результата.
- [ ] GitHub Pages: Settings → Pages → Deploy from a branch → `main` / `/ (root)`.
