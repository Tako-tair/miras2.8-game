// Build-time GLB model for M10 Fragile Microhabitats.
import * as THREE from 'three';
import { Builder } from '../../../tools/models/lego-kit.mjs';
import { SPEC } from './spec.js';

export function buildModels() {
  const root = new THREE.Group(); root.name = 'm10';
  // spider habitat
  const sp = new THREE.Group(); sp.name = 'spider_place'; root.add(sp);
  const s = new Builder();
  s.blocks(SPEC.spider.boxes.slice(0, 1), 'green', { studs: true });
  s.box(0.056, 0.072, 0.006, 'white', 0, 0.044, 0);
  s.box(0.046, 0.06, 0.007, 'black', 0, 0.044, 0);             // web opening
  for (let i = 0; i < 4; i++) s.box(0.046, 0.0012, 0.008, 'lbg', 0, 0.02 + i * 0.016, 0);
  for (let i = 0; i < 3; i++) s.box(0.0012, 0.06, 0.008, 'lbg', -0.015 + i * 0.015, 0.044, 0);
  s.box(0.006, 0.09, 0.008, 'brown', -0.028, 0.05, 0);
  s.box(0.04, 0.006, 0.008, 'brown', -0.012, 0.094, 0);
  s.blocks(SPEC.spider.boxes.slice(2), 'brown');
  s.sphere(0.006, 'black', 0.004, 0.05, 0.005, 8, 6);
  for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) s.box(0.012, 0.0012, 0.0012, 'black', 0.004 + sx * 0.008, 0.044 + i * 0.004, 0.006);
  const spider = s.build('spider'); sp.add(spider);
  // snail habitat
  const sn = new THREE.Group(); sn.name = 'snail_place'; root.add(sn);
  const n = new Builder();
  n.blocks(SPEC.snail.boxes.slice(0, 1), 'dbg', { studs: true });
  n.blocks(SPEC.snail.boxes.slice(1, 2), 'lime');
  n.sphere(0.012, 'yellow', 0.03, 0.072, 0, 12, 8);
  n.cylinder(0.006, 0.026, 'orange', 0.03, 0.062, 0.0, 'x', 10);
  n.sphere(0.003, 'black', 0.044, 0.068, 0, 6, 4);
  const snail = n.build('snail'); sn.add(snail);
  return { m10: root };
}
