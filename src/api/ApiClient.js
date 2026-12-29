import { HttpClient } from './HttpClient.js';

/**
 * Точка интеграции с будущим бэкендом.
 *
 * Все запросы к серверу должны идти через этот класс (сцены и UI не вызывают
 * fetch напрямую). Когда появится реальное API, здесь нужно:
 *   1. привести пути и тела запросов к контракту бэкенда;
 *   2. удалить/добавить методы-заглушки;
 *   3. при необходимости складывать ответы в кэш или состояние.
 *
 * Токен авторизации хранится в Storage (ключ "auth-token") и автоматически
 * подставляется в заголовок Authorization: Bearer <token>.
 */
export class ApiClient {
  /**
   * @param {object} options
   * @param {string} options.baseUrl
   * @param {number} options.timeoutMs
   * @param {import('../core/Storage.js').Storage} options.storage
   * @param {import('../core/EventBus.js').EventBus} [options.bus]
   */
  constructor({ baseUrl, timeoutMs, storage, bus = null }) {
    this.storage = storage;
    this.bus = bus;
    this.http = new HttpClient({
      baseUrl,
      timeoutMs,
      getToken: () => this.getToken(),
    });
  }

  /* ----------------------------- Авторизация ----------------------------- */

  /** Текущий токен (или null). */
  getToken() {
    return this.storage.get('auth-token', null);
  }

  /** Сохранить/очистить токен. */
  setToken(token) {
    if (token) {
      this.storage.set('auth-token', token);
    } else {
      this.storage.remove('auth-token');
    }
  }

  // --- Заготовки под будущие эндпоинты. Пути/формат — примерные. ---

  login(credentials) {
    return this.http.post('/auth/login', credentials);
  }

  register(payload) {
    return this.http.post('/auth/register', payload);
  }

  fetchMe() {
    return this.http.get('/auth/me');
  }

  logout() {
    this.setToken(null);
  }

  /* ------------------------------- Игрок -------------------------------- */

  fetchProfile() {
    return this.http.get('/players/me');
  }

  updateProfile(payload) {
    return this.http.patch('/players/me', payload);
  }

  /* --------------------------- Матчи и рейтинг --------------------------- */

  fetchLeaderboard({ limit = 50, offset = 0 } = {}) {
    return this.http.get('/leaderboard', { query: { limit, offset } });
  }

  createMatch(payload = {}) {
    return this.http.post('/matches', payload);
  }

  fetchMatch(matchId) {
    return this.http.get(`/matches/${encodeURIComponent(matchId)}`);
  }

  submitMatchResult(matchId, result) {
    return this.http.post(`/matches/${encodeURIComponent(matchId)}/result`, result);
  }

  /* ----------------------------- Health-check ---------------------------- */

  ping() {
    return this.http.get('/health');
  }
}
