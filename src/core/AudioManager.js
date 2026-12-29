import { clamp } from '../utils/math.js';

const DEFAULT_MUTED = false;
const DEFAULT_VOLUME = 0.8;

/**
 * Звук: короткие эффекты через HTMLAudioElement.
 * Громкость/выключение звука сохраняются в Storage.
 *
 * Звуки берутся из AssetLoader по ключу (см. src/game/assets.js).
 * Браузеры разрешают воспроизведение только после действия пользователя,
 * поэтому звук запускаем из обработчиков кликов/клавиш.
 */
export class AudioManager {
  /**
   * @param {object} options
   * @param {import('./AssetLoader.js').AssetLoader} options.assets
   * @param {import('./Storage.js').Storage} options.storage
   * @param {{ muted?: boolean, volume?: number }} [options.defaults] значения по умолчанию
   */
  constructor({ assets, storage, defaults = {} }) {
    this.assets = assets;
    this.storage = storage;

    const defaultVolume = Number(defaults.volume);
    this.defaults = {
      muted: Boolean(defaults.muted ?? DEFAULT_MUTED),
      volume: Number.isFinite(defaultVolume)
        ? clamp(defaultVolume, 0, 1)
        : DEFAULT_VOLUME,
    };

    this.muted = Boolean(storage.get('audio:muted', this.defaults.muted));

    // Важно: громкость 0 — валидное значение, поэтому не используем `||`
    const savedVolume = storage.get('audio:volume', null);
    const parsedVolume = savedVolume === null ? NaN : Number(savedVolume);
    this.volume = Number.isFinite(parsedVolume)
      ? clamp(parsedVolume, 0, 1)
      : this.defaults.volume;
  }

  /**
   * Проиграть звук по ключу из манифеста.
   * @param {string} key
   * @param {number} [volumeScale] множитель громкости 0..1
   */
  play(key, volumeScale = 1) {
    if (this.muted) return;

    const url = this.assets.getAudio(key);
    if (!url) {
      console.warn(`[AudioManager] Звук "${key}" не найден в манифесте`);
      return;
    }

    try {
      const audio = new Audio(url);
      audio.volume = clamp(this.volume * volumeScale, 0, 1);
      audio.play().catch(() => {
        /* браузер заблокировал автозапуск — не критично */
      });
    } catch (error) {
      console.warn('[AudioManager] Не удалось воспроизвести звук:', error);
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    this.storage.set('audio:muted', this.muted);
  }

  toggleMuted() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  setVolume(volume) {
    const next = Number(volume);
    if (!Number.isFinite(next)) return;
    this.volume = clamp(next, 0, 1);
    this.storage.set('audio:volume', this.volume);
  }
}
