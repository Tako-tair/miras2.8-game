// Build-time GLB model for M05 Reaching Roots (simplified from the rulebook photo).
import * as THREE from 'three';
import { Builder } from '../../../tools/models/lego-kit.mjs';
import { SPEC } from './spec.js';

export function buildModels() {
  const root = new THREE.Group(); root.name = 'm05';
  const main = new THREE.Group(); main.name = 'main'; root.add(main);
  const b = new Builder();
  b.blocks(SPEC.frame.slice(0, 1), 'lbg', { studs: true });
  b.blocks(SPEC.frame.slice(1), 'dbg');
  b.box(0.07, 0.004, 0.004, 'black', 0, SPEC.root.pivot[1], SPEC.root.pivot[2]); // axle
  b.cone(0.012, 0.04, 'brown', -0.018, 0.035, -0.03); b.cone(0.01, 0.03, 'brown', 0.02, 0.035, -0.028);
  b.plate(2, 2, 'green', 0.0, 0.035, -0.026);
  main.add(b.build('static_frame'));

  const r = new Builder();
  const L = SPEC.root.lean;
  r.push(0, 0, 0, 0, L);
  r.box(0.022, 0.13, 0.01, 'brown', 0, 0.065, 0);
  r.box(0.018, 0.02, 0.012, 'green', 0, 0.03, 0);
  r.box(0.014, 0.012, 0.03, 'brown', 0, 0.13, -0.012);              // curled root tip
  r.cone(0.007, 0.02, 'tan', 0, 0.125, -0.03);
  for (const y of [0.05, 0.095]) r.cylinder(0.004, 0.03, 'red', 0, y, 0.006, 'x', 8);  // red pins
  r.pop();
  const rootPart = r.build('root'); rootPart.position.fromArray(SPEC.root.pivot); main.add(rootPart);
  return { m05: root };
}
