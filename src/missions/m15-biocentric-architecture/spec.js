// M15 Biocentric Architecture — building (dock model). Placement-local metres, +z = front.
export const SPEC = {
  building: [{ hx: 0.045, hy: 0.045, hz: 0.04, c: [0, 0.045, 0] }],
  skylight: {
    pos: [0, 0.094, 0.045],
    boxes: [{ hx: 0.03, hy: 0.004, hz: 0.025, c: [0, 0, 0] }],
    mass: 0.012, travel: 0.03, completelyIn: 0.027, friction: 0.4,
  },
  hatch: {
    pivot: [0.004, 0.004, 0.044],
    boxes: [{ hx: 0.024, hy: 0.022, hz: 0.003, c: [0, 0.022, 0] }],
    mass: 0.012, limits: [-0.06, 1.62], latch: [0.4, 0.006], press: -0.03, open: 1.3,
    pop: [0.015, 0.002],
  },
  canopy: {
    pivot: [0.045, 0.09, 0],
    boxes: [{ hx: 0.022, hy: 0.003, hz: 0.034, c: [-0.022, 0.003, 0] }],
    mass: 0.01, target: 1.3, raised: 0.9, drive: [0.5, 0.02],
  },
  lever: {
    pivot: [-0.038, 0.008, 0.05],
    boxes: [{ hx: 0.006, hy: 0.024, hz: 0.004, c: [0, 0.024, 0] }],
    mass: 0.01, limits: [0, 1.0], spring: [0.02, 0.002], full: 0.8,
  },
  // Environmental bonus: the greatest ecological need of the dock
  need: { mine: 'canopy', city: 'skylight', farm: 'hatch' },
  footprint: { w: 0.1, d: 0.09 },
};
