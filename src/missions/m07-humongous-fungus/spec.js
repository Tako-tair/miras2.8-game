// M07 Humongous Fungus — shared dimensions. Placement-local metres (+z = south).
export const SPEC = {
  base: [
    { hx: 0.03, hy: 0.004, hz: 0.04, c: [0, 0.004, -0.02] },
    { hx: 0.016, hy: 0.013, hz: 0.03, c: [0, 0.021, -0.03] },     // sleeve the mycelium slides in
  ],
  mycelium: {
    pos: [0, 0.042, 0.02],
    boxes: [{ hx: 0.008, hy: 0.008, hz: 0.06, c: [0, 0, 0] }],
    mass: 0.025,
    travel: 0.06,
    friction: 0.6,        // N·s/m
    extended: 0.055,
  },
  footprint: { w: 0.06, d: 0.08, z: -0.02 },
};
