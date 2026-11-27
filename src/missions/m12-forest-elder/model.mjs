// Build-time GLB model for M12 Forest Elder (simplified from the rulebook photo).
import * as THREE from 'three';
import { Builder } from '../../../tools/models/lego-kit.mjs';
import { SPEC } from './spec.js';

export function buildModels() {
  const root = new THREE.Group(); root.name = 'm12';
  const main = new THREE.Group(); main.name = 'main'; root.add(main);
  const b = new Builder();
  b.blocks(SPEC.base, 'green', { studs: true });
  b.blocks(SPEC.trunk.slice(0, 1), 'tan');
  b.blocks(SPEC.trunk.slice(1), 'tan');
  for (const [x, y, z] of [[0.0, 0.19, -0.02], [0.03, 0.2, 0.01], [-0.02, 0.18, -0.05]]) b.plate(4, 3, 'brightGreen', x, y, z);
  b.blocks(SPEC.post, 'lbg');
  b.box(0.02, 0.004, 0.02, 'lbg', SPEC.post[0].c[0], 0.002, SPEC.post[0].c[2]);
  b.box(0.012, 0.012, 0.012, 'black', SPEC.cane.pivot[0], 0.016, SPEC.cane.pivot[2]);   // cane hinge
  main.add(b.build('static_tree'));
  const c = new Builder();
  c.blocks(SPEC.cane.boxes, 'brown');
  c.sphere(0.006, 'darkTan', 0, 0, 0.1, 8, 6);
  const cane = c.build('cane'); cane.position.fromArray(SPEC.cane.pivot); main.add(cane);
  const t = new Builder();
  t.blocks(SPEC.tie.boxes.slice(0, 4), 'red');
  t.blocks(SPEC.tie.boxes.slice(4), 'tan');
  const tie = t.build('tie'); tie.position.fromArray(SPEC.tie.pos); main.add(tie);
  return { m12: root };
}
