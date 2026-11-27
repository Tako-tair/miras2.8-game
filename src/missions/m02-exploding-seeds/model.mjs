// Build-time GLB model for M02 Exploding Seeds (simplified from the rulebook photo).
import * as THREE from 'three';
import { Builder } from '../../../tools/models/lego-kit.mjs';
import { SPEC } from './spec.js';

export function buildModels() {
  const root = new THREE.Group(); root.name = 'm02';
  const main = new THREE.Group(); main.name = 'main'; root.add(main);
  const b = new Builder();
  b.blocks(SPEC.base, 'lbg');
  b.beam(11, 'dbg', 0, 0.026, -0.036); b.beam(11, 'dbg', 0, 0.026, 0.036);
  b.blocks(SPEC.stalk.slice(0, 1), 'lime');
  b.blocks(SPEC.stalk.slice(1), 'brightGreen');
  // curved green tubes (decorative arch)
  for (let i = 0; i < 14; i++) {
    const a = (i / 13) * Math.PI;
    b.sphere(0.0045, 'green', Math.cos(a) * 0.07, 0.15 + Math.sin(a) * 0.06, -0.012, 8, 6);
  }
  b.box(0.012, 0.03, 0.004, 'yellow', 0.01, 0.2, -0.01);
  b.sphere(0.006, 'magenta', 0.016, 0.18, -0.004, 8, 6);
  b.cone(0.01, 0.02, 'lime', -0.012, 0.18, -0.01);
  main.add(b.build('static_base'));

  for (const s of SPEC.seeds) {
    const sb = new Builder();
    sb.sphere(SPEC.seed.r, 'brown', 0, 0, 0, 12, 8);
    sb.cylinder(SPEC.seed.r * 0.9, 0.003, 'yellow', 0, -0.004, 0, 'y', 12);
    sb.cone(0.003, 0.008, 'darkTan', 0, SPEC.seed.r - 0.002, 0, 8);
    const seed = sb.build(s.name);
    seed.position.fromArray(s.pos);
    main.add(seed);
  }
  const l = new Builder();
  l.blocks(SPEC.lever.boxes, 'red');
  l.sphere(0.006, 'red', 0, 0.055, 0, 8, 6);
  const lever = l.build('lever'); lever.position.fromArray(SPEC.lever.pivot); main.add(lever);
  return { m02: root };
}
