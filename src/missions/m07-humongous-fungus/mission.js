// M07 Humongous Fungus — official scoring (RGR 2026), No Equipment Constraint:
//   The mycelium is completely extended: 20
//   Bonus: a connection between one team's extended mycelium and the opposing team's
//   fully extended plant root: +10 — not possible without an opposing team, so this
//   single-table game never awards it (as in remote competitions).
// Mechanism (simplified): push the red end of the mycelium north; it slides out of its
// sleeve on a ratchet towards the neighbouring table.
import { SPEC } from './spec.js';
import { MISSION_POSES } from '../../field/layout.js';

export default {
  id: 'm07',
  number: 7,
  model: 'm07',
  noEquipmentConstraint: true,
  maxPoints: 20,
  placements: { main: MISSION_POSES.m07 },
  footprints: [{ placement: 'main', ...SPEC.footprint }],
  focus: MISSION_POSES.m07,

  build(kit) {
    const base = kit.fixed(SPEC.base, { name: 'base' });
    const M = SPEC.mycelium;
    const myc = kit.dynamic('mycelium', { boxes: M.boxes, mass: M.mass, friction: 0.35, pos: M.pos });
    const slide = kit.prismatic(base, myc, M.pos, [0, 0, -1], { limits: [0, M.travel], friction: M.friction, ratchet: true });
    return {
      state() { return { slide: slide.position() }; },
      note() { return 'notes.m07noOpponent'; },
      score() {
        return [
          { id: 'extended', points: 20, done: slide.position() >= M.extended },
          { id: 'bonus', points: 10, done: false, bonus: true },
        ];
      },
    };
  },
};
