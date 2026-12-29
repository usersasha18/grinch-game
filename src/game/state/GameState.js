import { EVENTS } from '../../core/events.js';

/**
 * Состояние текущей игровой сессии (только в памяти, живёт до выхода из сцены).
 * Долгоживущие данные — настройки, токен, рекорды — хранятся в Storage.
 *
 * Любое изменение состояния сообщает о себе событием шины, чтобы UI
 * обновлялся сам, без ручной синхронизации из каждого места.
 */
export class GameState {
  /** @param {import('../../core/EventBus.js').EventBus} bus */
  constructor(bus) {
    this.bus = bus;
    this.score = 0;
    this.status = 'idle'; // idle | playing | finished
  }

  /** Сбросить состояние для новой сессии. */
  reset() {
    this.score = 0;
    this.status = 'playing';
    this.bus.emit(EVENTS.GAME_STATE_RESET);
  }

  /** Начислить очки. */
  addScore(points) {
    if (!Number.isFinite(points) || points === 0) return;
    this.score += points;
    this.bus.emit(EVENTS.GAME_SCORE_CHANGED, { score: this.score });
  }

  /** Завершить игровую сессию. */
  finish() {
    this.status = 'finished';
  }

  /** Снимок состояния (например, для отправки результата на бэкенд). */
  snapshot() {
    return { score: this.score, status: this.status };
  }
}
