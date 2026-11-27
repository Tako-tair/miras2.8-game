// Build-time GLB model for M01 Drone Survey (simplified from the building instructions).
import * as THREE from 'three';
import { Builder } from '../../../tools/models/lego-kit.mjs';
import { SPEC } from './spec.js';

export function buildModels() {
  const root = new THREE.Group(); root.name = 'm01';
  const main = new THREE.Group(); main.name = 'main'; root.add(main);
  const b = new Builder();
  b.blocks(SPEC.launcher, 'red', { studs: true });
  b.box(0.03, 0.012, 0.04, 'red', 0.096, 0.038, 0);
  b.blocks(SPEC.pilotPad, 'dbg');
  b.box(0.02, 0.012, 0.016, 'lbg', -0.13, 0.018, 0);
  // pilot minifigure
  b.box(0.012, 0.012, 0.008, 'white', -0.13, 0.03, 0.0); b.cylinder(0.005, 0.009, 'yellow', -0.13, 0.042, 0, 'y', 10);
  b.cylinder(0.0055, 0.004, 'white', -0.13, 0.048, 0, 'y', 10);
  b.cylinder(0.0035, 0.01, 'tan', -0.115, 0.03, 0, 'x', 8);
  b.blocks(SPEC.rails, 'black');
  b.box(0.012, 0.012, 0.05, 'lbg', -0.06, 0.19, 0);
  main.add(b.build('static_rig'));

  const d = new Builder();
  d.blocks(SPEC.drone.boxes, 'white');
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    d.cylinder(0.008, 0.002, 'black', x * 0.014, 0.008, z * 0.014, 'y', 12);
    d.box(0.016, 0.0008, 0.002, 'lbg', x * 0.014, 0.0095, z * 0.014);
  }
  d.box(0.01, 0.008, 0.01, 'transBlue', 0, -0.009, 0);
  const drone = d.build('drone'); drone.position.fromArray(SPEC.drone.start); main.add(drone);

  const l = new Builder();
  l.blocks(SPEC.lever.boxes, 'yellow');
  const lever = l.build('lever'); lever.position.fromArray(SPEC.lever.pivot); main.add(lever);

  const lid = new THREE.Group(); lid.name = 'lidar'; root.add(lid);
  const lb = new Builder();
  lb.blocks(SPEC.lidarBase, 'dbg');
  lb.cylinder(0.0024, 0.086, 'tan', 0, 0.014, 0, 'z', 8);
  lid.add(lb.build('static_lidar'));
  const m = new Builder();
  m.blocks(SPEC.map.boxes.slice(0, 1), 'lbg');
  m.box(0.05, 0.002, 0.058, 'brightGreen', 0.036, 0.0065, 0);
  m.plate(2, 2, 'green', 0.024, 0.006, 0.008);
  m.blocks(SPEC.map.boxes.slice(1), 'red');
  m.box(0.05, 0.002, 0.058, 'darkGreen', 0.036, -0.0005, 0);  // underside print
  const map = m.build('map'); map.position.fromArray(SPEC.map.pivot); lid.add(map);
  return { m01: root };
}
