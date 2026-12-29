import { EVENTS } from './events.js';

const EDITABLE_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

/**
 * Ввод пользователя: клавиатура (по действиям) и указатель (мышь/тач).
 *
 * Два способа использования:
 *   1. Опрос в update(): input.isDown('moveLeft'), input.wasPressed('pause')
 *      wasPressed сбрасывается в конце каждого игрового шага (Game.#update).
 *   2. События шины: EVENTS.INPUT_ACTION при нажатии привязанной клавиши.
 *      Удобно для паузы и других действий, которые должны работать,
 *      даже когда игровой цикл на паузе.
 *
 * Физические клавиши (event.code) не зависят от раскладки.
 */
export class InputManager {
  #down = new Set(); // действия, удерживаемые сейчас
  #pressed = new Set(); // действия, нажатые в этом шаге
  #codeToAction = new Map();
  #pointer = { x: 0, y: 0, down: false, pressed: false };

  /**
   * @param {object} options
   * @param {HTMLElement} options.element элемент, на котором слушаем указатель (canvas)
   * @param {Record<string, string[]>} options.bindings действие → список event.code
   * @param {number} options.width логическая ширина для координат указателя
   * @param {number} options.height логическая высота для координат указателя
   * @param {import('./EventBus.js').EventBus} [options.bus] для событий input:action
   */
  constructor({ element, bindings, width, height, bus = null }) {
    this.element = element;
    this.width = width;
    this.height = height;
    this.bus = bus;
    /**
     * Захват ввода включён только когда идёт игра: настройки, вкладки и
     * остальной сайт не должны терять стрелки/Esc из-за игровых привязок.
     */
    this.enabled = true;

    for (const [action, codes] of Object.entries(bindings)) {
      for (const code of codes) {
        this.#codeToAction.set(code, action);
      }
    }

    window.addEventListener('keydown', this.#onKeyDown);
    window.addEventListener('keyup', this.#onKeyUp);
    window.addEventListener('blur', this.#onWindowBlur);

    if (element) {
      element.addEventListener('pointerdown', this.#onPointerDown);
      element.addEventListener('pointermove', this.#onPointerMove);
      window.addEventListener('pointerup', this.#onPointerUp);
    }
  }

  /**
   * Позиция указателя в логических координатах холста и состояние кнопки.
   * @returns {{x: number, y: number, down: boolean, pressed: boolean}}
   */
  get pointer() {
    return this.#pointer;
  }

  /** Удерживается ли действие прямо сейчас. */
  isDown(action) {
    return this.#down.has(action);
  }

  /** Было ли действие нажато в текущем шаге (сбрасывается в endFrame). */
  wasPressed(action) {
    return this.#pressed.has(action);
  }

  /** Сбросить разовые флаги. Вызывается в конце каждого игрового шага. */
  endFrame() {
    this.#pressed.clear();
    this.#pointer.pressed = false;
  }

  /**
   * Включить/выключить перехват ввода. При выключении сбрасывает
   * зажатые действия, чтобы персонаж не «залипал» при возврате в игру.
   * @param {boolean} enabled
   */
  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (this.enabled) return;

    this.#down.clear();
    this.#pressed.clear();
    this.#pointer.down = false;
    this.#pointer.pressed = false;
  }

  #onKeyDown = (event) => {
    if (!this.enabled || this.#isTyping(event.target)) return;

    const action = this.#codeToAction.get(event.code);
    if (!action) return;

    // Не даём странице скроллиться/выполнять действие браузера по пробелу и стрелкам
    event.preventDefault();

    if (event.repeat) return;

    this.#down.add(action);
    this.#pressed.add(action);
    this.bus?.emit(EVENTS.INPUT_ACTION, { action, code: event.code });
  };

  #onKeyUp = (event) => {
    const action = this.#codeToAction.get(event.code);
    if (action) {
      this.#down.delete(action);
    }
  };

  #onWindowBlur = () => {
    // При потере фокуса окна клавиши «залипают» — сбрасываем
    this.#down.clear();
  };

  #isTyping(target) {
    if (!(target instanceof Element)) return false;
    return target.isContentEditable || EDITABLE_TAGS.has(target.tagName);
  }

  #toLocal(event) {
    const rect = this.element.getBoundingClientRect();
    if (!rect.width || !rect.height) {
      return { x: 0, y: 0 };
    }
    return {
      x: ((event.clientX - rect.left) / rect.width) * this.width,
      y: ((event.clientY - rect.top) / rect.height) * this.height,
    };
  }

  #onPointerMove = (event) => {
    if (!this.enabled) return;
    const point = this.#toLocal(event);
    this.#pointer.x = point.x;
    this.#pointer.y = point.y;
  };

  #onPointerDown = (event) => {
    if (!this.enabled) return;
    const point = this.#toLocal(event);
    this.#pointer.x = point.x;
    this.#pointer.y = point.y;
    this.#pointer.down = true;
    this.#pointer.pressed = true;
  };

  #onPointerUp = () => {
    this.#pointer.down = false;
  };
}
