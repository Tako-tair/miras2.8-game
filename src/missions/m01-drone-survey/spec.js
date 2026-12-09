// M01 Drone Survey — shared dimensions. Placement-local metres (+x east, +z south).
const R0 = [0.075, 0.006, 0];          // drone start (resting on the mat)
const APEX = [-0.06, 0.19, 0];
const d = [APEX[0] - R0[0], APEX[1] - R0[1], 0];
const len = Math.hypot(d[0], d[1]);
const dir = [d[0] / len, d[1] / len, 0];
const railAngle = Math.atan2(dir[1], dir[0]);
const PILOT = [-0.13, 0.012, 0];
const d2 = [PILOT[0] - APEX[0], PILOT[1] - APEX[1]];
const len2 = Math.hypot(d2[0], d2[1]);

export const SPEC = {
  launcher: [{ hx: 0.022, hy: 0.016, hz: 0.026, c: [0.1, 0.016, 0] }],
  pilotPad: [{ cyl: true, r: 0.032, hy: 0.006, c: [-0.13, 0.006, 0] }],
  rails: [
    ...[-0.022, 0.022].map((z) => ({ hx: len / 2 + 0.01, hy: 0.0025, hz: 0.0025, c: [(R0[0] + APEX[0]) / 2, (0.03 + APEX[1]) / 2, z], rz: railAngle })),
    ...[-0.022, 0.022].map((z) => ({ hx: len2 / 2, hy: 0.0025, hz: 0.0025, c: [(PILOT[0] + APEX[0]) / 2, (PILOT[1] + APEX[1]) / 2, z], rz: Math.atan2(d2[1], d2[0]) })),
  ],
  drone: {
    start: R0, axis: dir, travel: len - 0.02,
    boxes: [{ hx: 0.014, hy: 0.006, hz: 0.014, c: [0, 0, 0] }],
    mass: 0.015,
    lift: [20, 0.8],          // cable winch once launched (N/m, N·s/m)
  },
  // launch lever on the north face of the launcher (pushed south)
  lever: {
    pivot: [0.09, 0.008, -0.032],
    boxes: [{ hx: 0.012, hy: 0.024, hz: 0.004, c: [0, 0.024, 0] }],
    mass: 0.01, limits: [0, 0.9], spring: [0.02, 0.002], trigger: 0.4,
  },
  // LiDAR map (separate placement 'lidar'): plate hinged at x = 0, lying towards +x,
  // flips over the hinge onto the survey area (-x side).
  lidarBase: [{ hx: 0.006, hy: 0.007, hz: 0.038, c: [0, 0.007, 0] }],
  map: {
    pivot: [0, 0.014, 0],
    boxes: [
      { hx: 0.03, hy: 0.003, hz: 0.034, c: [0.036, 0.003, 0] },
      { hx: 0.006, hy: 0.004, hz: 0.006, c: [0.036, 0.009, 0] },   // scan marker
    ],
    marker: [0.036, 0.009, 0], markerR: 0.007,
    mass: 0.02, limits: [0, 3.0], flippedAngle: 2.6,
  },
  footprint: { w: 0.3, d: 0.07, x: -0.015 },
};
