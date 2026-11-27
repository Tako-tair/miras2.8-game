// Stage 2 mission tests (M02, M05, M10, M11). Same conventions as cases.mjs.
export const STAGE2 = [
  {
    name: 'M02: trigger lever releases seeds away from the stalk = 30',
    run: () => {
      const g = window.__game; g.start('training'); g.paused = true; g.swapAttachment('pusher');
      const inst = g.missions.instances.find((i) => i.def.id === 'm02');
      const before = g.lastScore.missions.find((x) => x.id === 'm02').points;
      g.placeRobot(-0.37, 0.222, 0);
      let t = 0; while (t < 3 && !inst.logic.state().exploded) { g.simulate(0.05, ['KeyW', 'ShiftLeft']); t += 0.05; }
      g.simulate(0.6, ['KeyS']);
      g.simulate(2.0, []);
      const m = g.lastScore.missions.find((x) => x.id === 'm02');
      return { before, t, ...inst.logic.state(), points: m.points, seedsShared: g.missions.shared.seeds?.length };
    },
    check: (r) => (r.before === 0 && r.exploded && r.points === 30 && r.seedsShared === 3) || 'seeds not released / scored',
  },
  {
    name: 'M05: gentle push = partially extended (10)',
    run: () => {
      const g = window.__game; g.start('training'); g.paused = true; g.swapAttachment('pusher');
      const inst = g.missions.instances.find((i) => i.def.id === 'm05');
      g.placeRobot(-0.63, -0.327, 0);
      let t = 0; while (t < 4 && inst.logic.state().angle < 0.14) { g.simulate(0.02, ['KeyW', 'ShiftLeft']); t += 0.02; }
      g.simulate(0.6, ['KeyS']);
      g.simulate(1.5, []);
      const m = g.lastScore.missions.find((x) => x.id === 'm05');
      return { t, ...inst.logic.state(), points: m.points, items: m.items };
    },
    check: (r) => (r.angle >= 0.1 && r.angle < 1.55 && r.points === 10) || 'expected partial extension',
  },
  {
    name: 'M05: full push = completely extended (20), robot not touching',
    run: () => {
      const g = window.__game; g.start('training'); g.paused = true; g.swapAttachment('pusher');
      const inst = g.missions.instances.find((i) => i.def.id === 'm05');
      g.placeRobot(-0.63, -0.30, 0);
      g.simulate(0.6, ['KeyE']);
      g.simulate(2.0, ['KeyW']);
      g.simulate(0.8, ['KeyS']);
      g.simulate(2.0, []);
      const m = g.lastScore.missions.find((x) => x.id === 'm05');
      return { ...inst.logic.state(), points: m.points, blocked: m.blocked };
    },
    check: (r) => (r.angle >= 1.55 && r.points === 20) || 'expected full extension',
  },
  {
    name: 'M10: untouched habitats = 20, bumped spider habitat = 10',
    run: () => {
      const g = window.__game; g.start('training'); g.paused = true; g.swapAttachment('pusher');
      g.simulate(1.0, []);
      const p0 = g.lastScore.missions.find((x) => x.id === 'm10').points;
      g.placeRobot(-0.20, -0.33, 0);
      g.simulate(1.2, ['KeyW']);
      g.simulate(0.8, ['KeyS']);
      g.simulate(1.5, []);
      const m = g.lastScore.missions.find((x) => x.id === 'm10');
      return { p0, points: m.points, items: m.items.map((i) => i.id + ':' + i.done) };
    },
    check: (r) => (r.p0 === 20 && r.points === 10) || 'microhabitat scoring wrong',
  },
  {
    name: 'M11: lever releases the root cover, it falls onto the mat = 20',
    run: () => {
      const g = window.__game; g.start('training'); g.paused = true; g.swapAttachment('pusher');
      const inst = g.missions.instances.find((i) => i.def.id === 'm11');
      g.placeRobot(0.334, 0.172, 0);
      let t = 0; while (t < 3 && !inst.logic.state().released) { g.simulate(0.05, ['KeyW', 'ShiftLeft']); t += 0.05; }
      g.simulate(1.0, ['KeyS']);
      g.simulate(2.0, []);
      const m = g.lastScore.missions.find((x) => x.id === 'm11');
      return { t, ...inst.logic.state(), points: m.points };
    },
    check: (r) => (r.released && r.cover > 1.3 && r.onMat && r.points === 20) || 'cover not down',
  },
];
