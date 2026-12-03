// M08 Tangled — branch + vine on the big tree (same placement as M09).
// Placement-local metres (+z = south).
export const SPEC = {
  branch: [{ hx: 0.036, hy: 0.004, hz: 0.004, c: [0.064, 0.11, -0.01] }],
  vine: {
    pos: [0.086, 0.118, -0.01],
    boxes: [
      { hx: 0.005, hy: 0.003, hz: 0.008, c: [0, 0, 0] },            // hook over the branch
      { hx: 0.004, hy: 0.008, hz: 0.002, c: [0, -0.008, -0.009] },  // hook back (north side)
      { hx: 0.004, hy: 0.045, hz: 0.004, c: [0, -0.045, 0.008] },   // hanging strand
    ],
    mass: 0.012,
  },
  footprint: { w: 0.04, d: 0.03, x: 0.08, z: -0.01 },
};
