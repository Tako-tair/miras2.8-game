// M10 Fragile Microhabitats — official scoring (RGR 2026), No Equipment Constraint:
//   The spider habitat is in its original starting position: 10
//   The snail habitat is in its original starting position: 10
// Both habitats are free-standing, top-heavy models: bumping them moves or tips them.
import { SPEC } from './spec.js';
import { MISSION_POSES } from '../../field/layout.js';

export default {
  id: 'm10',
  number: 10,
  model: 'm10',
  noEquipmentConstraint: true,
  maxPoints: 20,
  placements: { spider_place: MISSION_POSES.m10spider, snail_place: MISSION_POSES.m10snail },
  footprints: [
    { placement: 'spider_place', w: 0.07, d: 0.04 },
    { placement: 'snail_place', w: 0.05, d: 0.045 },
  ],
  focus: MISSION_POSES.m10spider,

  build(kit, kits) {
    const spider = kits.spider_place.dynamic('spider', { boxes: SPEC.spider.boxes, mass: SPEC.spider.mass, friction: 0.5, pos: [0, 0, 0] });
    const snail = kits.snail_place.dynamic('snail', { boxes: SPEC.snail.boxes, mass: SPEC.snail.mass, friction: 0.5, pos: [0, 0, 0] });
    const tol = kits.spider_place.easy ? { distance: 0.03, angle: 0.35 } : SPEC.tolerance;
    const home = (body) => {
      const { d, angle } = kits.spider_place.displacement(body);
      return d < tol.distance && angle < tol.angle;
    };
    return {
      state() { return { spider: kits.spider_place.displacement(spider), snail: kits.snail_place.displacement(snail) }; },
      score() {
        return [
          { id: 'spider', points: 10, done: home(spider) },
          { id: 'snail', points: 10, done: home(snail) },
        ];
      },
    };
  },
};
