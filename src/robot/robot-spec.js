// Robot dimensions shared by the GLB generator (visuals) and the runtime (colliders).
// Units: metres, radians. Robot local frame: +x right, +y up, forward = -z.
// Origin: on the ground, midway between the drive wheels.
//
// This is the replaceable "standard" SPIKE Prime drive base. When photos of the real
// Miras Robotics robot are available, rebuild assets/models/robot.glb and adjust
// these numbers so colliders match the new model.

export const ROBOT = {
  wheelRadius: 0.028,          // SPIKE Prime 56 mm wheel
  wheelWidth: 0.014,
  track: 0.124,                // distance between wheel centres
  chassis: { hx: 0.055, hy: 0.029, hz: 0.082, cy: 0.047, cz: 0.014 }, // main collider box
  caster: { r: 0.009, z: 0.082 },
  mass: { chassis: 0.74, wheel: 0.045, caster: 0.03 },   // ~0.86 kg total
  // drive
  maxSpeed: 0.42,              // m/s
  preciseFactor: 0.35,         // Shift = precise mode
  maxTurnRate: 3.0,            // rad/s
  motorAccel: 1.4,             // m/s^2 wheel speed ramp when accelerating
  motorDecel: 2.4,             // m/s^2 when braking
  traction: 0.9,               // tyre/mat friction coefficient (limits push force)
  height: 0.105,
  // front attachment mount (front face of chassis)
  mountZ: -0.068,
};

export const ATTACHMENTS = {
  pusher: {
    plate: { hx: 0.075, hy: 0.0225, hz: 0.006, rest: [0, 0.034, -0.094] },
    lift: { min: 0, max: 0.07, speed: 0.10 },
    extend: { min: 0, max: 0.045, speed: 0.22 },
    mass: 0.06,
  },
  lifter: {
    // fork part origin = tilt pivot (bottom-front of the carriage)
    fork: {
      rest: [0, 0.006, -0.074],
      back: { hx: 0.05, hy: 0.025, hz: 0.004, c: [0, 0.025, 0.004] },
      tines: [
        { hx: 0.007, hy: 0.003, hz: 0.04, c: [-0.03, 0.003, -0.04] },
        { hx: 0.007, hy: 0.003, hz: 0.04, c: [0.03, 0.003, -0.04] },
      ],
    },
    lift: { min: 0, max: 0.12, speed: 0.09 },
    tilt: { hold: 0.12, flat: 0, dump: -0.65, speed: 1.6 },
    mass: 0.07,
  },
  gripper: {
    arm: { hx: 0.058, hy: 0.006, hz: 0.006, rest: [0, 0.052, -0.08] },
    jaw: { hx: 0.004, hy: 0.017, hz: 0.026, restY: 0.03, restZ: -0.106 },
    jawX: { open: 0.05, closed: 0.0048, speed: 0.12 },
    lift: { min: 0, max: 0.10, speed: 0.09 },
    mass: 0.08,
  },
};
