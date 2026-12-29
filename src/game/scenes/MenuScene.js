import { Scene } from '../../core/Scene.js';
import { EVENTS } from '../../core/events.js';

/**
 * Главное меню. Показывает экран "menu" и запускает игру по кнопке
 * с data-action="start-game".
 */
export class MenuScene extends Scene {
  #unsubscribe = null;

  enter() {
    const { ui, bus, config } = this.game;

    ui.show('menu');
    ui.setText('version', config.game.version);

    this.#unsubscribe = bus.on(EVENTS.UI_ACTION, ({ action }) => {
      if (action === 'start-game') {
        this.game.scenes.goTo('game');
      }
    });
  }

  exit() {
    this.#unsubscribe?.();
    this.#unsubscribe = null;
  }
}
