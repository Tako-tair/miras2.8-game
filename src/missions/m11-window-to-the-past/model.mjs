// Build-time GLB model for M11 Window to the Past (simplified from the rulebook photo).
import * as THREE from 'three';
import { Builder } from '../../../tools/models/lego-kit.mjs';
import { SPEC } from './spec.js';

export function buildModels() {
  const root = new THREE.Group(); root.name = 'm11';
  const main = new THREE.Group(); main.name = 'main'; root.add(main);
  const b = new Builder();
  b.blocks(SPEC.trunk.slice(0, 1), 'brown');
  b.blocks(SPEC.trunk.slice(1), 'green', { studs: true });
  b.box(0.06, 0.055, 0.004, 'black', 0.006, 0.036, 0.0405);       // the window behind the cover
  b.box(0.012, 0.03, 0.004, 'tan', -0.008, 0.03, 0.0425);           // fossil roots
  b.box(0.03, 0.006, 0.004, 'tan', 0.012, 0.02, 0.0425);
  b.sphere(0.006, 'lbg', 0.02, 0.045, 0.042, 8, 6);
  // flowers and plants on top
  b.cylinder(0.002, 0.05, 'green', -0.015, 0.12, 0, 'y', 6);
  b.cylinder(0.002, 0.04, 'green', 0.02, 0.115, -0.01, 'y', 6);
  b.sphere(0.009, 'orange', -0.015, 0.148, 0, 10, 6);
  b.sphere(0.008, 'lavender', 0.02, 0.138, -0.01, 10, 6);
  b.sphere(0.006, 'pink', 0.005, 0.125, 0.015, 8, 6);
  b.cone(0.01, 0.025, 'brightGreen', -0.03, 0.096, 0.02);
  b.box(0.012, 0.012, 0.03, 'lbg', -0.056, 0.006, 0.062);          // lever axle block
  main.add(b.build('static_trunk'));

  const c = new Builder();
  c.blocks(SPEC.cover.boxes, 'red');
  for (let i = 0; i < 4; i++) c.box(0.066, 0.002, 0.007, 'red', 0, 0.01 + i * 0.016, 0);
  const cover = c.build('cover'); cover.position.fromArray(SPEC.cover.pivot); main.add(cover);

  const l = new Builder();
  l.blocks(SPEC.lever.boxes, 'tan');
  l.sphere(0.006, 'tan', 0, 0.054, 0, 8, 6);
  const lever = l.build('lever'); lever.position.fromArray(SPEC.lever.pivot); main.add(lever);
  return { m11: root };
}
