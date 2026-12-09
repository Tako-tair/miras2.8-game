// M06 Leafcutter Frenzy — official scoring (RGR 2026):
//   The ant is touching the nest, and the leaf fragments are contained within the
//   nest: 10 each fragment
// Mechanism (simplified): the ant slides along its track. Pushing it home too fast
// jolts the nest and scatters the loose leaf fragments out of the tray.
import { SPEC } from './spec.js';
import { MISSION_POSES } from '../../field/layout.js';
import { pointInRect } from '../kit.js';

export default {
  id: 'm06',
  number: 6,
  model: 'm06',
  noEquipmentConstraint: false,
  maxPoints: 30,
  placements: { main: MISSION_POSES.m06 },
  footprints: [{ placement: 'main', ...SPEC.footprint }],
  focus: MISSION_POSES.m06,

  build(kit) {
    const nest = kit.fixed([...SPEC.nest, ...SPEC.track], { name: 'nest', friction: 0.5 });
    const A = SPEC.ant;
    const ant = kit.dynamic('ant', { boxes: A.boxes, mass: A.mass, friction: 0.3, pos: A.pos });
    const slide = kit.prismatic(nest, ant, A.pos, [0, 0, -1], { limits: [0, A.travel], friction: A.friction, ratchet: true });
    const frags = SPEC.fragments.map((f) => kit.dynamic(f.name, { boxes: SPEC.fragment.boxes, mass: SPEC.fragment.mass, friction: 0.5, pos: f.pos, angularDamping: 0.2 }));
    let arrived = false, prevPos = 0, scattered = false;
    const P = kit.place;
    const contained = (body) => {
      const p = body.translation();
      const local = P.toLocal({ x: p.x, y: p.y, z: p.z });
      return p.y > SPEC.tray.y && pointInRect(local.x, local.z, { x: 0, z: 0, w: SPEC.tray.w, d: SPEC.tray.d });
    };
    return {
      update(dt) {
        const pos = slide.position();
        const v = (pos - prevPos) / dt;
        prevPos = pos;
        if (!arrived && pos >= A.travel - 0.002) {
          arrived = true;
          if (!kit.easy && v > A.gentleSpeed && !scattered) {
            scattered = true;
            const k = Math.min(3, v / A.gentleSpeed);
            frags.forEach((f, i) => {
              f.wakeUp();
              const d = kit.place.dir([(i - 1) * 0.8, 1.4, -0.6 + i * 0.3]);
              const m = SPEC.fragment.mass * 0.55 * k;
              f.applyImpulse({ x: d.x * m, y: d.y * m, z: d.z * m }, true);
            });
          }
        }
        if (pos < A.travel - 0.01) arrived = false;
      },
      state() { return { slide: slide.position(), scattered, inNest: frags.filter(contained).length }; },
      score() {
        const touching = slide.position() >= A.travel - 0.0025;
        const n = touching ? frags.filter(contained).length : 0;
        return [{ id: 'fragments', points: 10, count: n, done: n > 0 }];
      },
    };
  },
};
