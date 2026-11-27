// M05 Reaching Roots — shared dimensions. Placement-local metres. The model stands
// near the north wall; the root swings north across the forest boundary (the wall).
const LEAN = 0.55; // the root starts leaning south against its back stop
export const SPEC = {
  frame: [
    { hx: 0.032, hy: 0.0175, hz: 0.016, c: [0, 0.0175, -0.02] },
    { hx: 0.004, hy: 0.03, hz: 0.004, c: [-0.028, 0.03, 0.002] },
    { hx: 0.004, hy: 0.03, hz: 0.004, c: [0.028, 0.03, 0.002] },
  ],
  root: {
    pivot: [0, 0.04, 0.002],
    lean: LEAN,
    // collider boxes in the root's local frame (origin = pivot), leaning south by LEAN
    boxes: [
      { hx: 0.012, hy: 0.065, hz: 0.006, c: [0, 0.065 * Math.cos(LEAN), 0.065 * Math.sin(LEAN)], rx: LEAN },
    ],
    mass: 0.03,
    limits: [0, 1.75],
    friction: 0.006,         // joint friction (N·m·s/rad)
  },
  partialAngle: 0.1,
  fullAngle: 1.55,
  footprint: { w: 0.08, d: 0.06, z: -0.012 },
};
