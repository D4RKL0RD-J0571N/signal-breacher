// Pure color conversion helpers (0 DOM / 0 React imports)

/** Converts a 6-digit hex color string into normalized [r, g, b] floats in [0, 1]. */
export function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [34 / 255, 211 / 255, 238 / 255];
  const n = parseInt(clean, 16);
  if (!Number.isFinite(n)) return [34 / 255, 211 / 255, 238 / 255];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/** Converts normalized [r, g, b] channels in [0, 1] and alpha into a CSS rgba() string. */
export function rgbToRgbaCss(r: number, g: number, b: number, alpha = 1): string {
  const rr = Math.round(Math.max(0, Math.min(1, r)) * 255);
  const gg = Math.round(Math.max(0, Math.min(1, g)) * 255);
  const bb = Math.round(Math.max(0, Math.min(1, b)) * 255);
  const aa = Math.max(0, Math.min(1, alpha));
  return `rgba(${rr}, ${gg}, ${bb}, ${aa})`;
}
