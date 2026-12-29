import { clamp } from '../utils/math.js';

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
   */
  constructor({ assets, storage }) {
    this.assets = assets;
    this.storage = storage;
    this.muted = Boolean(storage.get('audio:muted', false));
    this.volume = clamp(Number(storage.get('audio:volume', 0.8)) || 0.8, 0, 1);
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
    this.volume = clamp(Number(volume) || 0, 0, 1);
    this.storage.set('audio:volume', this.volume);
  }
}
