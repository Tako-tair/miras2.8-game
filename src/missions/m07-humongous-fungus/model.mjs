// Build-time GLB model for M07 Humongous Fungus (simplified from the rulebook photo).
import * as THREE from 'three';
import { Builder } from '../../../tools/models/lego-kit.mjs';
import { SPEC } from './spec.js';

export function buildModels() {
  const root = new THREE.Group(); root.name = 'm07';
  const main = new THREE.Group(); main.name = 'main'; root.add(main);
  const b = new Builder();
  b.blocks(SPEC.base.slice(0, 1), 'brightGreen', { studs: true });
  b.blocks(SPEC.base.slice(1), 'tan');
  b.cylinder(0.006, 0.05, 'darkTan', -0.02, 0.025, -0.05, 'y', 10);
  b.sphere(0.018, 'orange', -0.02, 0.055, -0.05, 12, 8);
  b.cylinder(0.005, 0.035, 'darkTan', 0.02, 0.0175, -0.052, 'y', 10);
  b.sphere(0.013, 'brown', 0.02, 0.04, -0.052, 12, 8);
  main.add(b.build('static_base'));
  const m = new Builder();
  m.blocks(SPEC.mycelium.boxes, 'white');
  for (let i = 0; i < 5; i++) m.box(0.022, 0.002, 0.004, 'white', 0, 0.009, -0.05 + i * 0.022);
  m.sphere(0.008, 'red', 0, 0, 0.062, 10, 8);
  m.sphere(0.005, 'glowGreen', 0, 0.01, -0.055, 8, 6);
  const myc = m.build('mycelium'); myc.position.fromArray(SPEC.mycelium.pos); main.add(myc);
  return { m07: root };
}
