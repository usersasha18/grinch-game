/**
 * Конфигурация игры и раскладка управления.
 * Значения можно переопределить при создании Game (см. src/main.js).
 */
export const CONFIG = Object.freeze({
  game: Object.freeze({
    title: 'Algogol',
    version: '0.1.0',
  }),

  /** Логическое разрешение холста. CSS вписывает его в экран с сохранением 16:9. */
  viewport: Object.freeze({
    width: 1280,
    height: 720,
    background: '#0d1428',
    maxPixelRatio: 2,
  }),

  /** Игровой цикл: фиксированный шаг логики и предел «догоняемого» времени. */
  loop: Object.freeze({
    fixedStep: 1 / 60,
    maxFrameTime: 0.25,
  }),

  /** Префикс ключей в localStorage. */
  storagePrefix: 'algogol',

  /**
   * Будущий бэкенд. baseUrl по умолчанию читается из
   * <meta name="algogol-api" content="/api"> в index.html (см. src/main.js).
   */
  api: Object.freeze({
    baseUrl: '/api',
    timeoutMs: 10000,
  }),
});

/**
 * Действия → физические клавиши (event.code, не зависят от раскладки).
 * Действие можно использовать в input.isDown('moveLeft'), input.wasPressed(...)
 * и в событиях input:action.
 */
export const KEY_BINDINGS = Object.freeze({
  moveUp: ['KeyW', 'ArrowUp'],
  moveDown: ['KeyS', 'ArrowDown'],
  moveLeft: ['KeyA', 'ArrowLeft'],
  moveRight: ['KeyD', 'ArrowRight'],
  pause: ['Escape', 'KeyP'],
  confirm: ['Enter', 'Space'],
});
