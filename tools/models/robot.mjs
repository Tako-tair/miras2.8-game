// Standard SPIKE Prime drive base for team Miras Robotics (replaceable placeholder model).
import * as THREE from 'three';
import { Builder, anchor, S } from './lego-kit.mjs';
import { ROBOT, ATTACHMENTS } from '../../src/robot/robot-spec.js';

const HALF_PI = Math.PI / 2;

function mediumMotor(b, x, y, z) {
  // SPIKE Prime medium angular motor, axle pointing forward (-z)
  b.box(0.032, 0.024, 0.04, 'white', x, y, z);
  b.cylinder(0.009, 0.004, 'azure', x, y, z - 0.022, 'z', 14);
  b.box(0.012, 0.006, 0.006, 'black', x, y + 0.012, z + 0.016);
}

export function buildRobot() {
  const root = new THREE.Group();
  root.name = 'robot';
  const b = new Builder();
  const { track, wheelRadius: R, wheelWidth: W } = ROBOT;

  // --- drive motors (SPIKE Prime large angular motors) ---
  for (const s of [-1, 1]) {
    b.box(0.024, 0.032, 0.056, 'white', s * 0.041, 0.034, 0.006);
    b.cylinder(0.012, 0.004, 'azure', s * 0.0545, R, 0, 'x', 16);
    b.box(0.004, 0.012, 0.03, 'lbg', s * 0.0285, 0.034, 0.006);
    b.box(0.01, 0.006, 0.006, 'black', s * 0.041, 0.051, 0.03); // cable port
  }
  // --- frame: Technic beams ---
  b.with(-0.024, 0.044, 0.014, HALF_PI, (bb) => bb.beam(13, 'black'));
  b.with(0.024, 0.044, 0.014, HALF_PI, (bb) => bb.beam(13, 'black'));
  b.beam(15, 'lbg', 0, 0.026, -0.062);
  b.beam(15, 'lbg', 0, 0.026, 0.09);
  b.with(0, 0.034, -0.0665, 0, (bb) => bb.beam(13, 'black', 0, 0, 0));
  // --- SPIKE Prime Hub (88 x 56 x 32 mm), lying flat ---
  const hy = 0.067, hz = 0.016;
  b.box(0.056, 0.03, 0.088, 'white', 0, hy, hz);
  b.box(0.058, 0.006, 0.09, 'lbg', 0, hy - 0.012, hz);
  b.box(0.034, 0.0015, 0.034, 'black', 0, hy + 0.0155, hz - 0.016);   // light matrix
  const smile = ['01010', '01010', '00000', '10001', '01110'];
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
    if (smile[r][c] === '1') b.box(0.005, 0.001, 0.005, 'glowYellow', (c - 2) * 0.0064, hy + 0.0165, hz - 0.016 + (r - 2) * 0.0064);
  }
  b.cylinder(0.006, 0.002, 'lbg', 0, hy + 0.016, hz + 0.022, 'y', 14);      // centre button
  b.box(0.012, 0.0015, 0.006, 'black', 0.016, hy + 0.0155, hz + 0.036);   // speaker grill
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
    b.box(0.002, 0.008, 0.012, 'black', s * 0.0285, hy + 0.002, hz - 0.024 + i * 0.024); // ports A-F
  }
  // --- caster ---
  b.sphere(ROBOT.caster.r, 'lbg', 0, ROBOT.caster.r, ROBOT.caster.z, 12, 8);
  b.box(0.024, 0.012, 0.024, 'black', 0, 0.023, ROBOT.caster.z);
  // --- colour sensor (front, facing down) ---
  b.box(0.024, 0.018, 0.024, 'white', 0, 0.022, -0.046);
  b.box(0.018, 0.002, 0.018, 'black', 0, 0.0125, -0.046);
  // --- Miras Robotics team plate (rear, club colours: LEGO blue + yellow) ---
  b.plate(8, 2, 'blue', 0, 0.033, 0.096);
  b.tile(4, 1, 'glowYellow', 0, 0.0362, 0.093);
  // the round club-logo badge on its mast is added at runtime (src/robot/team-badge.js)
  root.add(b.build('chassis', { part: 'chassis' }));

  // --- wheels (separate nodes, rotate about local x) ---
  for (const [name, s] of [['wheel_L', -1], ['wheel_R', 1]]) {
    const w = new Builder();
    w.wheel(R, W, 'black', 'lbg', 0, 0, 0);
    const node = w.build(name, { part: 'wheel' });
    node.position.set(s * track / 2, R, 0);
    root.add(node);
  }
  root.add(anchor('mount', 0, 0.03, ROBOT.mountZ));
  return root;
}

// ---------------------------------------------------------------- attachments
export function buildPusher() {
  const spec = ATTACHMENTS.pusher;
  const root = new THREE.Group(); root.name = 'attachment_pusher';
  const b = new Builder();
  mediumMotor(b, 0, 0.096, -0.044);
  for (const s of [-1, 1]) b.with(s * 0.04, 0.034, -0.073, HALF_PI, (bb) => bb.beam(3, 'black'));
  root.add(b.build('base'));

  const p = new Builder();
  for (let i = 0; i < 6; i++) p.beam(19, 'yellow', 0, -0.01875 + i * 0.0075, 0);
  for (const s of [-1, 1]) {
    p.with(s * 0.04, 0, 0.026, HALF_PI, (bb) => bb.beam(7, 'black'));
    p.with(s * 0.072, 0, -0.002, 0, (bb) => bb.beam(6, 'lbg'), 0, HALF_PI);
  }
  const plate = p.build('plate', { part: 'plate' });
  plate.position.fromArray(spec.plate.rest);
  root.add(plate);
  return root;
}

export function buildLifter() {
  const spec = ATTACHMENTS.lifter;
  const root = new THREE.Group(); root.name = 'attachment_lifter';
  const b = new Builder();
  // mast: two vertical beams + top cross beam + motor
  for (const s of [-1, 1]) b.with(s * 0.058, 0.075, -0.071, 0, (bb) => bb.beam(17, 'dbg'), 0, HALF_PI);
  b.beam(15, 'dbg', 0, 0.141, -0.071);
  mediumMotor(b, 0, 0.096, -0.044);
  b.cylinder(0.0024, 0.13, 'black', 0, 0.075, -0.071, 'y', 8); // lead screw
  root.add(b.build('base'));

  const f = new Builder();
  const { back, tines } = spec.fork;
  for (let i = 0; i < 6; i++) f.beam(13, 'orange', 0, 0.006 + i * 0.0078, back.c[2] - 0.0005);
  for (const t of tines) {
    f.with(t.c[0], t.c[1] - 0.003, t.c[2], 0, (bb) => bb.tile(2, 10, 'orange'));
  }
  const fork = f.build('fork', { part: 'fork' });
  fork.position.fromArray(spec.fork.rest);
  root.add(fork);
  return root;
}

export function buildGripper() {
  const spec = ATTACHMENTS.gripper;
  const root = new THREE.Group(); root.name = 'attachment_gripper';
  const b = new Builder();
  for (const s of [-1, 1]) b.with(s * 0.058, 0.075, -0.071, 0, (bb) => bb.beam(17, 'dbg'), 0, HALF_PI);
  b.beam(15, 'dbg', 0, 0.141, -0.071);
  mediumMotor(b, 0, 0.096, -0.044);
  root.add(b.build('base'));

  const a = new Builder();
  a.beam(15, 'black', 0, 0, 0);
  a.box(0.03, 0.012, 0.016, 'white', 0, 0.01, 0.004);  // small motor housing for jaws
  a.cylinder(0.006, 0.004, 'azure', 0, 0.01, -0.006, 'z', 12);
  const arm = a.build('arm', { part: 'arm' });
  arm.position.fromArray(spec.arm.rest);
  root.add(arm);

  for (const [name, s] of [['jaw_L', -1], ['jaw_R', 1]]) {
    const j = new Builder();
    for (let i = 0; i < 4; i++) j.with(0, -0.0117 + i * 0.0078, 0, HALF_PI, (bb) => bb.beam(7, 'darkAzure'));
    j.box(0.004, 0.034, 0.004, 'black', -s * 0.004, 0, 0.026 - 0.002); // rubber pad edge
    j.box(0.004, 0.03, 0.044, 'black', -s * 0.0045, 0, -0.002);         // rubber grip pad
    const jaw = j.build(name, { part: 'jaw' });
    jaw.position.set(s * spec.jawX.open, spec.jaw.restY, spec.jaw.restZ);
    root.add(jaw);
  }
  return root;
}
