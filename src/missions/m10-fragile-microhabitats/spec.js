// M10 Fragile Microhabitats — two free-standing models (spider + snail habitats).
// Placement-local metres; body origin = centre of the footprint on the mat.
export const SPEC = {
  spider: {
    boxes: [
      { hx: 0.03, hy: 0.004, hz: 0.014, c: [0, 0.004, 0] },        // feet
      { hx: 0.028, hy: 0.036, hz: 0.004, c: [0, 0.044, 0] },       // web frame
      { hx: 0.004, hy: 0.01, hz: 0.004, c: [-0.022, 0.09, 0] },    // brown post top
    ],
    mass: 0.035,
  },
  snail: {
    boxes: [
      { hx: 0.02, hy: 0.004, hz: 0.018, c: [0, 0.004, 0] },        // base
      { hx: 0.005, hy: 0.034, hz: 0.005, c: [0.012, 0.036, 0], rz: -0.45 }, // tilted arm
      { ball: true, r: 0.012, c: [0.03, 0.072, 0] },                // snail shell
    ],
    mass: 0.03,
  },
  tolerance: { distance: 0.008, angle: 0.09 },  // "in its original starting position"
};
