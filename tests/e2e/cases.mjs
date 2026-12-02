// Test cases. `run` executes in the page (must be self-contained), `check`
// runs in Node and returns true or an error message.
// Heading convention: forward = (-sin h, -cos h); h=0 north (-z), h=PI/2 west, h=-PI/2 east, h=PI south.

const near = (a, b, tol) => Math.abs(a - b) <= tol;

export const CASES = [
  // ---------------------------------------------------------------- robot
  {
    name: 'robot drives forward with smooth acceleration',
    run: () => {
      const g = window.__game; g.start('training'); g.paused = true; g.swapAttachment('pusher');
      g.placeRobot(-0.6, 0.3, 0);
      const z0 = g.robot.position.z;
      g.simulate(0.15, ['KeyW']);
      const early = g.robot.speed;
      g.simulate(0.85, ['KeyW']);
      const top = g.robot.speed;
      g.simulate(0.6, []);
      return { dz: z0 - g.robot.position.z, early, top, after: g.robot.speed, dx: g.robot.position.x + 0.6 };
    },
    check: (r) => (r.early < r.top * 0.7 && r.top > 0.38 && r.dz > 0.25 && r.dz < 0.55 && Math.abs(r.after) < 0.02 && Math.abs(r.dx) < 0.01) || 'unexpected motion',
  },
  {
    name: 'robot turns in place (A = left)',
    run: () => {
      const g = window.__game; g.start('training'); g.paused = true; g.swapAttachment('pusher');
      g.placeRobot(-0.6, 0.25, 0);
      g.simulate(0.5, ['KeyA']);
      return { heading: g.robot.heading, x: g.robot.position.x, z: g.robot.position.z };
    },
    check: (r) => (r.heading > 0.8 && r.heading < 1.6 && Math.abs(r.x + 0.6) < 0.01 && Math.abs(r.z - 0.25) < 0.01) || 'bad turn',
  },
  {
    name: 'border wall stops the robot',
    run: () => {
      const g = window.__game; g.start('training'); g.paused = true; g.swapAttachment('pusher');
      g.placeRobot(-0.45, 0.35, Math.PI);  // facing south, wall at z = 0.5715
      g.simulate(2.5, ['KeyW']);
      return { z: g.robot.position.z, y: g.robot.position.y, speed: g.robot.speed };
    },
    check: (r) => (r.z < 0.5715 - 0.09 && r.z > 0.40 && Math.abs(r.y) < 0.01 && Math.abs(r.speed) < 0.05) || 'robot passed the wall or bounced',
  },
  {
    name: 'attachment swap only in home',
    run: () => {
      const g = window.__game; g.start('training'); g.paused = true; g.swapAttachment('pusher');
      const inHome = g.robotHome();
      g.swapAttachment('lifter');
      const t1 = g.robot.attachmentType;
      g.placeRobot(0, 0, 0);
      g.swapAttachment('gripper');
      const t2 = g.robot.attachmentType;
      g.simulate(1.0, ['KeyE']);
      const lift = g.robot.attachment.lift;
      return { inHome, t1, t2, lift };
    },
    check: (r) => (r.inHome === 'left' && r.t1 === 'lifter' && r.t2 === 'lifter' && near(r.lift, 0.09, 0.005)) || 'swap rules broken',
  },
  {
    name: 'restart restores robot, tokens and timer',
    run: () => {
      const g = window.__game; g.start('competition'); g.paused = true; g.swapAttachment('pusher');
      g.simulate(3.2, []);            // countdown
      g.simulate(0.15, ['KeyW']);
      g.interrupt();                   // still in home -> no token lost
      const t0 = g.tokens;
      g.placeRobot(0, 0, 0);
      g.interrupt();                   // outside home -> -1 token
      const t1 = g.tokens;
      g.restart(); g.paused = true;
      return { t0, t1, tokens: g.tokens, time: g.timeLeft, x: g.robot.position.x, z: g.robot.position.z, phase: g.phase };
    },
    check: (r) => (r.t0 === 6 && r.t1 === 5 && r.tokens === 6 && r.time === 150 && near(r.x, -0.8, 0.01) && near(r.z, 0.4, 0.01) && r.phase === 'countdown') || 'restart incomplete',
  },
  {
    name: 'competition: timer runs out, robot stops, result saved',
    run: () => {
      const g = window.__game;
      let results = null;
      g.on('results', (s) => { results = s; });
      localStorage.removeItem('miras-bioglow.records.v1');
      g.start('competition'); g.paused = true;
      g.simulate(3.2, []);
      g.simulate(150.5, ['KeyW']);
      const phase = g.phase, enabled = g.robot.enabled;
      g.simulate(1.0, ['KeyW']);
      const speed = g.robot.speed;
      return new Promise((resolve) => setTimeout(() => resolve({
        phase, enabled, speed, results: results && results.total,
        saved: JSON.parse(localStorage.getItem('miras-bioglow.records.v1') || '[]').length,
      }), 300));
    },
    check: (r) => (r.phase === 'ended' && r.enabled === false && Math.abs(r.speed) < 0.01 && r.results >= 70 && r.saved === 1) || 'match end flow broken',
  },
];

// ------------------------------------------------------------ missions
import { STAGE2 } from './missions-stage2.mjs';
import { STAGE3 } from './missions-stage3.mjs';
import { EASY } from './easy-mode.mjs';

CASES.push(
  {
    name: 'M03: proximity alone scores nothing',
    run: () => {
      const g = window.__game; g.start('training'); g.paused = true; g.swapAttachment('pusher');
      g.placeRobot(-0.74, -0.10, Math.PI / 2);
      g.simulate(1.0, []);
      const m = g.lastScore.missions.find((x) => x.id === 'm03');
      return { points: m.points };
    },
    check: (r) => r.points === 0 || 'points for proximity',
  },
  {
    name: 'M03: gentle push on the lever: flag down, rock falls back = 30',
    run: () => {
      const g = window.__game; g.start('training'); g.paused = true; g.swapAttachment('pusher');
      g.placeRobot(-0.70, -0.10, Math.PI / 2);   // facing west towards the lever
      g.simulate(0.3, ['KeyE']);                  // lift the plate above the base frame
      const inst = g.missions.instances.find((i) => i.def.id === 'm03');
      let maxAngle = 0, t = 0;
      while (t < 6 && inst.logic.state().leverAngle < 0.6) { g.simulate(0.05, ['KeyW', 'ShiftLeft']); t += 0.05; maxAngle = Math.max(maxAngle, inst.logic.state().rockAngle); }
      g.simulate(0.8, ['KeyS']);
      g.simulate(2.0, []);
      const s = inst.logic.state();
      const m = g.lastScore.missions.find((x) => x.id === 'm03');
      return { maxAngle, t, ...s, points: m.points };
    },
    check: (r) => (r.maxAngle > 0.7 && r.released && r.flagAngle < -1.1 && Math.abs(r.rockAngle) < 0.06 && r.points === 30) || 'flip failed',
  },
  {
    name: 'M03: full push flips the rock over centre: it stays (20, no bonus)',
    run: () => {
      const g = window.__game; g.start('training'); g.paused = true; g.swapAttachment('pusher');
      g.placeRobot(-0.70, -0.10, Math.PI / 2);
      const inst = g.missions.instances.find((i) => i.def.id === 'm03');
      g.simulate(0.3, ['KeyE']);
      g.simulate(2.0, ['KeyW']);
      g.simulate(0.6, ['KeyW'], { action: true });   // extend the pusher plate
      g.simulate(0.8, ['KeyS']);
      g.simulate(2.0, []);
      const m = g.lastScore.missions.find((x) => x.id === 'm03');
      return { ...inst.logic.state(), points: m.points };
    },
    check: (r) => (r.rockAngle > 1.55 && r.points === 20) || 'expected rock to stay flipped',
  },
);
CASES.push(...STAGE2);
CASES.push(...STAGE3);

// ------------------------------------------------------------ isolation
// Every mission module must load, build and score on its own (?missions=mXX).
for (const id of ['m01', 'm02', 'm03', 'm04', 'm05', 'm06', 'm07', 'm08', 'm09', 'm10', 'm11', 'm12', 'm13', 'm14', 'm15']) {
  CASES.push({
    name: `isolated module ${id} loads, simulates and scores`,
    query: `missions=${id}`,
    run: () => {
      const g = window.__game; g.start('training'); g.paused = true;
      g.simulate(1.0, []);
      g.restart(); g.paused = true;
      g.simulate(0.5, []);
      return { ids: g.missions.instances.map((i) => i.def.id), items: g.lastScore.missions[0]?.items.length, total: g.lastScore.total };
    },
    check: (r) => (r.ids.length === 1 && r.items > 0 && r.total >= 70) || 'module failed in isolation',
  });
}
CASES.push(...EASY);
