// M15 Biocentric Architecture — official scoring (RGR 2026), No Equipment Constraint:
//   The nesting canopy is raised: 10
//   The garden skylight is completely in: 10
//   The compost hatch is completely opened, touching the mat: 10
//   Environmental bonus (+10, only one): the greatest ecological need of the dock the
//   model is on — mine dock: nesting canopy; city dock: garden skylight; farm dock: compost hatch.
// Mechanisms (simplified): the red lever raises the canopy through a gear train; the
// skylight slides in when pushed; the hatch has a push-to-open latch.
import { SPEC } from './spec.js';
import { dockPose } from '../../field/layout.js';

export default {
  id: 'm15',
  number: 15,
  model: 'm15',
  noEquipmentConstraint: true,
  maxPoints: 40,
  placements: (config) => ({ main: dockPose(config, 'm15') }),
  footprints: [{ placement: 'main', ...SPEC.footprint }],
  dock: true,

  build(kit) {
    const building = kit.fixed(SPEC.building, { name: 'building' });
    const S = SPEC.skylight, H = SPEC.hatch, C = SPEC.canopy, L = SPEC.lever;
    const sky = kit.dynamic('skylight', { boxes: S.boxes, mass: S.mass, friction: 0.4, pos: S.pos });
    const skySlide = kit.prismatic(building, sky, S.pos, [0, 0, -1], { limits: [0, S.travel], friction: S.friction, ratchet: true });
    const hatch = kit.dynamic('hatch', { boxes: H.boxes, mass: H.mass, friction: 0.5, pos: H.pivot });
    const hatchHinge = kit.revolute(building, hatch, H.pivot, [1, 0, 0], { limits: H.limits, spring: { target: 0, stiffness: H.latch[0], damping: H.latch[1] } });
    const canopy = kit.dynamic('canopy', { boxes: C.boxes, mass: C.mass, friction: 0.5, pos: C.pivot });
    const canopyHinge = kit.revolute(building, canopy, C.pivot, [0, 0, -1], { limits: [0, 1.5] });
    canopyHinge.drive(0, C.drive[0], C.drive[1]);
    const lever = kit.dynamic('lever', { boxes: L.boxes, mass: L.mass, friction: 0.4, pos: L.pivot });
    const leverHinge = kit.revolute(building, lever, L.pivot, [-1, 0, 0], { limits: L.limits, spring: { target: 0, stiffness: L.spring[0], damping: L.spring[1] } });
    let best = 0, unlatched = false;
    const dock = kit.place.meta.dock;
    const done = () => ({
      canopy: canopyHinge.angle() >= C.raised,
      skylight: skySlide.position() >= S.completelyIn,
      hatch: hatchHinge.angle() >= H.open && kit.touchingMat(hatch),
    });
    return {
      update() {
        const la = leverHinge.angle();
        if (la > best + 0.01) { best = la; canopyHinge.drive(C.target * Math.min(1, best / L.full), C.drive[0], C.drive[1]); }
        if (!unlatched && hatchHinge.angle() < H.press) {
          unlatched = true;      // push-to-open latch: a spring pops the hatch open when released
          hatchHinge.drive(H.limits[1], H.pop[0], H.pop[1]);
        }
      },
      state() { return { ...done(), canopyAngle: canopyHinge.angle(), sky: skySlide.position(), hatchAngle: hatchHinge.angle(), unlatched, dock }; },
      score() {
        const d = done();
        return [
          { id: 'canopy', points: 10, done: d.canopy },
          { id: 'skylight', points: 10, done: d.skylight },
          { id: 'hatch', points: 10, done: d.hatch },
          { id: 'env', points: 10, done: !!d[SPEC.need[dock]], bonus: true },
        ];
      },
    };
  },
};
