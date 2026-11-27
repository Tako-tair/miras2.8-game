// M04 Lucky Leaves — shared dimensions. Placement-local metres (+x east, +z south).
export const SPEC = {
  nest: [
    { hx: 0.05, hy: 0.008, hz: 0.045, c: [0, 0.008, 0] },
    { hx: 0.004, hy: 0.006, hz: 0.03, c: [-0.033, 0.022, -0.012] },   // cradle sides for the katydid
    { hx: 0.004, hy: 0.006, hz: 0.03, c: [0.003, 0.022, -0.012] },
  ],
  nestRect: { x: 0, z: 0, w: 0.1, d: 0.09 },
  katydid: {
    pos: [-0.015, 0.024, -0.012],
    boxes: [
      { hx: 0.01, hy: 0.008, hz: 0.03, c: [0, 0, 0] },
      { hx: 0.003, hy: 0.018, hz: 0.003, c: [0, 0.026, 0.004] },   // string loop
    ],
    mass: 0.012,
  },
  leaves: [
    { name: 'leaf_1', pos: [0.03, 0.019, -0.012], boxes: [
      { hx: 0.018, hy: 0.003, hz: 0.022, c: [0, 0, 0] },
      { hx: 0.003, hy: 0.02, hz: 0.003, c: [0.01, 0.023, 0] },
    ] },
    { name: 'leaf_2', pos: [-0.008, 0.019, 0.03], boxes: [
      { hx: 0.03, hy: 0.003, hz: 0.012, c: [0, 0, 0] },
      { hx: 0.003, hy: 0.02, hz: 0.003, c: [0, 0.023, 0.006] },
    ] },
  ],
  leafMass: 0.008,
  home: { distance: 0.012, angle: 0.15 },
  footprint: { w: 0.1, d: 0.09 },
};
