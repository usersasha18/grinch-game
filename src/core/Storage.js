/**
 * Обёртка над localStorage: пространство имён, JSON, безопасные ошибки.
 * Используется для настроек, токена и локальных рекордов — всё, что должно
 * пережить перезагрузку страницы. Данные с сервера сюда не кэшируем.
 *
 * Ключи хранятся как "<prefix>:<key>".
 */
export class Storage {
  constructor(prefix = 'algogol') {
    this.prefix = prefix;
  }

  /** Прочитать значение. Если ключа нет или он повреждён — вернётся fallback. */
  get(key, fallback = null) {
    try {
      const raw = window.localStorage.getItem(this.#key(key));
      return raw === null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  /** Записать значение. Возвращает false, если хранилище недоступно/переполнено. */
  set(key, value) {
    try {
      window.localStorage.setItem(this.#key(key), JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  /** Удалить значение. */
  remove(key) {
    try {
      window.localStorage.removeItem(this.#key(key));
    } catch {
      /* хранилище недоступно — ничего не делаем */
    }
  }

  #key(key) {
    return `${this.prefix}:${key}`;
  }
}
