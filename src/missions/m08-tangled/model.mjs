// Build-time GLB model for M08 Tangled (branch and vine).
import * as THREE from 'three';
import { Builder } from '../../../tools/models/lego-kit.mjs';
import { SPEC } from './spec.js';

export function buildModels() {
  const root = new THREE.Group(); root.name = 'm08';
  const main = new THREE.Group(); main.name = 'main'; root.add(main);
  const b = new Builder();
  b.blocks(SPEC.branch, 'brown');
  b.plate(2, 3, 'brightGreen', 0.06, 0.114, -0.01);
  main.add(b.build('static_branch'));
  const v = new Builder();
  v.blocks(SPEC.vine.boxes.slice(0, 2), 'green');
  // the flexible vine tube: a wavy strand of beads
  for (let i = 0; i <= 18; i++) {
    const y = -i * 0.005;
    v.sphere(0.0042, i % 2 ? 'brightGreen' : 'green', Math.sin(i * 0.9) * 0.003, y, 0.008 + Math.cos(i * 0.7) * 0.002, 8, 6);
  }
  v.plate(1, 2, 'lime', 0, -0.09, 0.008);
  const vine = v.build('vine'); vine.position.fromArray(SPEC.vine.pos); main.add(vine);
  return { m08: root };
}
