// Build-time GLB model for M14 Seeds of Renewal (replantation station).
import * as THREE from 'three';
import { Builder } from '../../../tools/models/lego-kit.mjs';
import { SPEC } from './spec.js';

export function buildModels() {
  const root = new THREE.Group(); root.name = 'm14';
  const main = new THREE.Group(); main.name = 'main'; root.add(main);
  const b = new Builder();
  b.blocks(SPEC.walls.slice(0, 4), 'dbg');
  b.blocks(SPEC.walls.slice(4, 5), 'brown');
  b.blocks(SPEC.walls.slice(5), 'brown');
  for (const x of [-0.045, 0.045]) for (const z of [-0.035, 0.035]) b.box(0.008, 0.05, 0.008, 'black', x, 0.025, z);
  for (let i = 0; i < 5; i++) b.cone(0.004, 0.01, 'green', -0.03 + i * 0.015, 0.012, 0);
  b.beam(13, 'green', 0, 0.034, 0.035);
  main.add(b.build('static_station'));
  return { m14: root };
}
