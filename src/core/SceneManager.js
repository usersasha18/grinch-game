import { EVENTS } from './events.js';

/**
 * Управляет сценами: хранит зарегистрированные, переключает активную,
 * проксирует в неё update/render.
 *
 * Сцена может сама вызвать goTo() из enter() (например, BootScene → menu):
 * событие SCENE_CHANGED отправится только для реально активной сцены.
 */
export class SceneManager {
  #scenes = new Map();
  #current = null;
  #currentName = null;

  /** @param {import('./Game.js').Game} game */
  constructor(game, bus) {
    this.game = game;
    this.bus = bus;
  }

  /**
   * Зарегистрировать сцену под именем.
   * @param {string} name
   * @param {import('./Scene.js').Scene} scene
   */
  register(name, scene) {
    if (this.#scenes.has(name)) {
      throw new Error(`Сцена "${name}" уже зарегистрирована`);
    }
    this.#scenes.set(name, scene);
    return this;
  }

  /**
   * Перейти к сцене. Можно вызывать с await.
   * @param {string} name имя зарегистрированной сцены
   * @param {object} [params] данные для Scene.enter()
   * @returns {Promise<import('./Scene.js').Scene>}
   */
  async goTo(name, params = {}) {
    const next = this.#scenes.get(name);
    if (!next) {
      throw new Error(`Сцена "${name}" не зарегистрирована`);
    }

    const previous = this.#current;
    const previousName = this.#currentName;

    if (previous) {
      previous.exit();
    }

    this.#current = next;
    this.#currentName = name;

    await next.enter(params);

    // Если во время enter() сцена успела переключиться на другую — не шумим событием
    if (this.#current === next) {
      this.bus.emit(EVENTS.SCENE_CHANGED, { name, previous: previousName });
    }

    return next;
  }

  /** @param {number} dt фиксированный шаг в секундах */
  update(dt) {
    this.#current?.update(dt);
  }

  /** @param {number} alpha */
  render(alpha) {
    this.#current?.render(alpha);
  }

  /** Текущая объект сцены или null. */
  get current() {
    return this.#current;
  }

  /** Текущая имя сцены или null. */
  get currentName() {
    return this.#currentName;
  }

  /** Список зарегистрированных имён (для отладки). */
  get names() {
    return [...this.#scenes.keys()];
  }
}
