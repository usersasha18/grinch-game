/**
 * Базовый класс сцены. Сцена — это самостоятельный экран/режим игры
 * (загрузка, меню, матч, пауза, результаты...).
 *
 * Жизненный цикл:
 *   enter(params) — сцена стала активной (здесь подписки, показ UI, старт данных)
 *   update(dt)    — логика, вызывается фиксированными шагами (dt в секундах)
 *   render(alpha) — отрисовка, вызывается каждый кадр
 *   exit()        — сцена закрывается (отписки, скрытие UI)
 *
 * У сцены есть ссылка на игру (this.game) — через неё доступны все сервисы:
 *   this.game.renderer, this.game.input, this.game.ui, this.game.bus,
 *   this.game.scenes, this.game.api, this.game.storage, this.game.assets, this.game.config.
 */
export class Scene {
  /** @param {import('./Game.js').Game} game */
  constructor(game) {
    this.game = game;
  }

  /** Имя сцены по умолчанию — имя класса. */
  get name() {
    return this.constructor.name;
  }

  /**
   * Вызывается при входе в сцену. Может быть async.
   * @param {object} [_params] произвольные данные от SceneManager.goTo(name, params)
   */
  enter(_params = {}) {}

  /** Логика кадра. @param {number} _dt фиксированный шаг в секундах */
  update(_dt) {}

  /**
   * Отрисовка кадра.
   * @param {number} _alpha доля времени до следующего шага логики (0..1)
   */
  render(_alpha) {}

  /** Вызывается при выходе из сцены. Здесь снимаем подписки и чистим за собой. */
  exit() {}
}
