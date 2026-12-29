/**
 * Имена событий шины (EventBus).
 * Формат: "<область>:<событие>". Держим их в одном месте, чтобы не ошибиться в строках.
 */
export const EVENTS = Object.freeze({
  /** Клик по элементу с data-action. Payload: { action, element } */
  UI_ACTION: 'ui:action',

  /** Нажатие клавиши, привязанной к действию. Payload: { action, code } */
  INPUT_ACTION: 'input:action',

  /** Смена активной сцены. Payload: { name, previous } */
  SCENE_CHANGED: 'scene:changed',

  /** Переключена вкладка сайта («знакомство», «кодеры», «игра», «настройки»). Payload: { tab, previous } */
  TAB_CHANGED: 'tab:changed',

  /** Изменилась настройка (звук, графика, движение). Payload: { key, value, settings } */
  SETTINGS_CHANGED: 'settings:changed',

  /** Изменился счёт. Payload: { score } */
  GAME_SCORE_CHANGED: 'game:score-changed',

  /** Состояние игры сброшено (старт новой сессии). Payload: нет */
  GAME_STATE_RESET: 'game:state-reset',
});
