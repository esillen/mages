export const TAU = Math.PI * 2;

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const len = (x, y) => Math.hypot(x, y);

export function worldToIso(x, y, projection) {
  return {
    x: (x - y) * projection.isoX,
    y: (x + y) * projection.isoY,
  };
}
