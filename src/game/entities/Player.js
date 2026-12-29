import { Entity } from './Entity.js';
import { clamp } from '../../utils/math.js';

/**
 * Игрок (заглушка): круг, который двигается по полю действиями
 * moveUp / moveDown / moveLeft / moveRight из KEY_BINDINGS.
 */
export class Player extends Entity {
  constructor({ x, y, radius = 18, speed = 340 }) {
    super({ x, y, radius });
    this.speed = speed; // логических пикселей в секунду
    this.color = '#7c7cff';
  }

  /**
   * @param {number} dt
   * @param {import('../../core/InputManager.js').InputManager} input
   * @param {number} boundsWidth
   * @param {number} boundsHeight
   */
  update(dt, input, boundsWidth, boundsHeight) {
    const axisX = (input.isDown('moveRight') ? 1 : 0) - (input.isDown('moveLeft') ? 1 : 0);
    const axisY = (input.isDown('moveDown') ? 1 : 0) - (input.isDown('moveUp') ? 1 : 0);

    if (axisX !== 0 || axisY !== 0) {
      // Нормируем вектор, чтобы движение по диагонали не было быстрее
      const length = Math.hypot(axisX, axisY);
      this.x += (axisX / length) * this.speed * dt;
      this.y += (axisY / length) * this.speed * dt;
    }

    this.x = clamp(this.x, this.radius, boundsWidth - this.radius);
    this.y = clamp(this.y, this.radius, boundsHeight - this.radius);
  }

  render(ctx) {
    ctx.save();
    ctx.shadowColor = 'rgba(124, 124, 255, 0.6)';
    ctx.shadowBlur = 24;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
