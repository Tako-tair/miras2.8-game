// Build-time GLB model for M06 Leafcutter Frenzy (simplified from the rulebook photo).
import * as THREE from 'three';
import { Builder } from '../../../tools/models/lego-kit.mjs';
import { SPEC } from './spec.js';

export function buildModels() {
  const root = new THREE.Group(); root.name = 'm06';
  const main = new THREE.Group(); main.name = 'main'; root.add(main);
  const b = new Builder();
  b.blocks(SPEC.nest.slice(0, 1), 'tan');
  b.blocks(SPEC.nest.slice(1), 'darkTan');
  b.box(0.056, 0.002, 0.04, 'brown', 0, 0.041, 0);
  b.box(0.03, 0.025, 0.004, 'black', 0, 0.018, 0.0305);     // nest entrance
  b.cylinder(0.012, 0.006, 'lbg', 0.03, 0.02, 0.034, 'z', 14); // gear
  b.blocks(SPEC.track, 'lbg');
  b.box(0.04, 0.002, 0.1, 'dbg', 0, 0.001, 0.08);
  main.add(b.build('static_nest'));
  for (const f of SPEC.fragments) {
    const fb = new Builder();
    fb.blocks(SPEC.fragment.boxes, f.color);
    fb.cone(0.009, 0.008, f.color, 0, 0.016, 0, 8);
    const n = fb.build(f.name); n.position.fromArray(f.pos); main.add(n);
  }
  const a = new Builder();
  a.blocks(SPEC.ant.boxes, 'black');
  a.sphere(0.008, 'red', 0, 0.022, -0.006, 10, 8);
  a.sphere(0.006, 'red', 0, 0.02, 0.008, 10, 8);
  for (const s of [-1, 1]) a.box(0.004, 0.002, 0.012, 'red', s * 0.012, 0.012, 0);
  a.box(0.002, 0.012, 0.002, 'red', -0.004, 0.032, -0.012); a.box(0.002, 0.012, 0.002, 'red', 0.004, 0.032, -0.012);
  const ant = a.build('ant'); ant.position.fromArray(SPEC.ant.pos); main.add(ant);
  return { m06: root };
}
