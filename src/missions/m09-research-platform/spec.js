// M09 Research Platform — the big tree (bags 11-15). Placement-local metres (+z = south).
// M08 Tangled uses the same placement and adds its branch + vine.
export const SPEC = {
  tree: [
    { hx: 0.05, hy: 0.006, hz: 0.04, c: [0, 0.006, -0.02] },      // roots base
    { hx: 0.028, hy: 0.1, hz: 0.028, c: [0, 0.106, -0.025] },     // trunk
    { hx: 0.075, hy: 0.018, hz: 0.06, c: [0, 0.225, -0.03] },     // canopy
    { hx: 0.008, hy: 0.003, hz: 0.015, c: [0, 0.047, 0.018] },    // seed ledge
  ],
  platform: {
    pos: [-0.062, 0.09, -0.025],
    boxes: [
      { hx: 0.032, hy: 0.004, hz: 0.03, c: [0, 0, 0] },
      { hx: 0.032, hy: 0.008, hz: 0.002, c: [0, 0.012, -0.028] },
    ],
    mass: 0.03, travel: 0.05, raised: 0.035,
    drive: [60, 2],        // gear drive (N/m, N·s/m)
  },
  lever: {
    pivot: [-0.05, 0.008, 0.04],
    boxes: [{ hx: 0.007, hy: 0.026, hz: 0.004, c: [0, 0.026, 0] }],
    mass: 0.01, limits: [0, 1.0], spring: [0.02, 0.002], full: 0.8,
  },
  trigger: {
    pivot: [0.042, 0.008, 0.04],
    boxes: [{ hx: 0.007, hy: 0.022, hz: 0.004, c: [0, 0.022, 0] }],
    mass: 0.008, limits: [0, 1.0], spring: [0.02, 0.002], release: 0.4,
  },
  camera: {
    pivot: [0, 0.07, -0.056],
    boxes: [
      { hx: 0.004, hy: 0.03, hz: 0.004, c: [0, 0.03, -0.004] },
      { hx: 0.009, hy: 0.007, hz: 0.008, c: [0, 0.064, -0.006] },
    ],
    mass: 0.012, limits: [0, 1.62], latch: [0.4, 0.006], deployed: 1.2,
  },
  seed: { pos: [0, 0.058, 0.026], r: 0.008, mass: 0.004 },
  footprint: { w: 0.11, d: 0.11, z: -0.01 },
};
