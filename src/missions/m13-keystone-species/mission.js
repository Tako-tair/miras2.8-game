// M13 Keystone Species — official scoring (RGR 2026):
//   Your team's keystone species is on the restoration platform, and the young trees
//   are raised: 30
// The keystone species model counts as equipment and starts in the left home.
// Mechanism (simplified): the yellow lever raises the young trees through a gear train
// (they stay at their highest point). Deliver the keystone model onto the platform.
import { SPEC } from './spec.js';
import { dockPose, KEYSTONE_START } from '../../field/layout.js';
import { pointInRect } from '../kit.js';

export default {
  id: 'm13',
  number: 13,
  model: 'm13',
  noEquipmentConstraint: false,
  maxPoints: 30,
  placements: (config) => ({ main: dockPose(config, 'm13'), keystone_place: KEYSTONE_START }),
  footprints: [{ placement: 'main', ...SPEC.footprint }],
  dock: true,

  build(kit, kits) {
    const frame = kit.fixed(SPEC.frame, { name: 'frame' });
    const T = SPEC.trees, L = SPEC.lever;
    const trees = kit.dynamic('trees', { boxes: T.boxes, mass: T.mass, friction: 0.5, pos: T.pivot });
    const treeHinge = kit.revolute(frame, trees, T.pivot, [1, 0, 0], { limits: [0, 1.6] });
    treeHinge.drive(0, T.drive[0], T.drive[1]);
    const lever = kit.dynamic('lever', { boxes: L.boxes, mass: L.mass, friction: 0.4, pos: L.pivot });
    const leverHinge = kit.revolute(frame, lever, L.pivot, [-1, 0, 0], { limits: L.limits, spring: { target: 0, stiffness: L.spring[0], damping: L.spring[1] } });
    const kk = kits.keystone_place;
    const before = kk.colliders.length;
    const keystone = kk.dynamic('keystone', { boxes: SPEC.keystone.boxes, mass: SPEC.keystone.mass, friction: 0.7, pos: [0, 0, 0] });
    // the keystone species is team equipment (No Equipment Constraint of other missions)
    (kit.shared.equipment ||= []).push(...kk.colliders.slice(before));
    let best = 0, snapped = false;
    const R = SPEC.platformRect;
    const onPlatform = () => {
      const p = keystone.translation();
      const l = kit.place.toLocal({ x: p.x, y: p.y, z: p.z });
      return p.y > R.top - 0.004 && pointInRect(l.x, l.z, { x: R.x, z: R.z, w: R.w, d: R.d }) && kit.touching(keystone, frame);
    };
    return {
      update() {
        if (kit.easy && !snapped && !kk.isHeld(keystone)) {
          const p = keystone.translation(), c = kit.place.point([R.x, 0, R.z]);
          if (Math.hypot(p.x - c.x, p.z - c.z) < 0.08 && p.y < 0.14) { snapped = true; kit.snapTo(keystone, [R.x, R.top + 0.001, R.z]); }
        }
        const la = leverHinge.angle();
        if (la > best + 0.01) { best = la; treeHinge.drive(T.target * Math.min(1, best / L.full), T.drive[0], T.drive[1]); }
      },
      state() { return { trees: treeHinge.angle(), onPlatform: onPlatform(), dock: kit.place.meta.dock }; },
      score() {
        return [{ id: 'keystone', points: 30, done: onPlatform() && treeHinge.angle() >= T.raised }];
      },
    };
  },
};
