// M02 Exploding Seeds — shared dimensions. Placement-local metres (+z = south, towards the launch areas).
export const SPEC = {
  base: [{ hx: 0.04, hy: 0.012, hz: 0.04, c: [0, 0.012, 0] }],
  // the stalk: only these colliders count as "the stalk" for scoring
  stalk: [
    { hx: 0.006, hy: 0.09, hz: 0.006, c: [0, 0.114, -0.01] },
    { hx: 0.032, hy: 0.004, hz: 0.004, c: [-0.034, 0.15, -0.01] },
    { hx: 0.032, hy: 0.004, hz: 0.004, c: [0.034, 0.15, -0.01] },
    { hx: 0.004, hy: 0.004, hz: 0.03, c: [0, 0.122, 0.018] },
  ],
  seeds: [
    { name: 'seed_1', pos: [-0.062, 0.133, -0.01], impulse: [-0.9, 0.5, 0.25] },
    { name: 'seed_2', pos: [0.062, 0.133, -0.01], impulse: [0.9, 0.5, 0.3] },
    { name: 'seed_3', pos: [0, 0.105, 0.044], impulse: [0.15, 0.55, 0.95] },
  ],
  seed: { r: 0.0095, mass: 0.006, speed: 0.75 },
  // trigger lever on the south face (pushed north)
  lever: {
    pivot: [0, 0.008, 0.048],
    boxes: [{ hx: 0.012, hy: 0.026, hz: 0.004, c: [0, 0.026, 0] }],
    mass: 0.01,
    limits: [0, 1.0],
    spring: [0.02, 0.002],
    trigger: 0.4,
  },
  footprint: { w: 0.1, d: 0.11 },
};
