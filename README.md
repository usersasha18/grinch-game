# Algogol

Каркас клиентской части веб-игры: **чистые HTML, CSS, ES-модули и Canvas 2D**, без сборщика
и зависимостей. Сейчас здесь архитектура и запускаемая заглушка-песочница; дизайн,
реальный геймплей и бэкенд подключаются позже.

## Быстрый старт

ES-модули требуют HTTP-сервера (с `file://` не работают). Из корня проекта:

```powershell
# Windows, без Python и Node — встроенный PowerShell
powershell -ExecutionPolicy Bypass -File scripts\serve.ps1

# или любой другой статический сервер
python -m http.server 8000
npx serve .
```

Открыть <http://localhost:8000>.

Управление в заглушке: **WASD / стрелки** — движение, **Esc / P** — пауза.

## Что внутри

- **`src/core/`** — движок: игровой цикл с фиксированным шагом, сцены и их менеджер,
  Canvas-рендерер (DPR/resize), ввод (клавиатура по действиям + указатель), загрузчик
  ресурсов, звук, `localStorage`, шина событий.
- **`src/game/`** — всё игровое: сцены (`boot`, `menu`, `game`), состояние сессии,
  сущности-заглушки, манифест ресурсов.
- **`src/ui/UIManager.js`** — DOM-экраны и HUD поверх canvas (`data-screen`,
  `data-action`, `data-ui`).
- **`src/api/`** — изолированный слой для будущего бэкенда: `HttpClient` (fetch, JSON,
  таймаут, токен, `ApiError`) и `ApiClient` с методами-заглушками.
- **`index.html` + `css/main.css`** — временная разметка/оформление экранов.
- **`docs/ARCHITECTURE.md`** — подробное описание слоёв, событий, сценариев расширения
  и интеграции с бэкендом. **Начните с него.**

## Структура

```
├── index.html              # canvas + DOM-экраны (loading, menu, hud, pause)
├── css/main.css            # временные стили каркаса (CSS-переменные)
├── assets/                 # favicon, images/, audio/, data/
├── src/
│   ├── main.js             # bootstrap: конфиг → Game → сцены → start()
│   ├── config/gameConfig.js
│   ├── core/               # Game, GameLoop, Scene, SceneManager, Renderer,
│   │                       # InputManager, AssetLoader, AudioManager, Storage,
│   │                       # EventBus, events
│   ├── game/               # scenes/, state/, entities/, assets.js
│   ├── ui/UIManager.js
│   ├── api/                # HttpClient, ApiClient
│   └── utils/math.js
├── docs/ARCHITECTURE.md
├── scripts/serve.ps1       # локальный статический сервер (PowerShell)
├── .editorconfig
├── .gitignore
└── .nojekyll
```

## Статус

- [x] Каркас движка и сцен, ввод, звук, загрузка ресурсов, UI-менеджер
- [x] Слой API-клиента под будущий бэкенд
- [x] Заглушка геймплея (движение + сбор целей + счёт + пауза/меню)
- [ ] Дизайн
- [ ] Реальный геймплей
- [ ] Бэкенд

## Публикация на GitHub Pages

Settings → Pages → **Deploy from a branch** → ветка `main`, папка `/ (root)`.
Сайт: <https://dexargh.github.io/algogol/>.
