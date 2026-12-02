// M09 Research Platform — official scoring (RGR 2026), No Equipment Constraint:
//   The research platform is raised: 10
//   The camera trap is deployed: 10
//   The seed is no longer touching the tree: 10
// Mechanisms (simplified): the red lever raises the platform through a gear train
// (it stays at its highest point); the yellow trigger releases the camera trap arm on
// the far side of the tree; the seed rests on a small ledge (lift it off).
import { SPEC } from './spec.js';
import { MISSION_POSES } from '../../field/layout.js';

export default {
  id: 'm09',
  number: 9,
  model: 'm09',
  noEquipmentConstraint: true,
  maxPoints: 30,
  placements: { main: MISSION_POSES.m08 },
  footprints: [{ placement: 'main', ...SPEC.footprint }],
  focus: MISSION_POSES.m08,

  build(kit) {
    const tree = kit.fixed(SPEC.tree, { name: 'tree' });
    const P = SPEC.platform, L = SPEC.lever, T = SPEC.trigger, C = SPEC.camera;
    const platform = kit.dynamic('platform', { boxes: P.boxes, mass: P.mass, friction: 0.5, pos: P.pos });
    const lift = kit.prismatic(tree, platform, P.pos, [0, 1, 0], { limits: [0, P.travel] });
    const lever = kit.dynamic('lever', { boxes: L.boxes, mass: L.mass, friction: 0.4, pos: L.pivot });
    const leverHinge = kit.revolute(tree, lever, L.pivot, [-1, 0, 0], { limits: L.limits, spring: { target: 0, stiffness: L.spring[0], damping: L.spring[1] } });
    const trig = kit.dynamic('trigger', { boxes: T.boxes, mass: T.mass, friction: 0.4, pos: T.pivot });
    const trigHinge = kit.revolute(tree, trig, T.pivot, [-1, 0, 0], { limits: T.limits, spring: { target: 0, stiffness: T.spring[0], damping: T.spring[1] } });
    const cam = kit.dynamic('camera', { boxes: C.boxes, mass: C.mass, friction: 0.5, pos: C.pivot });
    const camHinge = kit.revolute(tree, cam, C.pivot, [-1, 0, 0], { limits: C.limits, spring: { target: 0, stiffness: C.latch[0], damping: C.latch[1] } });
    const seed = kit.dynamic('seed', { boxes: [{ ball: true, r: SPEC.seed.r }], mass: SPEC.seed.mass, friction: 0.6, pos: SPEC.seed.pos });
    kit.shared.tree = tree;
    let best = 0, released = false, seedDropped = false;
    lift.drive(0, P.drive[0], P.drive[1]);
    return {
      update() {
        if (kit.easy && !seedDropped && kit.touchingEquipment(seed)) { seedDropped = true; kit.dropThroughModels(seed); }
        const la = leverHinge.angle();
        if (la > best + 0.01) {
          best = la;
          lift.drive(P.travel * Math.min(1, best / L.full), P.drive[0], P.drive[1]);
        }
        if (!released && trigHinge.angle() > T.release) {
          released = true;
          camHinge.free(0.00005);
          cam.wakeUp();
          cam.applyTorqueImpulse(kit.place.dir([-1, 0, 0]).multiplyScalar(0.00006), true);
        }
      },
      state() { return { platform: lift.position(), camera: camHinge.angle(), released, seedOnTree: kit.touching(seed, tree) }; },
      score() {
        return [
          { id: 'platform', points: 10, done: lift.position() >= P.raised },
          { id: 'camera', points: 10, done: camHinge.angle() >= C.deployed },
          { id: 'seed', points: 10, done: !kit.touching(seed, tree) },
        ];
      },
    };
  },
};
