// M06 Leafcutter Frenzy — shared dimensions. Placement-local metres (+z = south).
export const SPEC = {
  nest: [
    { hx: 0.04, hy: 0.02, hz: 0.03, c: [0, 0.02, 0] },
    { hx: 0.034, hy: 0.006, hz: 0.003, c: [0, 0.046, -0.023] },   // tray rim
    { hx: 0.034, hy: 0.006, hz: 0.003, c: [0, 0.046, 0.023] },
    { hx: 0.003, hy: 0.006, hz: 0.02, c: [-0.031, 0.046, 0] },
    { hx: 0.003, hy: 0.006, hz: 0.02, c: [0.031, 0.046, 0] },
  ],
  track: [
    { hx: 0.003, hy: 0.004, hz: 0.05, c: [-0.014, 0.004, 0.08] },
    { hx: 0.003, hy: 0.004, hz: 0.05, c: [0.014, 0.004, 0.08] },
  ],
  tray: { w: 0.056, d: 0.04, y: 0.04 },
  fragments: [
    { name: 'fragment_1', pos: [-0.016, 0.057, 0], color: 'orange' },
    { name: 'fragment_2', pos: [0, 0.057, 0.002], color: 'yellow' },
    { name: 'fragment_3', pos: [0.016, 0.057, -0.002], color: 'lime' },
  ],
  fragment: { boxes: [{ hx: 0.003, hy: 0.016, hz: 0.01, c: [0, 0, 0] }], mass: 0.004 },
  ant: {
    pos: [0, 0.008, 0.115],
    boxes: [{ hx: 0.012, hy: 0.01, hz: 0.014, c: [0, 0.008, 0] }],
    mass: 0.02,
    travel: 0.071,
    friction: 0.08,          // N·s/m along the track
    gentleSpeed: 0.16,       // m/s: faster arrivals scatter the leaf fragments
  },
  footprint: { w: 0.09, d: 0.17, z: 0.05 },
};
