// M05 Reaching Roots — official scoring (RGR 2026), No Equipment Constraint:
//   The plant root is a. partially extended: 10  OR  b. completely extended: 20
//   (only one scoring condition is possible)
// Mechanism (simplified): the root is hinged on a ratchet. Pushing it north moves
// it step by step; once past vertical its weight swings it fully across the
// forest boundary (over the north wall).
import { SPEC } from './spec.js';
import { MISSION_POSES } from '../../field/layout.js';

export default {
  id: 'm05',
  number: 5,
  model: 'm05',
  noEquipmentConstraint: true,
  maxPoints: 20,
  placements: { main: MISSION_POSES.m05 },
  footprints: [{ placement: 'main', ...SPEC.footprint }],
  focus: MISSION_POSES.m05,

  build(kit) {
    const frame = kit.fixed(SPEC.frame, { name: 'frame' });
    const R = SPEC.root;
    const root = kit.dynamic('root', { boxes: R.boxes, mass: R.mass, friction: 0.35, pos: R.pivot, angularDamping: 0.5 });
    const hinge = kit.revolute(frame, root, R.pivot, [-1, 0, 0], { limits: R.limits, friction: R.friction, ratchet: true });
    return {
      state() { return { angle: hinge.angle() }; },
      score() {
        const a = hinge.angle();
        const full = a >= SPEC.fullAngle;
        const partial = !full && a >= SPEC.partialAngle;
        return [
          { id: 'partial', points: 10, done: partial },
          { id: 'full', points: 20, done: full },
        ];
      },
    };
  },
};
