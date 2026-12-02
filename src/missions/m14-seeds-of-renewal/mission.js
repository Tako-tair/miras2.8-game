// M14 Seeds of Renewal — official scoring (RGR 2026):
//   Seeds are contained within the replantation station: 5 each
//   Bonus: and are touching the mat: +5 each
// The seeds are the ones released in M02 Exploding Seeds (collect and deliver them).
// Seeds that land on the soil ridge are contained but do not touch the mat.
import { SPEC } from './spec.js';
import { dockPose } from '../../field/layout.js';
import { pointInRect } from '../kit.js';

export default {
  id: 'm14',
  number: 14,
  model: 'm14',
  noEquipmentConstraint: false,
  maxPoints: 30,
  placements: (config) => ({ main: dockPose(config, 'm14') }),
  footprints: [{ placement: 'main', ...SPEC.footprint }],
  dock: true,

  build(kit) {
    kit.fixed(SPEC.walls, { name: 'station', friction: 0.6 });
    const I = SPEC.inner;
    const contained = (b) => {
      const p = b.translation();
      const l = kit.place.toLocal({ x: p.x, y: p.y, z: p.z });
      return p.y < I.top && b.isEnabled() && pointInRect(l.x, l.z, { x: 0, z: 0, w: I.w, d: I.d });
    };
    const count = () => {
      const seeds = kit.shared.seeds || [];
      const inside = seeds.filter(contained);
      return { inside: inside.length, onMat: inside.filter((s) => kit.touchingMat(s)).length, total: seeds.length };
    };
    const snapped = new Set();
    return {
      update() {
        if (!kit.easy) return;
        (kit.shared.seeds || []).forEach((s, i) => {
          if (snapped.has(i) || kit.isHeld(s) || contained(s)) return;
          const p = s.translation(), c = kit.place.pos;
          if (Math.hypot(p.x - c.x, p.z - c.z) < 0.09 && p.y < 0.15) {
            snapped.add(i);
            kit.snapTo(s, [-0.025 + i * 0.025, 0.012, i % 2 ? 0.021 : -0.021]);
          }
        });
      },
      state: count,
      note() { return kit.shared.seeds ? null : 'notes.m14needsSeeds'; },
      score() {
        const c = count();
        return [
          { id: 'contained', points: 5, count: c.inside, done: c.inside > 0 },
          { id: 'mat', points: 5, count: c.onMat, done: c.onMat > 0, bonus: true },
        ];
      },
    };
  },
};
