/** Математические помощники. */

/** Ограничить значение диапазоном [min, max]. */
export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

/** Линейная интерполяция от a к b (t от 0 до 1). */
export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/** Случайное число с плавающей точкой в [min, max). */
export function randomRange(min, max) {
  return min + Math.random() * (max - min);
}

/** Случайное целое в [min, max] включительно. */
export function randomInt(min, max) {
  return Math.floor(randomRange(min, max + 1));
}

/** Евклидово расстояние между точками. */
export function distance(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}
