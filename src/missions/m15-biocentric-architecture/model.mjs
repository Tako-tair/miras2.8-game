// Build-time GLB model for M15 Biocentric Architecture (simplified from the rulebook photo).
import * as THREE from 'three';
import { Builder } from '../../../tools/models/lego-kit.mjs';
import { SPEC } from './spec.js';

export function buildModels() {
  const root = new THREE.Group(); root.name = 'm15';
  const main = new THREE.Group(); main.name = 'main'; root.add(main);
  const b = new Builder();
  b.blocks(SPEC.building, 'tan');
  b.box(0.092, 0.004, 0.082, 'lime', 0, 0.002, 0);
  for (const x of [-0.045, 0.045]) for (const z of [-0.04, 0.04]) b.box(0.006, 0.092, 0.006, 'black', x, 0.046, z);
  b.box(0.03, 0.03, 0.004, 'transBlue', -0.022, 0.065, 0.041);   // windows
  b.box(0.03, 0.03, 0.004, 'transBlue', 0.022, 0.065, -0.041);
  b.box(0.05, 0.002, 0.05, 'dbg', -0.012, 0.091, -0.01);           // roof garden frame
  for (let i = 0; i < 4; i++) b.plate(1, 2, i % 2 ? 'brightGreen' : 'green', -0.03 + i * 0.012, 0.09, -0.025);
  b.box(0.05, 0.03, 0.002, 'darkGreen', 0, 0.02, 0.0405);          // compost chamber behind the hatch
  main.add(b.build('static_building'));
  const s = new Builder();
  s.blocks(SPEC.skylight.boxes, 'red');
  s.box(0.05, 0.002, 0.04, 'transBlue', 0, 0.004, 0);
  const sky = s.build('skylight'); sky.position.fromArray(SPEC.skylight.pos); main.add(sky);
  const h = new Builder();
  h.blocks(SPEC.hatch.boxes, 'brown');
  h.box(0.01, 0.004, 0.004, 'yellow', 0, 0.036, 0.004);
  const hatch = h.build('hatch'); hatch.position.fromArray(SPEC.hatch.pivot); main.add(hatch);
  const c = new Builder();
  c.blocks(SPEC.canopy.boxes, 'brightGreen');
  c.plate(2, 4, 'green', -0.022, 0.006, 0);
  c.sphere(0.006, 'glowYellow', -0.03, 0.012, 0.01, 8, 6);
  const canopy = c.build('canopy'); canopy.position.fromArray(SPEC.canopy.pivot); main.add(canopy);
  const l = new Builder();
  l.blocks(SPEC.lever.boxes, 'red');
  const lever = l.build('lever'); lever.position.fromArray(SPEC.lever.pivot); main.add(lever);
  return { m15: root };
}
