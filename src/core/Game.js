import { CONFIG, KEY_BINDINGS } from '../config/gameConfig.js';
import { ApiClient } from '../api/ApiClient.js';
import { UIManager } from '../ui/UIManager.js';
import { AssetLoader } from './AssetLoader.js';
import { AudioManager } from './AudioManager.js';
import { EventBus } from './EventBus.js';
import { GameLoop } from './GameLoop.js';
import { InputManager } from './InputManager.js';
import { Renderer } from './Renderer.js';
import { SceneManager } from './SceneManager.js';
import { SettingsManager } from './SettingsManager.js';
import { Storage } from './Storage.js';

/**
 * Ядро приложения: собирает сервисы вместе и связывает игровой цикл
 * со сценами. Экземпляр Game передаётся во все сцены (scene.game).
 *
 * Сервисы доступны как свойства:
 *   game.config, game.bus, game.storage, game.renderer, game.input,
 *   game.assets, game.audio, game.settings, game.ui, game.api,
 *   game.scenes, game.loop
 */
export class Game {
  /**
   * @param {object} options
   * @param {HTMLCanvasElement} options.canvas игровой холст
   * @param {HTMLElement} options.uiRoot контейнер DOM-экранов и HUD
   * @param {typeof CONFIG} [options.config]
   * @param {Record<string, string[]>} [options.bindings]
   */
  constructor({ canvas, uiRoot, config = CONFIG, bindings = KEY_BINDINGS }) {
    this.config = config;

    this.bus = new EventBus();
    this.storage = new Storage(config.storagePrefix);
    this.renderer = new Renderer(canvas, config.viewport);
    this.input = new InputManager({
      element: canvas,
      bindings,
      width: config.viewport.width,
      height: config.viewport.height,
      bus: this.bus,
    });
    this.assets = new AssetLoader();
    this.audio = new AudioManager({
      assets: this.assets,
      storage: this.storage,
      defaults: config.settings.audio,
    });
    this.settings = new SettingsManager({
      storage: this.storage,
      audio: this.audio,
      renderer: this.renderer,
      config: config.settings,
      bus: this.bus,
    });
    this.ui = new UIManager(uiRoot, this.bus);
    this.api = new ApiClient({
      baseUrl: config.api.baseUrl,
      timeoutMs: config.api.timeoutMs,
      storage: this.storage,
      bus: this.bus,
    });
    this.scenes = new SceneManager(this, this.bus);

    this.loop = new GameLoop({
      update: (dt) => this.#update(dt),
      render: (alpha, frameTime) => this.#render(alpha, frameTime),
      fixedStep: config.loop.fixedStep,
      maxFrameTime: config.loop.maxFrameTime,
    });
  }

  /**
   * Запустить игровой цикл и стартовую сцену.
   * Сцены должны быть зарегистрированы заранее (см. src/main.js).
   * @param {string} [startScene]
   */
  async start(startScene = 'boot') {
    this.loop.start();
    await this.scenes.goTo(startScene);
  }

  /** Остановить игру (например, при выгрузке/в тестах). */
  stop() {
    this.loop.stop();
  }

  #update(dt) {
    this.scenes.update(dt);
    this.input.endFrame();
  }

  #render(alpha, frameTime) {
    this.renderer.clear();
    this.scenes.render(alpha, frameTime);
  }
}
