/**
 * Короткое всплывающее уведомление внизу экрана.
 * Элемент — [data-toast] с role="status" и aria-live="polite" в index.html.
 */
export class Toast {
  #hideTimer = 0;
  #removeTimer = 0;

  /**
   * @param {HTMLElement|null} element
   * @param {{ duration?: number }} [options]
   */
  constructor(element, { duration = 2400 } = {}) {
    this.element = element;
    this.duration = duration;
  }

  /** Показать сообщение. Повторный вызов перезапускает таймер и анимацию. */
  show(message) {
    if (!this.element) return;

    window.clearTimeout(this.#hideTimer);
    window.clearTimeout(this.#removeTimer);

    // Перезапуск CSS-анимации появления
    this.element.hidden = false;
    this.element.classList.remove('toast--visible');
    void this.element.offsetWidth;

    // Текст меняем уже в видимой live-region, чтобы озвучился скринридером
    this.element.textContent = message;
    this.element.classList.add('toast--visible');

    this.#hideTimer = window.setTimeout(() => this.hide(), this.duration);
  }

  /** Скрыть сообщение (с короткой задержкой на анимацию). */
  hide() {
    if (!this.element) return;
    window.clearTimeout(this.#hideTimer);
    this.element.classList.remove('toast--visible');
    this.#removeTimer = window.setTimeout(() => {
      if (!this.element.classList.contains('toast--visible')) {
        this.element.hidden = true;
      }
    }, 200);
  }
}
