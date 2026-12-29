import { EVENTS } from '../core/events.js';

/**
 * Управляет DOM-экранами и HUD поверх canvas.
 *
 * Соглашения в разметке (index.html):
 *   [data-screen="name"] — экран/слой, которым управляет UIManager (show/hide);
 *   [data-action="x"]    — кликабельный элемент; по клику шина получает
 *                          событие ui:action с { action: 'x', element };
 *   [data-ui="key"]      — текстовый элемент для ui.setText('key', value).
 *
 * Сцены показывают нужный экран через ui.show('menu' | 'hud' | 'pause' | ...),
 * а на действия реагируют подпиской на EVENTS.UI_ACTION.
 * Вёрстку и оформление экранов можно полностью менять — код от этого не зависит.
 */
export class UIManager {
  #screens = new Map();

  /**
   * @param {HTMLElement} root контейнер с экранами (#ui-root)
   * @param {import('../core/EventBus.js').EventBus} bus
   */
  constructor(root, bus) {
    this.root = root;
    this.bus = bus;

    root.querySelectorAll('[data-screen]').forEach((element) => {
      this.#screens.set(element.dataset.screen, element);
    });

    // Делегирование кликов: работает для любых [data-action], в т.ч. добавленных позже
    root.addEventListener('click', (event) => {
      const trigger = event.target.closest?.('[data-action]');
      if (!trigger || !root.contains(trigger) || trigger.disabled) return;
      this.bus.emit(EVENTS.UI_ACTION, {
        action: trigger.dataset.action,
        element: trigger,
      });
    });
  }

  /** Показать только указанный экран (остальные скрыть). */
  show(name) {
    const screen = this.#screens.get(name);
    if (!screen) {
      console.warn(`[UIManager] Экран "${name}" не найден в разметке`);
      return;
    }
    this.hideAll();
    screen.hidden = false;
  }

  /** Скрыть экран по имени. */
  hide(name) {
    const screen = this.#screens.get(name);
    if (screen) {
      screen.hidden = true;
    }
  }

  /** Скрыть все экраны. */
  hideAll() {
    this.#screens.forEach((screen) => {
      screen.hidden = true;
    });
  }

  /**
   * Обновить текст элемента [data-ui="key"] внутри корня.
   * @param {string} key
   * @param {string|number} value
   */
  setText(key, value) {
    const element = this.root.querySelector(`[data-ui="${key}"]`);
    if (element) {
      element.textContent = String(value);
    }
  }

  /** Видим ли экран сейчас. */
  isVisible(name) {
    const screen = this.#screens.get(name);
    return Boolean(screen && !screen.hidden);
  }

  /** DOM-элемент экрана (для точечных доработок, если понадобится). */
  getScreen(name) {
    return this.#screens.get(name) ?? null;
  }

  /** Имена всех экранов (для отладки). */
  get names() {
    return [...this.#screens.keys()];
  }
}
