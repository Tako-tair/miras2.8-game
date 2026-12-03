// M04 Lucky Leaves — official scoring (RGR 2026), No Equipment Constraint:
//   One leaf is completely removed, no longer touching the nest: 10
//   Bonus: and the second leaf is completely removed, no longer touching the nest,
//   with the katydid in its original starting position: +20
//   If the katydid is completely removed from the nest at any time, the bonus is no
//   longer available. If the katydid is outside the leaf habitat at the end of the
//   match, even partly, the mission scores zero.
import { SPEC } from './spec.js';
import { MISSION_POSES, AREAS } from '../../field/layout.js';
import { anyIn, allIn } from '../kit.js';

export default {
  id: 'm04',
  number: 4,
  model: 'm04',
  noEquipmentConstraint: true,
  maxPoints: 30,
  placements: { main: MISSION_POSES.m04 },
  footprints: [{ placement: 'main', ...SPEC.footprint }],
  focus: MISSION_POSES.m04,

  build(kit) {
    const nest = kit.fixed(SPEC.nest, { name: 'nest', friction: 0.6 });
    const K = SPEC.katydid;
    const katydid = kit.dynamic('katydid', { boxes: K.boxes, mass: K.mass, friction: 0.6, pos: K.pos });
    if (kit.easy) kit.glue(nest, katydid);   // easy mode: the katydid cannot be knocked off
    const leaves = SPEC.leaves.map((l) => kit.dynamic(l.name, { boxes: l.boxes, mass: SPEC.leafMass, friction: 0.5, pos: l.pos }));
    const P = kit.place;
    const nestWorld = { x: P.pos.x, z: P.pos.z, w: SPEC.nestRect.w, d: SPEC.nestRect.d, ry: P.ry };
    const flat = (body) => kit.footprint(body).map(([x, z]) => [x, z]);
    const removed = (body) => !kit.touching(body, nest) && !anyIn(flat(body), nestWorld);
    let katydidRemovedEver = false;

    const evaluate = () => {
      const habitat = { ...AREAS.leafHabitat, ry: 0 };
      const inHabitat = allIn(flat(katydid), habitat);
      const { d, angle } = kit.displacement(katydid);
      const katydidHome = d < SPEC.home.distance && angle < SPEC.home.angle;
      const n = leaves.filter(removed).length;
      return { inHabitat, katydidHome, n };
    };
    return {
      update() {
        if (!katydidRemovedEver && !katydid.isSleeping() && removed(katydid)) katydidRemovedEver = true;
      },
      state() { return { ...evaluate(), katydidRemovedEver }; },
      note() {
        const e = evaluate();
        if (!e.inHabitat) return 'notes.m04zero';
        if (katydidRemovedEver) return 'notes.m04removed';
        return null;
      },
      score() {
        const e = evaluate();
        const ok = e.inHabitat;
        return [
          { id: 'leaf1', points: 10, done: ok && e.n >= 1 },
          { id: 'leaf2', points: 20, done: ok && e.n >= 2 && e.katydidHome && !katydidRemovedEver, bonus: true },
        ];
      },
    };
  },
};
