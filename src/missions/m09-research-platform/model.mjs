// Build-time GLB model for M09 Research Platform (tree; simplified from the rulebook photo).
import * as THREE from 'three';
import { Builder } from '../../../tools/models/lego-kit.mjs';
import { SPEC } from './spec.js';

export function buildModels() {
  const root = new THREE.Group(); root.name = 'm09';
  const main = new THREE.Group(); main.name = 'main'; root.add(main);
  const b = new Builder();
  b.blocks(SPEC.tree.slice(0, 1), 'brown', { studs: true });
  b.blocks(SPEC.tree.slice(1, 2), 'brown');
  for (let i = 0; i < 6; i++) b.box(0.058, 0.004, 0.058, 'darkTan', 0, 0.03 + i * 0.03, -0.025);
  // canopy: clusters of leaves
  const leaves = [[-0.05, 0.21, -0.02], [0.04, 0.22, -0.05], [0, 0.24, 0], [0.06, 0.205, 0.0], [-0.03, 0.235, -0.06], [0.02, 0.2, 0.03]];
  for (const [x, y, z] of leaves) { b.plate(4, 4, 'brightGreen', x, y, z); b.plate(2, 2, 'green', x + 0.01, y + 0.0032, z + 0.004); }
  b.blocks(SPEC.tree.slice(3), 'lbg');
  b.sphere(0.006, 'red', -0.04, 0.235, 0.03, 8, 6); b.sphere(0.006, 'yellow', 0.05, 0.228, -0.04, 8, 6);
  // researchers on the platform are added to the platform part; a guide minifig on the roots
  b.cylinder(0.0055, 0.022, 'darkGreen', 0.035, 0.023, 0.012, 'y', 10); b.cylinder(0.005, 0.009, 'yellow', 0.035, 0.039, 0.012, 'y', 10);
  main.add(b.build('static_tree'));

  const p = new Builder();
  p.blocks(SPEC.platform.boxes.slice(0, 1), 'tan', { studs: true });
  p.blocks(SPEC.platform.boxes.slice(1), 'darkTan');
  for (const [x, c] of [[-0.012, 'orange'], [0.012, 'white']]) {
    p.box(0.012, 0.012, 0.008, c, x, 0.012, 0.004); p.cylinder(0.005, 0.009, 'yellow', x, 0.0225, 0.004, 'y', 10);
  }
  const plat = p.build('platform'); plat.position.fromArray(SPEC.platform.pos); main.add(plat);

  for (const [name, spec, color] of [['lever', SPEC.lever, 'red'], ['trigger', SPEC.trigger, 'yellow']]) {
    const l = new Builder();
    l.blocks(spec.boxes, color);
    const node = l.build(name); node.position.fromArray(spec.pivot); main.add(node);
  }
  const c = new Builder();
  c.blocks(SPEC.camera.boxes.slice(0, 1), 'dbg');
  c.blocks(SPEC.camera.boxes.slice(1), 'darkGreen');
  c.cylinder(0.004, 0.004, 'black', 0, 0.064, -0.015, 'z', 10);
  const cam = c.build('camera'); cam.position.fromArray(SPEC.camera.pivot); main.add(cam);

  const s = new Builder();
  s.sphere(SPEC.seed.r, 'red', 0, 0, 0, 10, 8);
  s.cone(0.003, 0.008, 'brown', 0, SPEC.seed.r - 0.002, 0, 6);
  const seed = s.build('seed'); seed.position.fromArray(SPEC.seed.pos); main.add(seed);
  return { m09: root };
}
