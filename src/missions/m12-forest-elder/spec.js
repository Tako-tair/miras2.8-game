// M12 Forest Elder — shared dimensions. Placement-local metres (+x east, the wall is at +0.095).
const ring = (t, h, inner) => {
  const o = inner + t;           // centre-line half size
  return [
    { hx: o + t, hy: h, hz: t, c: [0, 0, -o] },
    { hx: o + t, hy: h, hz: t, c: [0, 0, o] },
    { hx: t, hy: h, hz: inner, c: [-o, 0, 0] },
    { hx: t, hy: h, hz: inner, c: [o, 0, 0] },
  ];
};
export const SPEC = {
  base: [{ hx: 0.023, hy: 0.004, hz: 0.032, c: [0.045, 0.004, 0.005] }],
  trunk: [
    { hx: 0.016, hy: 0.075, hz: 0.016, c: [0.045, 0.083, -0.01] },
    { hx: 0.03, hy: 0.008, hz: 0.03, c: [0.03, 0.17, -0.02], rz: 0.4 },   // bent crown
  ],
  // the cane lies along +z (south) and is lifted up against the trunk's south face
  cane: {
    pivot: [0.045, 0.022, 0.014],
    boxes: [{ hx: 0.004, hy: 0.004, hz: 0.05, c: [0, 0, 0.05] }],
    mass: 0.015, limits: [0, 1.72], raised: 1.35,
  },
  post: [{ hx: 0.004, hy: 0.02, hz: 0.004, c: [-0.07, 0.02, -0.06] }],
  postTop: 0.04,
  tie: {
    pos: [-0.07, 0.004, 0.05],
    inner: 0.014,
    boxes: [...ring(0.0025, 0.004, 0.014), { hx: 0.003, hy: 0.015, hz: 0.003, c: [0.0165, 0.019, 0] }],
    mass: 0.01,
  },
  footprint: { w: 0.16, d: 0.16, x: -0.01, z: 0.0 },
};
