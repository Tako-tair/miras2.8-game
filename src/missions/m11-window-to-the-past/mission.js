// M11 Window to the Past — official scoring (RGR 2026):
//   The root cover is down, touching the mat: 20
// Mechanism (simplified): the tan lever releases the latch of the root cover,
// which then swings down (south) onto the mat, opening the root window.
import { SPEC } from './spec.js';
import { MISSION_POSES } from '../../field/layout.js';

export default {
  id: 'm11',
  number: 11,
  model: 'm11',
  noEquipmentConstraint: false,
  maxPoints: 20,
  placements: { main: MISSION_POSES.m11 },
  footprints: [{ placement: 'main', ...SPEC.footprint }],
  focus: MISSION_POSES.m11,

  build(kit) {
    const trunk = kit.fixed(SPEC.trunk, { name: 'trunk' });
    const C = SPEC.cover, L = SPEC.lever;
    const cover = kit.dynamic('cover', { boxes: C.boxes, mass: C.mass, friction: 0.5, pos: C.pivot });
    const coverHinge = kit.revolute(trunk, cover, C.pivot, [1, 0, 0], { limits: C.limits, spring: { target: 0, stiffness: C.latch[0], damping: C.latch[1] } });
    const lever = kit.dynamic('lever', { boxes: L.boxes, mass: L.mass, friction: 0.4, pos: L.pivot });
    const leverHinge = kit.revolute(trunk, lever, L.pivot, [-1, 0, 0], { limits: L.limits, spring: { target: 0, stiffness: L.spring[0], damping: L.spring[1] } });
    let released = false;
    return {
      update() {
        if (!released && leverHinge.angle() > L.trigger) {
          released = true;
          coverHinge.free(0.0002);
          cover.wakeUp();
          cover.applyTorqueImpulse(kit.place.dir([1, 0, 0]).multiplyScalar(0.00012), true);
        }
      },
      state() { return { cover: coverHinge.angle(), lever: leverHinge.angle(), released, onMat: kit.touchingMat(cover) }; },
      score() {
        return [{ id: 'cover', points: 20, done: coverHinge.angle() > C.downAngle && kit.touchingMat(cover) }];
      },
    };
  },
};
