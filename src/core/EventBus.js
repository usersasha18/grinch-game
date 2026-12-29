/**
 * Простая шина событий для связи модулей без прямых зависимостей.
 *
 * Пример:
 *   const off = bus.on('game:score-changed', ({ score }) => console.log(score));
 *   bus.emit('game:score-changed', { score: 10 });
 *   off(); // отписка
 */
export class EventBus {
  #listeners = new Map();

  /**
   * Подписаться на событие.
   * @returns {() => void} функция отписки
   */
  on(type, handler) {
    if (typeof handler !== 'function') {
      throw new TypeError('EventBus.on: handler должен быть функцией');
    }
    if (!this.#listeners.has(type)) {
      this.#listeners.set(type, new Set());
    }
    this.#listeners.get(type).add(handler);
    return () => this.off(type, handler);
  }

  /** Подписаться на событие один раз. */
  once(type, handler) {
    const off = this.on(type, (payload) => {
      off();
      handler(payload);
    });
    return off;
  }

  /** Отписаться от события. */
  off(type, handler) {
    this.#listeners.get(type)?.delete(handler);
  }

  /**
   * Отправить событие. Ошибка в одном обработчике не мешает остальным.
   */
  emit(type, payload) {
    const handlers = this.#listeners.get(type);
    if (!handlers) return;

    // Копия нужна, чтобы подписка/отписка во время обработки не ломала перебор
    for (const handler of [...handlers]) {
      try {
        handler(payload);
      } catch (error) {
        console.error(`[EventBus] Ошибка в обработчике "${type}":`, error);
      }
    }
  }

  /** Удалить обработчики одного события или всех сразу. */
  clear(type) {
    if (type === undefined) {
      this.#listeners.clear();
    } else {
      this.#listeners.delete(type);
    }
  }
}
