// M08 Tangled — official scoring (RGR 2026):
//   The vine is touching the mat: 30
// Mechanism (simplified): the vine hangs over a branch on a U-shaped hook. Grab it,
// lift it off the branch and pull it away so it drops onto the mat.
import { SPEC } from './spec.js';
import { MISSION_POSES } from '../../field/layout.js';

export default {
  id: 'm08',
  number: 8,
  model: 'm08',
  noEquipmentConstraint: false,
  maxPoints: 30,
  placements: { main: MISSION_POSES.m08 },
  footprints: [],
  focus: MISSION_POSES.m08,

  build(kit) {
    const branch = kit.fixed(SPEC.branch, { name: 'branch', friction: 0.5 });
    const vine = kit.dynamic('vine', { boxes: SPEC.vine.boxes, mass: SPEC.vine.mass, friction: 0.5, pos: SPEC.vine.pos, angularDamping: 0.6 });
    let dropped = false;
    return {
      update() {
        if (kit.easy && !dropped && kit.touchingEquipment(vine)) { dropped = true; kit.dropThroughModels(vine); }
      },
      state() { return { onMat: kit.touchingMat(vine), onBranch: kit.touching(vine, branch) }; },
      score() { return [{ id: 'vine', points: 30, done: kit.touchingMat(vine) }]; },
    };
  },
};
