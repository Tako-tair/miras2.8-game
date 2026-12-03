// Mission registry. Each mission is an independent module folder:
//   spec.js     shared dimensions (model + physics)
//   model.mjs   build-time GLB generator (npm run build:models)
//   mission.js  runtime: physics bodies, joints, logic and official scoring
// Load a subset for testing with ?missions=m03,m01
export const MISSION_MODULES = {
  m01: () => import('./m01-drone-survey/mission.js'),
  m02: () => import('./m02-exploding-seeds/mission.js'),
  m03: () => import('./m03-flip-the-rock/mission.js'),
  m04: () => import('./m04-lucky-leaves/mission.js'),
  m05: () => import('./m05-reaching-roots/mission.js'),
  m06: () => import('./m06-leafcutter-frenzy/mission.js'),
  m07: () => import('./m07-humongous-fungus/mission.js'),
  m08: () => import('./m08-tangled/mission.js'),
  m09: () => import('./m09-research-platform/mission.js'),
  m10: () => import('./m10-fragile-microhabitats/mission.js'),
  m11: () => import('./m11-window-to-the-past/mission.js'),
  m12: () => import('./m12-forest-elder/mission.js'),
  m13: () => import('./m13-keystone-species/mission.js'),
  m14: () => import('./m14-seeds-of-renewal/mission.js'),
  m15: () => import('./m15-biocentric-architecture/mission.js'),
};

export async function loadMissionDefs(filter) {
  const ids = Object.keys(MISSION_MODULES).filter((id) => !filter || filter.includes(id));
  const mods = await Promise.all(ids.map((id) => MISSION_MODULES[id]()));
  return mods.map((m) => m.default).sort((a, b) => a.number - b.number || a.id.localeCompare(b.id));
}
