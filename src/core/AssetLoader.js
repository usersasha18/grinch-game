/**
 * Загрузчик ресурсов: изображения, аудио, JSON.
 *
 * Манифест — обычный объект (см. src/game/assets.js):
 *   {
 *     images: { player: 'assets/images/player.png' },
 *     audio:  { click: 'assets/audio/click.mp3' },
 *     json:   { levels: 'assets/data/levels.json' },
 *   }
 *
 * Ресурсы складываются по ключам и потом достаются через getImage/getAudio/getJson.
 */
export class AssetLoader {
  #images = new Map();
  #audio = new Map(); // ключ → blob-URL
  #json = new Map();

  getImage(key) {
    return this.#images.get(key) ?? null;
  }

  getAudio(key) {
    return this.#audio.get(key) ?? null;
  }

  getJson(key) {
    return this.#json.get(key) ?? null;
  }

  /** Загрузить изображение. */
  loadImage(key, url) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.decoding = 'async';
      image.onload = () => {
        this.#images.set(key, image);
        resolve(image);
      };
      image.onerror = () => {
        reject(new Error(`Не удалось загрузить изображение "${key}": ${url}`));
      };
      image.src = url;
    });
  }

  /** Скачать JSON. */
  async loadJson(key, url) {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Не удалось загрузить JSON "${key}": ${response.status} ${url}`);
    }
    const data = await response.json();
    this.#json.set(key, data);
    return data;
  }

  /** Скачать аудио в память (blob-URL), чтобы звук не «спотыкался» при первом воспроизведении. */
  async loadAudio(key, url) {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Не удалось загрузить аудио "${key}": ${response.status} ${url}`);
    }
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    this.#audio.set(key, objectUrl);
    return objectUrl;
  }

  /**
   * Загрузить все ресурсы из манифеста параллельно.
   * @param {{images?: Record<string,string>, audio?: Record<string,string>, json?: Record<string,string>}} manifest
   * @param {(progress: number) => void} [onProgress] прогресс от 0 до 1
   */
  async loadAll(manifest = {}, onProgress = null) {
    const tasks = [
      ...Object.entries(manifest.images ?? {}).map(([key, url]) => () => this.loadImage(key, url)),
      ...Object.entries(manifest.audio ?? {}).map(([key, url]) => () => this.loadAudio(key, url)),
      ...Object.entries(manifest.json ?? {}).map(([key, url]) => () => this.loadJson(key, url)),
    ];

    const total = tasks.length;
    if (total === 0) {
      onProgress?.(1);
      return;
    }

    let finished = 0;
    const results = await Promise.allSettled(
      tasks.map(async (task) => {
        const result = await task();
        finished += 1;
        onProgress?.(finished / total);
        return result;
      })
    );

    const failures = results
      .filter((result) => result.status === 'rejected')
      .map((result) => result.reason);

    if (failures.length > 0) {
      failures.forEach((error) => console.error('[AssetLoader]', error));
      throw new AggregateError(
        failures,
        `Не удалось загрузить ресурсы: ${failures.length} из ${total}`
      );
    }

    onProgress?.(1);
  }
}
