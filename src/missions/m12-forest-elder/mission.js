// M12 Forest Elder — official scoring (RGR 2026), No Equipment Constraint:
//   The cane is completely raised, touching the tree: 20
//   The support tie is around the post: 10
// Mechanism (simplified): the cane is hinged at the tree and latches (ratchet) as it is
// lifted; the support tie is a loose ring with a handle that must be dropped over the post.
import { SPEC } from './spec.js';
import { MISSION_POSES } from '../../field/layout.js';

export default {
  id: 'm12',
  number: 12,
  model: 'm12',
  noEquipmentConstraint: true,
  maxPoints: 30,
  placements: { main: MISSION_POSES.m12 },
  footprints: [{ placement: 'main', ...SPEC.footprint }],
  focus: MISSION_POSES.m12,

  build(kit) {
    const base = kit.fixed([...SPEC.base, ...SPEC.post], { name: 'base' });
    const trunk = kit.fixed(SPEC.trunk, { name: 'trunk' });
    const C = SPEC.cane, T = SPEC.tie;
    const cane = kit.dynamic('cane', { boxes: C.boxes, mass: C.mass, friction: 0.5, pos: C.pivot });
    const hinge = kit.revolute(base, cane, C.pivot, [-1, 0, 0], { limits: C.limits, friction: 0.0004, ratchet: true });
    const tie = kit.dynamic('tie', { boxes: T.boxes, mass: T.mass, friction: 0.5, pos: T.pos, angularDamping: 0.5 });
    const post = kit.place.point(SPEC.post[0].c);
    let caneAuto = false, tieSnapped = false;
    const aroundPost = () => {
      const p = tie.translation();
      const q = tie.rotation();
      // post position in the tie's local frame
      const qi = { x: -q.x, y: -q.y, z: -q.z, w: q.w };
      const v = rotate(qi, { x: post.x - p.x, y: 0, z: post.z - p.z });
      const lim = T.inner - 0.004;
      return Math.abs(v.x) < lim && Math.abs(v.z) < lim && p.y < SPEC.postTop && kit.upDot(tie) > 0.8;
    };
    return {
      update() {
        if (!kit.easy) return;
        if (!caneAuto && hinge.angle() > 0.6) { caneAuto = true; hinge.drive(C.limits[1], 0.08, 0.012); cane.wakeUp(); }
        if (!tieSnapped && !kit.isHeld(tie)) {
          const p = tie.translation();
          if (Math.hypot(p.x - post.x, p.z - post.z) < 0.06 && p.y < 0.12) {
            tieSnapped = true;
            kit.snapTo(tie, [SPEC.post[0].c[0], 0.006, SPEC.post[0].c[2]]);
          }
        }
      },
      state() { return { cane: hinge.angle(), caneTouchesTree: kit.touching(cane, trunk), tieAround: aroundPost() }; },
      score() {
        return [
          { id: 'cane', points: 20, done: hinge.angle() >= C.raised && kit.touching(cane, trunk) },
          { id: 'tie', points: 10, done: aroundPost() },
        ];
      },
    };
  },
};

function rotate(q, v) {
  const ix = q.w * v.x + q.y * v.z - q.z * v.y;
  const iy = q.w * v.y + q.z * v.x - q.x * v.z;
  const iz = q.w * v.z + q.x * v.y - q.y * v.x;
  const iw = -q.x * v.x - q.y * v.y - q.z * v.z;
  return {
    x: ix * q.w + iw * -q.x + iy * -q.z - iz * -q.y,
    y: iy * q.w + iw * -q.y + iz * -q.x - ix * -q.z,
    z: iz * q.w + iw * -q.z + ix * -q.y - iy * -q.x,
  };
}
