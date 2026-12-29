/**
 * Обёртка над Canvas 2D.
 *
 * Логическое разрешение фиксировано (viewport в конфиге), а физическое
 * масштабируется под devicePixelRatio — картинка остаётся чёткой на Retina.
 * CSS растягивает canvas на всю игровую область (см. .game-canvas).
 */
export class Renderer {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {object} options
   * @param {number} options.width логическая ширина
   * @param {number} options.height логическая высота
   * @param {string} [options.background] цвет фона для clear()
   * @param {number} [options.maxPixelRatio] ограничение DPR (по умолчанию 2)
   */
  constructor(canvas, { width, height, background = '#f4f7f2', maxPixelRatio = 2 }) {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D недоступен в этом браузере');
    }

    this.canvas = canvas;
    this.ctx = ctx;
    this.width = width;
    this.height = height;
    this.background = background;
    this.maxPixelRatio = maxPixelRatio;
    this.pixelRatio = 1;

    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  /** Пересчитать размер буфера под текущий размер экрана/зум. */
  resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, this.maxPixelRatio);
    const pixelWidth = Math.round(this.width * ratio);
    const pixelHeight = Math.round(this.height * ratio);

    if (
      this.canvas.width === pixelWidth &&
      this.canvas.height === pixelHeight &&
      this.pixelRatio === ratio
    ) {
      return;
    }

    this.pixelRatio = ratio;
    this.canvas.width = pixelWidth;
    this.canvas.height = pixelHeight;
    // После изменения размеров контекст сбрасывается — задаём масштаб заново
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.ctx.imageSmoothingEnabled = true;
  }

  /**
   * Изменить ограничение devicePixelRatio (уровень качества из настроек).
   * Пересчитывает буфер холста, не сбрасывая логическое разрешение.
   * @param {number} maxPixelRatio
   */
  setMaxPixelRatio(maxPixelRatio) {
    const next = Math.max(1, Number(maxPixelRatio) || 1);
    if (next === this.maxPixelRatio) return;
    this.maxPixelRatio = next;
    this.resize();
  }

  /** Залить весь холст фоновым цветом. */
  clear() {
    const { ctx } = this;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = this.background;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.restore();
  }
}
