// Pure deterministic math, angle interpolation, and 16:9 viewport helpers

/** Clamps a numeric value into [min, max], returning min if non-finite. */
export function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

/** Linearly interpolates between a and b by t in [0, 1]. */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Normalizes any radian angle into [-PI, PI]. */
export function normalizeAngle(rad: number): number {
  let a = rad % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/** Smoothly rotates from current angle toward target angle along the shortest arc. */
export function lerpAngle(current: number, target: number, t: number): number {
  const diff = normalizeAngle(target - current);
  return normalizeAngle(current + diff * clamp(t, 0, 1));
}

/** Computes the largest 16:9 container size fitting inside (availW, availH). */
export function fitAspect16By9(
  availW: number,
  availH: number
): { width: number; height: number } {
  const safeW = Math.max(320, Math.floor(availW));
  const safeH = Math.max(180, Math.floor(availH));
  const targetRatio = 16 / 9;

  if (safeW / safeH > targetRatio) {
    const height = safeH;
    const width = Math.floor(height * targetRatio);
    return { width, height };
  }
  const width = safeW;
  const height = Math.floor(width / targetRatio);
  return { width, height };
}
