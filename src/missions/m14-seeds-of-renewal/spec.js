// M14 Seeds of Renewal — replantation station (dock model). Placement-local metres.
export const SPEC = {
  walls: [
    { hx: 0.045, hy: 0.015, hz: 0.003, c: [0, 0.015, -0.035] },
    { hx: 0.045, hy: 0.015, hz: 0.003, c: [0, 0.015, 0.035] },
    { hx: 0.003, hy: 0.015, hz: 0.032, c: [-0.042, 0.015, 0] },
    { hx: 0.003, hy: 0.015, hz: 0.032, c: [0.042, 0.015, 0] },
    { hx: 0.039, hy: 0.006, hz: 0.009, c: [0, 0.006, 0] },        // soil ridge (seeds on it miss the mat)
    { hx: 0.039, hy: 0.002, hz: 0.004, c: [0, 0.03, 0] },         // brown soil bar over the ridge
  ],
  inner: { w: 0.078, d: 0.064, top: 0.032 },
  footprint: { w: 0.096, d: 0.076 },
};
