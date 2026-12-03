// M13 Keystone Species — dock model + the team's keystone species (equipment in home).
// Placement-local metres; +z is the model's front (towards the reachable side).
export const SPEC = {
  frame: [
    { hx: 0.05, hy: 0.004, hz: 0.045, c: [0, 0.004, 0] },
    { hx: 0.03, hy: 0.01, hz: 0.022, c: [0, 0.018, 0.012] },     // restoration platform
    { hx: 0.004, hy: 0.02, hz: 0.004, c: [-0.044, 0.028, -0.04] },
    { hx: 0.004, hy: 0.02, hz: 0.004, c: [0.044, 0.028, -0.04] },
  ],
  platformRect: { x: 0, z: 0.012, w: 0.06, d: 0.044, top: 0.028 },
  trees: {
    pivot: [0, 0.012, -0.022],
    boxes: [
      { hx: 0.028, hy: 0.004, hz: 0.004, c: [0, 0, -0.004] },
      { hx: 0.003, hy: 0.003, hz: 0.022, c: [-0.018, 0.004, -0.026] },
      { hx: 0.003, hy: 0.003, hz: 0.022, c: [0.018, 0.004, -0.026] },
    ],
    mass: 0.015, raised: 1.2, target: 1.5,
    drive: [0.6, 0.02],
  },
  lever: {
    pivot: [0.04, 0.008, 0.05],
    boxes: [{ hx: 0.007, hy: 0.024, hz: 0.004, c: [0, 0.024, 0] }],
    mass: 0.01, limits: [0, 1.0], spring: [0.02, 0.002], full: 0.8,
  },
  keystone: {
    boxes: [
      { hx: 0.016, hy: 0.011, hz: 0.02, c: [0, 0.011, 0] },
      { hx: 0.003, hy: 0.012, hz: 0.003, c: [0, 0.034, 0] },      // handle for the gripper
    ],
    mass: 0.02,
  },
  footprint: { w: 0.1, d: 0.1 },
};
