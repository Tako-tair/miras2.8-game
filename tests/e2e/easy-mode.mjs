// Easy (kids) mode: assists still require the robot to act on the models.
export const EASY = [
  {
    name: 'easy: slower robot, attachments swap anywhere, interruptions cost no token',
    run: () => {
      const g = window.__game; g.setDifficulty('easy'); g.start('competition'); g.paused = true;
      g.simulate(3.2, []);
      g.placeRobot(0, 0, 0);
      g.swapAttachment('gripper');
      const att = g.robot.attachmentType;
      g.interrupt();
      const r = { att, tokens: g.tokens, time: g.matchTime, speedScale: g.robot.speedScale };
      g.setDifficulty('normal');
      return r;
    },
    check: (r) => (r.att === 'gripper' && r.tokens === 6 && r.time === 180 && r.speedScale < 1) || 'easy rules wrong',
  },
  {
    name: 'easy: M03 lever without lifting the pusher = 30, rock cannot be over-flipped',
    run: () => {
      const g = window.__game; g.setDifficulty('easy'); g.start('training'); g.paused = true; g.swapAttachment('pusher');
      g.placeRobot(-0.70, -0.10, Math.PI / 2);
      g.simulate(2.5, ['KeyW']);
      g.simulate(0.8, ['KeyS']);
      g.simulate(2.0, []);
      const m = g.lastScore.missions.find((x) => x.id === 'm03');
      g.setDifficulty('normal');
      return { points: m.points };
    },
    check: (r) => r.points === 30 || 'easy M03 should give 30',
  },
  {
    name: 'easy: pushing the vine (M08) drops it onto the mat = 30',
    run: () => {
      const g = window.__game; g.setDifficulty('easy'); g.start('training'); g.paused = true; g.swapAttachment('pusher');
      g.placeRobot(-0.314, -0.24, 0);
      g.simulate(0.5, ['KeyE']);
      g.simulate(1.2, ['KeyW', 'ShiftLeft']);
      g.simulate(0.6, ['KeyS']);
      g.simulate(1.5, []);
      const m = g.lastScore.missions.find((x) => x.id === 'm08');
      g.setDifficulty('normal');
      return { points: m.points };
    },
    check: (r) => r.points === 30 || 'vine did not drop',
  },
  {
    name: 'easy: support tie released near the post snaps around it (M12 +10)',
    run: () => {
      const g = window.__game; g.setDifficulty('easy'); g.start('training'); g.paused = true;
      const inst = g.missions.instances.find((i) => i.def.id === 'm12');
      const tie = inst.kits[0].bodies.tie;
      const post = inst.kits[0].place.point([-0.07, 0, -0.06]);
      tie.setTranslation({ x: post.x + 0.03, y: 0.03, z: post.z - 0.02 }, true);
      g.simulate(1.0, []);
      const st = inst.logic.state();
      g.setDifficulty('normal');
      return st;
    },
    check: (r) => r.tieAround || 'tie did not snap',
  },
  {
    name: 'easy: navigator arrow points to the nearest unfinished mission',
    run: () => new Promise((resolve) => {
      const g = window.__game; g.setDifficulty('easy'); window.__ui.startGame();
      setTimeout(() => {
        const r = { target: !!g.fx.guideTarget, hint: !document.getElementById('goal-hint').classList.contains('hidden') };
        g.setDifficulty('normal'); g.paused = true;
        resolve(r);
      }, 900);
    }),
    check: (r) => (r.target && r.hint) || 'no guidance shown',
  },
];
