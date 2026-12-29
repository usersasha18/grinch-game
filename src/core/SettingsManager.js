import { clamp } from '../utils/math.js';
import { EVENTS } from './events.js';

/** Ключи настроек в Storage (без префикса хранилища). */
export const SETTINGS_KEYS = Object.freeze({
  audioMuted: 'audio:muted',
  audioVolume: 'audio:volume',
  graphicsQuality: 'graphics:quality',
  motionReduce: 'motion:reduce',
});

/**
 * Пользовательские настройки приложения: звук, качество графики и движение.
 *
 * Сервис — единая точка правды: применяет значения к AudioManager/Renderer,
 * сохраняет их в Storage и сообщает об изменениях событием SETTINGS_CHANGED.
 * Интерфейс (src/ui/SettingsPanel.js) только отображает состояние и вызывает
 * методы этого класса.
 */
export class SettingsManager {
  /**
   * @param {object} options
   * @param {import('./Storage.js').Storage} options.storage
   * @param {import('./AudioManager.js').AudioManager} options.audio
   * @param {import('./Renderer.js').Renderer} options.renderer
   * @param {typeof import('../config/gameConfig.js').CONFIG.settings} options.config
   * @param {import('./EventBus.js').EventBus} [options.bus]
   */
  constructor({ storage, audio, renderer, config, bus = null }) {
    this.storage = storage;
    this.audio = audio;
    this.renderer = renderer;
    this.config = config;
    this.bus = bus;

    this.quality = this.#readQuality();
    this.renderer.setMaxPixelRatio(this.#qualityConfig().pixelRatio);

    this.reduceMotion = Boolean(
      storage.get(SETTINGS_KEYS.motionReduce, config.motion.reduce)
    );
  }

  /** Снимок текущих настроек и вычисленных значений (для UI и отладки). */
  snapshot() {
    return {
      audio: {
        muted: this.audio.muted,
        volume: this.audio.volume,
      },
      graphics: {
        quality: this.quality,
        maxPixelRatio: this.renderer.maxPixelRatio,
        pixelRatio: this.renderer.pixelRatio,
        bufferWidth: this.renderer.canvas.width,
        bufferHeight: this.renderer.canvas.height,
      },
      motion: {
        reduce: this.reduceMotion,
      },
    };
  }

  /** Включить/выключить звук. */
  setMuted(muted) {
    this.audio.setMuted(Boolean(muted));
    this.#emit('audio.muted', this.audio.muted);
  }

  /**
   * Установить громкость 0..1.
   * @param {number} volume
   */
  setVolume(volume) {
    const next = Number(volume);
    if (!Number.isFinite(next)) return;
    this.audio.setVolume(clamp(next, 0, 1));
    this.#emit('audio.volume', this.audio.volume);
  }

  /**
   * Установить качество графики: high | medium | low.
   * @param {string} quality
   */
  setQuality(quality) {
    if (!this.#isQuality(quality) || quality === this.quality) return;
    this.quality = quality;
    this.renderer.setMaxPixelRatio(this.#qualityConfig().pixelRatio);
    this.storage.set(SETTINGS_KEYS.graphicsQuality, quality);
    this.#emit('graphics.quality', quality);
  }

  /** Уменьшить движение: отключает анимации интерфейса и зимний фон. */
  setReduceMotion(reduce) {
    const next = Boolean(reduce);
    if (next === this.reduceMotion) return;
    this.reduceMotion = next;
    this.storage.set(SETTINGS_KEYS.motionReduce, next);
    this.#emit('motion.reduce', next);
  }

  /** Вернуть заводские значения и очистить сохранённые настройки. */
  reset() {
    const { audio, graphics, motion } = this.config;

    this.audio.setMuted(Boolean(audio.muted));
    this.audio.setVolume(audio.volume);

    this.quality = graphics.default;
    this.renderer.setMaxPixelRatio(this.#qualityConfig().pixelRatio);
    this.reduceMotion = Boolean(motion.reduce);

    // Чистим все ключи настроек: при следующем запуске сработают значения из CONFIG
    Object.values(SETTINGS_KEYS).forEach((key) => this.storage.remove(key));

    this.#emit('reset', null);
  }

  #readQuality() {
    const stored = this.storage.get(
      SETTINGS_KEYS.graphicsQuality,
      this.config.graphics.default
    );
    return this.#isQuality(stored) ? stored : this.config.graphics.default;
  }

  #isQuality(value) {
    return (
      typeof value === 'string' &&
      Object.prototype.hasOwnProperty.call(this.config.graphics.quality, value)
    );
  }

  #qualityConfig(quality = this.quality) {
    return this.config.graphics.quality[quality];
  }

  #emit(key, value) {
    this.bus?.emit(EVENTS.SETTINGS_CHANGED, {
      key,
      value,
      settings: this.snapshot(),
    });
  }
}
