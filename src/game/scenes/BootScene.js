import { Scene } from '../../core/Scene.js';
import { ASSETS } from '../assets.js';

/**
 * Стартовая сцена: показывает экран загрузки, грузит ресурсы из манифеста
 * и переходит в главное меню.
 */
export class BootScene extends Scene {
  async enter() {
    const { assets, ui, scenes } = this.game;

    ui.show('loading');
    ui.setText('loading-progress', '0%');

    try {
      await assets.loadAll(ASSETS, (progress) => {
        ui.setText('loading-progress', `${Math.round(progress * 100)}%`);
      });
    } catch (error) {
      ui.setText('loading-progress', 'ошибка загрузки');
      throw error;
    }

    await scenes.goTo('menu');
  }
}
