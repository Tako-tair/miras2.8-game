// M02 Exploding Seeds — official scoring (RGR 2026):
//   Seeds no longer touching the stalk: 10 each
// Mechanism (simplified): pushing the red trigger lever north opens the seed
// pod; the three seeds are flung away from the stalk. Released seeds stay on the
// field and can be collected for M14 Seeds of Renewal.
import { SPEC } from './spec.js';
import { MISSION_POSES } from '../../field/layout.js';
import { COLLISION } from '../../core/physics.js';

export default {
  id: 'm02',
  number: 2,
  model: 'm02',
  noEquipmentConstraint: false,
  maxPoints: 30,
  placements: { main: MISSION_POSES.m02 },
  footprints: [{ placement: 'main', ...SPEC.footprint }],
  focus: MISSION_POSES.m02,

  build(kit) {
    const base = kit.fixed(SPEC.base, { name: 'base' });
    const stalkStart = kit.colliders.length;
    kit._addBoxes(base, SPEC.stalk, { friction: 0.5, restitution: 0.1, group: COLLISION.static, partName: 'stalk' });
    const stalkColliders = kit.colliders.slice(stalkStart);
    const seeds = SPEC.seeds.map((s) => {
      const body = kit.dynamic(s.name, { boxes: [{ ball: true, r: SPEC.seed.r }], mass: SPEC.seed.mass, friction: 0.6, restitution: 0.25, ccd: true, angularDamping: 0.6 });
      return { body, glue: kit.glue(base, body), released: false, spec: s };
    });
    kit.shared.seeds = seeds.map((s) => s.body);
    const L = SPEC.lever;
    const lever = kit.dynamic('lever', { boxes: L.boxes, mass: L.mass, friction: 0.4, pos: L.pivot });
    const hinge = kit.revolute(base, lever, L.pivot, [-1, 0, 0], { limits: L.limits, spring: { target: 0, stiffness: L.spring[0], damping: L.spring[1] } });
    let exploded = false;

    const touchingStalk = (body) => stalkColliders.some((c) => kit.physics.bodiesTouching(body, c, 0.002));
    return {
      update() {
        if (!exploded && hinge.angle() > L.trigger) {
          exploded = true;
          for (const s of seeds) {
            s.glue.remove();
            s.released = true;
            const d = kit.place.dir(s.spec.impulse);
            const k = SPEC.seed.mass * SPEC.seed.speed;
            s.body.wakeUp();
            s.body.applyImpulse({ x: d.x * k, y: d.y * k, z: d.z * k }, true);
          }
        }
      },
      state() { return { lever: hinge.angle(), exploded, free: seeds.filter((s) => s.released && !touchingStalk(s.body)).length }; },
      score() {
        const n = seeds.filter((s) => s.released && !touchingStalk(s.body)).length;
        return [{ id: 'seeds', points: 10, count: n, done: n > 0 }];
      },
    };
  },
};
