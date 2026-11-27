// Build-time GLB model for M13 Keystone Species (dock model + keystone creature).
import * as THREE from 'three';
import { Builder } from '../../../tools/models/lego-kit.mjs';
import { SPEC } from './spec.js';

export function buildModels() {
  const root = new THREE.Group(); root.name = 'm13';
  const main = new THREE.Group(); main.name = 'main'; root.add(main);
  const b = new Builder();
  b.blocks(SPEC.frame.slice(0, 1), 'dbg');
  b.blocks(SPEC.frame.slice(1, 2), 'black', { studs: true, studColor: 'green' });
  b.blocks(SPEC.frame.slice(2), 'dbg');
  b.beam(13, 'green', 0, 0.05, -0.04); b.beam(13, 'green', 0, 0.012, 0.042);
  main.add(b.build('static_frame'));
  const t = new Builder();
  t.blocks(SPEC.trees.boxes.slice(0, 1), 'brown');
  for (const x of [-0.018, 0.018]) {
    t.box(0.006, 0.006, 0.044, 'brown', x, 0.004, -0.026);
    t.plate(2, 2, 'brightGreen', x, 0.008, -0.046);
    t.sphere(0.008, 'green', x, 0.006, -0.05, 8, 6);
  }
  const trees = t.build('trees'); trees.position.fromArray(SPEC.trees.pivot); main.add(trees);
  const l = new Builder();
  l.blocks(SPEC.lever.boxes, 'yellow');
  const lever = l.build('lever'); lever.position.fromArray(SPEC.lever.pivot); main.add(lever);

  // keystone species (team-built creature from bag 20) — separate placement in home
  const kp = new THREE.Group(); kp.name = 'keystone_place'; root.add(kp);
  const k = new Builder();
  k.blocks(SPEC.keystone.boxes.slice(0, 1), 'lime');
  k.box(0.034, 0.006, 0.01, 'magenta', 0, 0.006, 0.014);
  k.box(0.02, 0.01, 0.012, 'azure', 0, 0.02, -0.016);
  k.sphere(0.003, 'black', -0.005, 0.024, -0.023, 6, 4); k.sphere(0.003, 'black', 0.005, 0.024, -0.023, 6, 4);
  k.cone(0.004, 0.012, 'orange', 0, 0.022, 0.018);
  k.blocks(SPEC.keystone.boxes.slice(1), 'yellow');
  kp.add(k.build('keystone'));
  return { m13: root };
}
