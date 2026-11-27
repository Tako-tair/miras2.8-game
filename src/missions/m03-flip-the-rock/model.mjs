// Build-time GLB model for M03 Flip the Rock (simplified from the rulebook photo).
import * as THREE from 'three';
import { Builder } from '../../../tools/models/lego-kit.mjs';
import { SPEC } from './spec.js';

export function buildModels() {
  const root = new THREE.Group(); root.name = 'm03';
  const main = new THREE.Group(); main.name = 'main'; root.add(main);

  const b = new Builder();
  b.box(0.124, 0.008, 0.12, 'lime', -0.004, 0.004, 0);
  b.beam(15, 'dbg', -0.004, 0.015, -0.056); b.beam(15, 'dbg', -0.004, 0.015, 0.056);
  b.with(-0.062, 0.015, 0, Math.PI / 2, (x) => x.beam(13, 'dbg'));
  b.with(0.054, 0.015, 0, Math.PI / 2, (x) => x.beam(13, 'dbg'));
  for (const z of [-0.066, 0.066]) b.box(0.01, 0.02, 0.006, 'black', 0.064, 0.01, z); // lever axle supports
  b.box(0.01, 0.012, 0.1, 'black', -0.066, 0.022, 0);       // rock hinge
  b.box(0.012, 0.01, 0.01, 'red', 0.04, 0.03, 0.045);       // gear housing
  main.add(b.build('static_base'));

  const r = new Builder();
  r.box(0.1, 0.03, 0.1, 'dbg', 0, -0.005, 0);
  r.box(0.086, 0.012, 0.086, 'lbg', 0, 0.016, 0);
  r.brick(4, 4, 1, 'dbg', -0.012, 0.022, 0.01);
  r.plate(2, 3, 'brightGreen', 0.022, 0.022, -0.02);
  r.plate(3, 2, 'green', -0.02, 0.022, -0.028);
  r.round(1, 3, 'darkGreen', 0.01, 0.025, 0.026);
  r.cone(0.008, 0.014, 'lime', 0.028, 0.0252, 0.02);
  r.sphere(0.004, 'red', 0.03, 0.03, -0.012);
  // underside: creatures revealed when the rock is flipped
  r.box(0.02, 0.004, 0.008, 'orange', 0.01, -0.022, 0.01);
  r.box(0.012, 0.004, 0.012, 'magenta', -0.02, -0.022, -0.015);
  r.sphere(0.005, 'glowGreen', 0.02, -0.022, -0.02);
  const rock = r.build('rock'); rock.position.fromArray(SPEC.rock.rest); main.add(rock);

  const l = new Builder();
  for (const z of [-0.058, 0.058]) {
    l.with(0, 0, z, 0, (x) => x.beam(15, 'red'), 0, Math.PI / 2);
    l.sphere(0.006, 'red', 0, 0.061, z);
  }
  const lever = l.build('lever'); lever.position.fromArray(SPEC.lever.rest); main.add(lever);

  const f = new Builder();
  f.cylinder(0.0024, 0.08, 'lbg', 0, 0, 0, 'y', 8);
  f.box(0.003, 0.02, 0.026, 'transBlue', 0, 0.028, -0.014);
  f.sphere(0.004, 'glowCyan', 0, 0.042, 0);
  f.box(0.01, 0.006, 0.01, 'black', 0, -0.036, 0);
  const flag = f.build('flag'); flag.position.fromArray(SPEC.flag.rest); main.add(flag);
  return { m03: root };
}
