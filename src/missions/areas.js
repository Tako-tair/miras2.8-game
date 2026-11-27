// Pure geometry helpers for scoring areas (no engine dependencies, unit-testable).
/** Axis-aligned rectangle (in placement-local or world coords) test helpers. */
export function pointInRect(x, z, rect) {
  // rect: { x, z, w, d, ry }
  const c = Math.cos(rect.ry || 0), s = Math.sin(rect.ry || 0);
  const dx = x - rect.x, dz = z - rect.z;
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  return Math.abs(lx) <= rect.w / 2 && Math.abs(lz) <= rect.d / 2;
}
export function anyIn(points, rect) { return points.some(([x, z]) => pointInRect(x, z, rect)); }
export function allIn(points, rect) { return points.every(([x, z]) => pointInRect(x, z, rect)); }
