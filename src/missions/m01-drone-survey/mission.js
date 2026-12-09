// M01 Drone Survey — official scoring (RGR 2026), No Equipment Constraint:
//   Drone is no longer touching the mat: 20
//   Bonus: and the LiDAR map is completely flipped over, with the scan marker
//   at least partly in the survey area: +10
// Mechanism (simplified): pushing the yellow launch lever south releases the cable
// winch that pulls the drone up its rails. The LiDAR map is hinged next to the
// survey area: lift its free edge (lifter) and tip it over the hinge.
import { SPEC } from './spec.js';
import { MISSION_POSES, AREAS } from '../../field/layout.js';
import { pointInRect } from '../kit.js';

export default {
  id: 'm01',
  number: 1,
  model: 'm01',
  noEquipmentConstraint: true,
  maxPoints: 30,
  placements: { main: MISSION_POSES.m01, lidar: MISSION_POSES.m01lidar },
  footprints: [{ placement: 'main', ...SPEC.footprint }, { placement: 'lidar', w: 0.08, d: 0.06, x: 0.03 }],
  focus: MISSION_POSES.m01,

  build(kit, kits) {
    const rig = kit.fixed([...SPEC.launcher, ...SPEC.pilotPad, ...SPEC.rails], { name: 'rig' });
    const D = SPEC.drone, L = SPEC.lever, M = SPEC.map;
    const drone = kit.dynamic('drone', { boxes: D.boxes, mass: D.mass, friction: 0.4, pos: D.start });
    const slide = kit.prismatic(rig, drone, D.start, D.axis, { limits: [0, D.travel] });
    const lever = kit.dynamic('lever', { boxes: L.boxes, mass: L.mass, friction: 0.4, pos: L.pivot });
    const leverHinge = kit.revolute(rig, lever, L.pivot, [1, 0, 0], { limits: L.limits, spring: { target: 0, stiffness: L.spring[0], damping: L.spring[1] } });

    const lk = kits.lidar;
    const lbase = lk.fixed(SPEC.lidarBase, { name: 'lidarBase' });
    const map = lk.dynamic('map', { boxes: M.boxes, mass: M.mass, friction: 0.5, pos: M.pivot, angularDamping: 0.3 });
    const mapHinge = lk.revolute(lbase, map, M.pivot, [0, 0, 1], { limits: M.limits, friction: 0.0005 });
    let launched = false, autoFlip = false;

    const markerInArea = () => {
      const p = lk.point(map, M.marker);
      const a = AREAS.survey;
      const half = a.size / 2 + M.markerR;
      return pointInRect(p.x, p.z, { x: a.x, z: a.z, w: half * 2, d: half * 2, ry: a.ry });
    };
    return {
      update() {
        if (kit.easy && !autoFlip && mapHinge.angle() > 0.85) {
          autoFlip = true;                     // easy mode: the map finishes the flip by itself
          mapHinge.drive(M.limits[1], 0.06, 0.012);
          map.wakeUp();
        }
        if (!launched && leverHinge.angle() > L.trigger) {
          launched = true;
          slide.drive(D.travel, D.lift[0], D.lift[1]);
        }
      },
      state() { return { launched, slide: slide.position(), map: mapHinge.angle(), marker: markerInArea(), droneOnMat: kit.touchingMat(drone) }; },
      score() {
        const up = !kit.touchingMat(drone);
        return [
          { id: 'drone', points: 20, done: up },
          { id: 'map', points: 10, done: up && mapHinge.angle() > M.flippedAngle && markerInArea(), bonus: true },
        ];
      },
    };
  },
};
