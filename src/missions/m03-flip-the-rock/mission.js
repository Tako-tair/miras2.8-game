// M03 Flip the Rock — official scoring (RGR 2026):
//   The research flag is down: 20
//   Bonus: and the rock has been returned to its original starting position: +10
// Mechanism (simplified from the rulebook photo): pushing the red lever gate
// west turns the rock over through a gear train (rock = lever x ratio). The
// rock's weight springs the lever back, so a gentle push lifts the rock, drops
// the research flag and lets the rock fall back home. Pushing the lever past
// the over-centre point leaves the rock flipped; pull the lever back to return it.
import { SPEC } from './spec.js';
import { MISSION_POSES } from '../../field/layout.js';
import { SPRING } from '../kit.js';

export default {
  id: 'm03',
  number: 3,
  model: 'm03',
  noEquipmentConstraint: false,
  maxPoints: 30,
  placements: { main: MISSION_POSES.m03 },
  footprints: [{ placement: 'main', ...SPEC.footprint }],
  focus: MISSION_POSES.m03,

  build(kit) {
    const L = SPEC.lever;
    const base = kit.fixed(SPEC.base, { friction: 0.6, name: 'base' });
    const rock = kit.dynamic('rock', { boxes: SPEC.rock.boxes, mass: SPEC.rock.mass, friction: 0.3, angularDamping: 0.8 });
    const rockHinge = kit.revolute(base, rock, SPEC.rock.pivot, [0, 0, 1], { limits: SPEC.rock.limits });
    const lever = kit.dynamic('lever', { boxes: L.boxes, mass: L.mass, friction: 0.4, angularDamping: 0.8 });
    // easy mode: the lever cannot pass the over-centre point, so the rock always comes back
    const leverHinge = kit.revolute(base, lever, L.pivot, [0, 0, 1], { limits: kit.easy ? [0, 0.95] : L.limits });
    const releaseAngle = kit.easy ? 0.4 : SPEC.releaseAngle;
    const flag = kit.dynamic('flag', { boxes: SPEC.flag.boxes, mass: SPEC.flag.mass, friction: 0.5, angularDamping: 0.4 });
    const flagHinge = kit.revolute(base, flag, SPEC.flag.pivot, [1, 0, 0], {
      limits: SPEC.flag.limits, spring: { target: 0, ...SPRING.latch },
    });
    let released = false;
    let mode = '';

    return {
      update() {
        const la = leverHinge.angle();
        // the rock's weight acts as a return spring until the rock is over centre
        const m = la < L.overCenter ? 'spring' : 'hold';
        if (m !== mode) {
          mode = m;
          if (m === 'spring') leverHinge.drive(0, L.spring[0], L.spring[1]); else leverHinge.free(L.holdFriction);
        }
        if (!lever.isSleeping() || !rock.isSleeping()) {
          rockHinge.drive(Math.min(SPEC.rock.limits[1], Math.max(0, la * L.ratio)), SPEC.rock.gear[0], SPEC.rock.gear[1]);
        }
        if (!released && rockHinge.angle() > releaseAngle) {
          released = true;
          flagHinge.free(0.00005);
          flag.wakeUp();
          flag.applyTorqueImpulse(kit.place.dir([-1, 0, 0]).multiplyScalar(0.00004), true);
        }
      },
      state() {
        return { rockAngle: rockHinge.angle(), leverAngle: leverHinge.angle(), flagAngle: flagHinge.angle(), released };
      },
      score() {
        const flagDown = flagHinge.angle() < SPEC.flagDownAngle;
        const rockHome = Math.abs(rockHinge.angle()) < SPEC.rockHomeAngle;
        return [
          { id: 'flag', points: 20, done: flagDown },
          { id: 'rock', points: 10, done: flagDown && rockHome, bonus: true },
        ];
      },
    };
  },
};
