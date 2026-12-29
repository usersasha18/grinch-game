import { Entity } from './Entity.js';

/**
 * Цель (заглушка): круг, за сбор которого начисляются очки.
 */
export class Target extends Entity {
  constructor({ x, y, radius = 12, points = 10 }) {
    super({ x, y, radius });
    this.points = points;
    this.color = '#fbbf24';
  }

  render(ctx) {
    ctx.save();
    ctx.shadowColor = 'rgba(251, 191, 36, 0.55)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
