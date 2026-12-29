/**
 * Игровой цикл с фиксированным шагом логики.
 *
 * Логика (update) всегда получает один и тот же dt — предсказуемость
 * движения и физики. Отрисовка (render) вызывается каждый кадр браузера.
 * При подвисании вкладки время «догоняется» не больше чем на maxFrameTime,
 * чтобы игра не уходила в бесконечную спираль обновлений.
 */
export class GameLoop {
  #rafId = 0;
  #running = false;
  #lastTime = 0;
  #accumulator = 0;
  #frameTime = 0;

  /**
   * @param {object} options
   * @param {(dt: number) => void} options.update
   * @param {(alpha: number, frameTime: number) => void} options.render
   * @param {number} [options.fixedStep] шаг логики в секундах (по умолчанию 1/60)
   * @param {number} [options.maxFrameTime] максимум «догоняемого» времени, сек
   */
  constructor({ update, render, fixedStep = 1 / 60, maxFrameTime = 0.25 }) {
    this.update = update;
    this.render = render;
    this.fixedStep = fixedStep;
    this.maxFrameTime = maxFrameTime;
    /** Пауза: update не вызывается, render продолжает работать. */
    this.paused = false;
  }

  start() {
    if (this.#running) return;
    this.#running = true;
    this.#lastTime = performance.now();
    this.#accumulator = 0;
    this.#rafId = requestAnimationFrame(this.#frame);
  }

  stop() {
    this.#running = false;
    cancelAnimationFrame(this.#rafId);
  }

  pause() {
    this.paused = true;
  }

  resume() {
    if (!this.paused) return;
    this.paused = false;
    // Сбрасываем накопленное время, чтобы игра не «прыгнула» после паузы
    this.#lastTime = performance.now();
    this.#accumulator = 0;
  }

  /** Длительность последнего кадра в секундах (для отладки/эффектов). */
  get frameTime() {
    return this.#frameTime;
  }

  #frame = (now) => {
    if (!this.#running) return;

    const elapsed = Math.max(0, (now - this.#lastTime) / 1000);
    this.#lastTime = now;
    this.#frameTime = elapsed;

    if (!this.paused) {
      this.#accumulator += Math.min(elapsed, this.maxFrameTime);
      while (this.#accumulator >= this.fixedStep) {
        this.update(this.fixedStep);
        this.#accumulator -= this.fixedStep;
      }
    }

    this.render(this.#accumulator / this.fixedStep, elapsed);
    this.#rafId = requestAnimationFrame(this.#frame);
  };
}
