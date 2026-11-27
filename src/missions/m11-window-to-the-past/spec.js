// M11 Window to the Past — shared dimensions. Placement-local metres (+z = south).
export const SPEC = {
  trunk: [
    { hx: 0.045, hy: 0.04, hz: 0.04, c: [0, 0.04, 0] },
    { hx: 0.04, hy: 0.008, hz: 0.036, c: [0, 0.088, 0] },
  ],
  // root cover hinged at its bottom edge on the south face; falls south onto the mat
  cover: {
    pivot: [0.006, 0.004, 0.047],
    boxes: [{ hx: 0.035, hy: 0.033, hz: 0.003, c: [0, 0.035, 0] }],
    mass: 0.015,
    limits: [0, 1.66],
    latch: [0.4, 0.006],
    downAngle: 1.3,
  },
  // release lever beside the cover, pushed north
  lever: {
    pivot: [-0.056, 0.008, 0.068],
    boxes: [{ hx: 0.007, hy: 0.026, hz: 0.004, c: [0, 0.026, 0] }],
    mass: 0.01,
    limits: [0, 1.0],
    spring: [0.02, 0.002],
    trigger: 0.45,
  },
  footprint: { w: 0.1, d: 0.09 },
};
