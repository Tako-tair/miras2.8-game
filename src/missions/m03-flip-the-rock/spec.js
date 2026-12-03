// M03 Flip the Rock — shared dimensions (model + physics). Placement-local, metres.
// +x points into the field (east), the hinge of the rock is on the wall side.
export const SPEC = {
  base: [
    { hx: 0.062, hy: 0.011, hz: 0.06, c: [-0.004, 0.011, 0] },
  ],
  rock: {
    rest: [-0.012, 0.042, 0],
    boxes: [{ hx: 0.05, hy: 0.02, hz: 0.05, c: [0, 0, 0] }],
    mass: 0.12,
    pivot: [-0.062, 0.022, 0],
    limits: [0, 1.8],
    gear: [2.5, 0.07],        // gear-train drive (N·m/rad, N·m·s/rad)
  },
  // red lever gate in front of the rock (pushed west by the robot)
  lever: {
    rest: [0.064, 0.071, 0],
    boxes: [
      { hx: 0.004, hy: 0.059, hz: 0.004, c: [0, 0, -0.058] },
      { hx: 0.004, hy: 0.059, hz: 0.004, c: [0, 0, 0.058] },
    ],
    mass: 0.024,
    pivot: [0.064, 0.012, 0],
    limits: [0, 1.25],
    ratio: 1.45,        // gear ratio lever -> rock
    overCenter: 1.12,   // lever angle beyond which the rock stays flipped
    spring: [0.06, 0.006],  // rock weight felt through the gears (N·m/rad, N·m·s/rad)
    holdFriction: 0.002,
  },
  flag: {
    rest: [-0.062, 0.064, -0.056],
    boxes: [
      { hx: 0.003, hy: 0.04, hz: 0.003, c: [0, 0, 0] },
      { hx: 0.002, hy: 0.011, hz: 0.013, c: [0, 0.028, -0.014] },
    ],
    mass: 0.012,
    pivot: [-0.062, 0.025, -0.056],
    limits: [-1.5, 0],
  },
  footprint: { w: 0.15, d: 0.13 },
  releaseAngle: 0.7,     // rock angle that releases the research flag latch
  flagDownAngle: -1.1,   // flag counts as "down" beyond this
  rockHomeAngle: 0.06,   // rock counts as returned to its starting position
};
