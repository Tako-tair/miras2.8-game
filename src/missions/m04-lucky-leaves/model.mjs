// Build-time GLB model for M04 Lucky Leaves (simplified from the rulebook photo).
import * as THREE from 'three';
import { Builder } from '../../../tools/models/lego-kit.mjs';
import { SPEC } from './spec.js';

function loop(b, c, color) {
  // string loop drawn as a thin arch around the collider post
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * Math.PI;
    b.sphere(0.0016, color, c[0] + Math.cos(a) * 0.006, c[1] - 0.02 + 0.004 + Math.sin(a) * 0.04, c[2], 6, 4);
  }
}

export function buildModels() {
  const root = new THREE.Group(); root.name = 'm04';
  const main = new THREE.Group(); main.name = 'main'; root.add(main);
  const b = new Builder();
  b.blocks(SPEC.nest.slice(0, 1), 'green', { studs: true });
  b.blocks(SPEC.nest.slice(1), 'darkGreen');
  main.add(b.build('static_nest'));

  const k = new Builder();
  k.blocks(SPEC.katydid.boxes.slice(0, 1), 'brightGreen');
  k.box(0.024, 0.002, 0.05, 'lime', 0, 0.009, 0.002);
  k.box(0.004, 0.004, 0.03, 'green', -0.008, 0.012, -0.03);
  k.box(0.004, 0.004, 0.03, 'green', 0.008, 0.012, -0.03);
  k.sphere(0.003, 'black', -0.005, 0.006, -0.03, 6, 4); k.sphere(0.003, 'black', 0.005, 0.006, -0.03, 6, 4);
  loop(k, SPEC.katydid.boxes[1].c, 'darkTan');
  const katydid = k.build('katydid'); katydid.position.fromArray(SPEC.katydid.pos); main.add(katydid);

  for (const leaf of SPEC.leaves) {
    const l = new Builder();
    l.blocks(leaf.boxes.slice(0, 1), 'green');
    const [h] = leaf.boxes;
    l.box(h.hx * 1.6, 0.0015, 0.003, 'lime', 0, 0.0035, 0);
    loop(l, leaf.boxes[1].c, 'darkTan');
    const node = l.build(leaf.name); node.position.fromArray(leaf.pos); main.add(node);
  }
  return { m04: root };
}
