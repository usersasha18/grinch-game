/**
 * Базовая сущность игрового мира.
 * Пока это простой круг (x, y, radius) — этого достаточно для каркаса.
 * Когда появится реальный геймплей, сюда переедут общие поля (vx, vy, hp, ...).
 */
export class Entity {
  constructor({ x = 0, y = 0, radius = 0, active = true } = {}) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.active = active;
  }

  /** @param {number} _dt шаг логики в секундах */
  update(_dt) {}

  /** @param {CanvasRenderingContext2D} _ctx */
  render(_ctx) {}

  /** Пересечение с другой сущностью (по окружностям). */
  overlaps(other) {
    const dx = this.x - other.x;
    const dy = this.y - other.y;
    const reach = this.radius + other.radius;
    return dx * dx + dy * dy <= reach * reach;
  }
}
