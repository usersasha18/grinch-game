/**
 * Ошибка запроса к API. Единый тип для всех сетевых сбоев:
 *   status — HTTP-код (0, если ответа не было: сеть, таймаут, отмена);
 *   data   — тело ответа сервера, если оно было;
 *   cause  — исходная ошибка (для отладки).
 */
export class ApiError extends Error {
  constructor(message, { status = 0, data = null, cause = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
    this.cause = cause;
  }
}

/**
 * Тонкая обёртка над fetch для будущего бэкенда:
 *   - базовый URL и таймаут;
 *   - JSON туда/обратно (FormData отправляется как есть);
 *   - заголовок Authorization: Bearer <token> через getToken();
 *   - query-параметры;
 *   - единый ApiError вместо разнобоя исключений.
 *
 * Пример:
 *   const http = new HttpClient({ baseUrl: '/api', getToken: () => token });
 *   const data = await http.post('/auth/login', { email, password });
 */
export class HttpClient {
  /**
   * @param {object} [options]
   * @param {string} [options.baseUrl] префикс всех путей, например '/api'
   * @param {number} [options.timeoutMs] таймаут запроса в миллисекундах
   * @param {() => string|null} [options.getToken] возвращает токен или null
   */
  constructor({ baseUrl = '/api', timeoutMs = 10000, getToken = () => null } = {}) {
    this.baseUrl = String(baseUrl).replace(/\/+$/, '');
    this.timeoutMs = timeoutMs;
    this.getToken = getToken;
  }

  get(path, options = {}) {
    return this.request(path, { ...options, method: 'GET' });
  }

  post(path, body, options = {}) {
    return this.request(path, { ...options, method: 'POST', body });
  }

  put(path, body, options = {}) {
    return this.request(path, { ...options, method: 'PUT', body });
  }

  patch(path, body, options = {}) {
    return this.request(path, { ...options, method: 'PATCH', body });
  }

  delete(path, options = {}) {
    return this.request(path, { ...options, method: 'DELETE' });
  }

  /**
   * Выполнить запрос.
   * @param {string} path путь относительно baseUrl (например, '/matches/42')
   * @param {object} [options]
   * @param {string} [options.method]
   * @param {any} [options.body] объект (уйдёт как JSON) или FormData
   * @param {Record<string,string>} [options.headers]
   * @param {Record<string, string|number|boolean|undefined|null>} [options.query]
   * @param {AbortSignal} [options.signal]
   * @returns {Promise<any>} разобранное тело ответа (JSON, текст или null)
   */
  async request(path, { method = 'GET', body, headers = {}, query, signal } = {}) {
    const url = this.#buildUrl(path, query);
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

    const finalHeaders = { Accept: 'application/json', ...headers };
    if (body !== undefined && body !== null && !isFormData) {
      finalHeaders['Content-Type'] = 'application/json';
    }

    const token = this.getToken();
    if (token) {
      finalHeaders.Authorization = `Bearer ${token}`;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), this.timeoutMs);
    if (signal) {
      if (signal.aborted) {
        controller.abort();
      } else {
        signal.addEventListener('abort', () => controller.abort(), { once: true });
      }
    }

    let response;
    try {
      response = await fetch(url, {
        method,
        headers: finalHeaders,
        body: body === undefined || body === null ? undefined : isFormData ? body : JSON.stringify(body),
        signal: controller.signal,
      });
    } catch (cause) {
      const aborted = cause?.name === 'AbortError';
      throw new ApiError(
        aborted ? 'Превышено время ожидания ответа сервера' : 'Не удалось связаться с сервером',
        { status: 0, cause }
      );
    } finally {
      window.clearTimeout(timer);
    }

    const data = await this.#parseBody(response);

    if (!response.ok) {
      const message =
        (data && typeof data === 'object' && (data.message || data.error)) ||
        `Ошибка запроса (${response.status})`;
      throw new ApiError(String(message), { status: response.status, data });
    }

    return data;
  }

  #buildUrl(path, query) {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    let url = `${this.baseUrl}${normalizedPath}`;

    if (query) {
      const params = new URLSearchParams();
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== null) {
          params.set(key, String(value));
        }
      }
      const queryString = params.toString();
      if (queryString) {
        url += `?${queryString}`;
      }
    }

    return url;
  }

  async #parseBody(response) {
    if (response.status === 204) return null;

    const text = await response.text();
    if (!text) return null;

    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      try {
        return JSON.parse(text);
      } catch {
        return text;
      }
    }
    return text;
  }
}
