// Stage 3 mission tests. Same conventions as cases.mjs.
export const STAGE3 = [
  {
    name: 'M01: launch lever sends the drone up = 20',
    run: () => {
      const g = window.__game; g.start('training'); g.paused = true; g.swapAttachment('pusher');
      const inst = g.missions.instances.find((i) => i.def.id === 'm01');
      const s0 = inst.logic.state();
      g.placeRobot(-0.01, 0.284, Math.PI);
      let t = 0; while (t < 3 && !inst.logic.state().launched) { g.simulate(0.05, ['KeyW', 'ShiftLeft']); t += 0.05; }
      g.simulate(0.8, ['KeyS']);
      g.simulate(2.0, []);
      const m = g.lastScore.missions.find((x) => x.id === 'm01');
      return { s0, t, ...inst.logic.state(), points: m.points, blocked: m.blocked };
    },
    check: (r) => (r.s0.droneOnMat && r.launched && !r.droneOnMat && r.points === 20) || 'drone not launched',
  },
  {
    name: 'M01: lifter flips the LiDAR map onto the survey area (+10)',
    run: () => {
      const g = window.__game; g.start('training'); g.paused = true; g.swapAttachment('lifter');
      const inst = g.missions.instances.find((i) => i.def.id === 'm01');
      // drone first (counts as precondition for the bonus)
      const h = 2.071, c = Math.cos(0.5), s = Math.sin(0.5);
      const local = 0.27;
      g.placeRobot(0.081 + local * c, 0.328 - local * s, h);
      g.simulate(0.6, ['KeyW', 'ShiftLeft']);
      g.simulate(0.6, ['KeyE']);
      g.simulate(1.0, ['KeyE', 'KeyW', 'ShiftLeft']);
      g.simulate(0.5, ['KeyW', 'ShiftLeft'], { action: true });
      g.simulate(0.8, ['KeyS']);
      g.simulate(1.5, ['KeyQ']);
      const st = inst.logic.state();
      return { map: st.map, marker: st.marker };
    },
    check: (r) => (r.map > 2.6 && r.marker) || 'map not flipped onto the survey area',
  },
  {
    name: 'M04: gripper takes one leaf away by its loop = 10',
    run: () => {
      const g = window.__game; g.start('training'); g.paused = true; g.swapAttachment('gripper');
      const inst = g.missions.instances.find((i) => i.def.id === 'm04');
      g.placeRobot(-0.68, -0.432, Math.PI / 2);
      let t = 0; while (t < 2 && g.robot.position.x > -0.712) { g.simulate(0.02, ['KeyW', 'ShiftLeft']); t += 0.02; }
      g.simulate(0.5, [], { action: true });
      const held = g.robot.attachment.status().action;
      g.simulate(0.3, ['KeyE']);
      g.simulate(0.7, ['KeyS']);
      g.simulate(0.6, [], { action: true });
      g.simulate(1.0, ['KeyS']);
      g.simulate(1.0, []);
      const m = g.lastScore.missions.find((x) => x.id === 'm04');
      return { held, ...inst.logic.state(), points: m.points };
    },
    check: (r) => (r.held === 'holding' && r.n === 1 && r.inHabitat && r.katydidHome && r.points === 10) || 'leaf not removed cleanly',
  },
  {
    name: 'M06: gentle push brings the ant home with all fragments = 30',
    run: () => {
      const g = window.__game; g.start('training'); g.paused = true; g.swapAttachment('pusher');
      const inst = g.missions.instances.find((i) => i.def.id === 'm06');
      g.placeRobot(0.50, -0.181, 0);
      g.simulate(1.2, ['KeyW', 'ShiftLeft']);
      g.simulate(0.6, ['KeyS']);
      g.simulate(1.5, []);
      const m = g.lastScore.missions.find((x) => x.id === 'm06');
      return { ...inst.logic.state(), points: m.points };
    },
    check: (r) => (r.slide > 0.068 && !r.scattered && r.points === 30) || 'gentle ant failed',
  },
  {
    name: 'M06: ramming the ant scatters fragments (< 30)',
    run: () => {
      const g = window.__game; g.start('training'); g.paused = true; g.swapAttachment('pusher');
      const inst = g.missions.instances.find((i) => i.def.id === 'm06');
      g.placeRobot(0.50, -0.05, 0);
      g.simulate(1.0, ['KeyW']);
      g.simulate(0.6, ['KeyS']);
      g.simulate(2.0, []);
      const m = g.lastScore.missions.find((x) => x.id === 'm06');
      return { ...inst.logic.state(), points: m.points };
    },
    check: (r) => (r.scattered && r.points < 30) || 'expected scattered fragments',
  },
  {
    name: 'M07: push the mycelium fully out = 20 (bonus unavailable)',
    run: () => {
      const g = window.__game; g.start('training'); g.paused = true; g.swapAttachment('pusher');
      const inst = g.missions.instances.find((i) => i.def.id === 'm07');
      g.placeRobot(0.635, -0.262, 0);
      g.simulate(1.5, ['KeyW']);
      g.simulate(0.8, ['KeyS']);
      g.simulate(1.0, []);
      const m = g.lastScore.missions.find((x) => x.id === 'm07');
      return { ...inst.logic.state(), points: m.points, note: m.note };
    },
    check: (r) => (r.slide >= 0.055 && r.points === 20 && r.note === 'notes.m07noOpponent') || 'mycelium not extended',
  },
  {
    name: 'M09: lever raises the platform (10), trigger deploys the camera trap (10)',
    run: () => {
      const g = window.__game; g.start('training'); g.paused = true; g.swapAttachment('pusher');
      const inst = g.missions.instances.find((i) => i.def.id === 'm09');
      g.placeRobot(-0.45, -0.266, 0);
      g.simulate(1.2, ['KeyW', 'ShiftLeft']);
      g.simulate(0.6, ['KeyS']);
      g.placeRobot(-0.352, -0.266, 0);
      g.simulate(1.2, ['KeyW', 'ShiftLeft']);
      g.simulate(0.6, ['KeyS']);
      g.simulate(1.5, []);
      const m = g.lastScore.missions.find((x) => x.id === 'm09');
      return { ...inst.logic.state(), points: m.points, items: m.items.map((i) => i.id + ':' + i.done) };
    },
    check: (r) => (r.platform >= 0.035 && r.camera >= 1.2 && r.points >= 20) || 'platform/camera failed',
  },
  {
    name: 'M09: gripper lifts the seed off the tree (+10)',
    run: () => {
      const g = window.__game; g.start('training'); g.paused = true; g.swapAttachment('gripper');
      const inst = g.missions.instances.find((i) => i.def.id === 'm09');
      g.placeRobot(-0.40, -0.25, 0);
      g.simulate(0.33, ['KeyE']);
      let t = 0; while (t < 2 && g.robot.position.z > -0.298) { g.simulate(0.02, ['KeyW', 'ShiftLeft']); t += 0.02; }
      g.simulate(0.5, [], { action: true });
      const held = g.robot.attachment.status().action;
      g.simulate(0.15, ['KeyE']);
      g.simulate(0.8, ['KeyS']);
      g.simulate(0.6, [], { action: true });
      g.simulate(1.0, ['KeyS']);
      g.simulate(0.5, []);
      const m = g.lastScore.missions.find((x) => x.id === 'm09');
      return { held, ...inst.logic.state(), items: m.items.map((i) => i.id + ':' + i.done) };
    },
    check: (r) => (r.held === 'holding' && r.seedOnTree === false) || 'seed still on the tree',
  },
  {
    name: 'M08: gripper unhooks the vine, it drops onto the mat = 30',
    run: () => {
      const g = window.__game; g.start('training'); g.paused = true; g.swapAttachment('gripper');
      const inst = g.missions.instances.find((i) => i.def.id === 'm08');
      g.placeRobot(-0.314, -0.27, 0);
      g.simulate(0.12, ['KeyE']);
      let t = 0; while (t < 2 && g.robot.position.z > -0.326) { g.simulate(0.02, ['KeyW', 'ShiftLeft']); t += 0.02; }
      g.simulate(0.5, [], { action: true });
      const held = g.robot.attachment.status().action;
      g.simulate(0.5, ['KeyE']);
      g.simulate(0.8, ['KeyS']);
      g.simulate(0.8, [], { action: true });
      g.simulate(1.0, ['KeyS']);
      g.simulate(1.0, []);
      const m = g.lastScore.missions.find((x) => x.id === 'm08');
      return { held, ...inst.logic.state(), points: m.points };
    },
    check: (r) => (r.held === 'holding' && r.onMat && r.points === 30) || 'vine not on the mat',
  },
  {
    name: 'M12: lifter raises the cane against the tree (20)',
    run: () => {
      const g = window.__game; g.start('training'); g.paused = true; g.swapAttachment('lifter');
      const inst = g.missions.instances.find((i) => i.def.id === 'm12');
      g.placeRobot(0.91, 0.08, 0);
      g.simulate(0.4, ['KeyW', 'ShiftLeft']);
      g.simulate(0.6, ['KeyE']);
      g.simulate(1.2, ['KeyE', 'KeyW', 'ShiftLeft']);
      g.simulate(0.4, ['KeyW', 'ShiftLeft'], { action: true });
      g.simulate(0.8, ['KeyS']);
      g.simulate(1.0, []);
      const m = g.lastScore.missions.find((x) => x.id === 'm12');
      return { ...inst.logic.state(), items: m.items.map((i) => i.id + ':' + i.done), points: m.points };
    },
    check: (r) => (r.cane >= 1.35 && r.caneTouchesTree && r.points >= 20) || 'cane not raised',
  },
  {
    name: 'M12: gripper drops the support tie around the post (10)',
    run: () => {
      const g = window.__game; g.start('training'); g.paused = true; g.swapAttachment('gripper');
      const inst = g.missions.instances.find((i) => i.def.id === 'm12');
      const hx = 0.895 - 0.07 + 0.0165;
      g.placeRobot(hx, 0.02, 0);
      let t = 0; while (t < 2 && g.robot.position.z > -0.024) { g.simulate(0.02, ['KeyW', 'ShiftLeft']); t += 0.02; }
      g.simulate(0.5, [], { action: true });
      const held = g.robot.attachment.status().action;
      g.simulate(0.6, ['KeyE']);
      // drive on until the ring is over the post (post z = -0.18 - 0.06)
      const target = -0.24 + 0.106;
      t = 0; while (t < 4 && g.robot.position.z > target) { g.simulate(0.02, ['KeyW', 'ShiftLeft']); t += 0.02; }
      g.simulate(0.3, []);
      g.simulate(0.6, [], { action: true });
      g.simulate(0.6, ['KeyS']);
      g.simulate(1.0, []);
      const m = g.lastScore.missions.find((x) => x.id === 'm12');
      return { held, robotZ: g.robot.position.z, ...inst.logic.state(), items: m.items.map((i) => i.id + ':' + i.done) };
    },
    check: (r) => (r.held === 'holding' && r.tieAround) || 'tie not around the post',
  },
  {
    name: 'M13: gripper picks up the keystone in home; trees raised + keystone on platform = 30',
    run: () => {
      const g = window.__game; g.start('training'); g.paused = true; g.swapAttachment('gripper');
      const inst = g.missions.instances.find((i) => i.def.id === 'm13');
      const kk = inst.kits.find((k) => k.place.meta.x === -0.95);
      const keystone = kk.bodies.keystone;
      // pick up the keystone in home
      g.placeRobot(-0.80, 0.505, Math.PI / 2);
      let t = 0; while (t < 2 && g.robot.position.x > -0.844) { g.simulate(0.02, ['KeyW', 'ShiftLeft']); t += 0.02; }
      g.simulate(0.5, [], { action: true });
      const held = g.robot.attachment.status().action;
      g.simulate(0.4, ['KeyE']);
      const lifted = keystone.translation().y;
      g.simulate(0.5, [], { action: true });
      g.simulate(0.5, ['KeyS']);
      const s0 = g.lastScore.missions.find((x) => x.id === 'm13').points;
      // raise the young trees with the lever (farm dock, front = south)
      g.placeRobot(0.03, 0.12, 0);
      g.simulate(1.2, ['KeyW', 'ShiftLeft']);
      g.simulate(0.6, ['KeyS']);
      // keystone delivered onto the platform (teleport = the drive from home)
      const p = inst.kits[0].place.point([0, 0.03, 0.012]);
      keystone.setTranslation({ x: p.x, y: p.y + 0.01, z: p.z }, true);
      keystone.setLinvel({ x: 0, y: 0, z: 0 }, true);
      g.simulate(1.0, []);
      const m = g.lastScore.missions.find((x) => x.id === 'm13');
      return { held, lifted, s0, ...inst.logic.state(), points: m.points };
    },
    check: (r) => (r.held === 'holding' && r.lifted > 0.03 && r.s0 === 0 && r.trees >= 1.2 && r.onPlatform && r.points === 30) || 'keystone mission failed',
  },
  {
    name: 'M14: seeds dropped into the station: contained + touching the mat',
    run: () => {
      const g = window.__game; g.start('training'); g.paused = true; g.swapAttachment('pusher');
      const inst = g.missions.instances.find((i) => i.def.id === 'm14');
      // release the seeds first (M02 trigger)
      g.placeRobot(-0.37, 0.222, 0);
      g.simulate(1.0, ['KeyW', 'ShiftLeft']);
      g.simulate(0.6, ['KeyS']);
      g.simulate(1.0, []);
      const seeds = g.missions.shared.seeds;
      const k = inst.kits[0];
      [[-0.03, 0.06, -0.021], [0.012, 0.045, 0.0], [0.03, 0.06, 0.021]].forEach((loc, i) => {
        const p = k.place.point(loc);
        seeds[i].setTranslation({ x: p.x, y: p.y, z: p.z }, true);
        seeds[i].setLinvel({ x: 0, y: 0, z: 0 }, true);
      });
      g.simulate(1.5, []);
      const m = g.lastScore.missions.find((x) => x.id === 'm14');
      return { ...inst.logic.state(), points: m.points };
    },
    check: (r) => (r.inside === 3 && r.onMat >= 2 && r.points >= 25) || 'station scoring wrong',
  },
  {
    name: 'M15 (mine dock): push lever+hatch, then skylight = 40 with environmental bonus',
    run: () => {
      const g = window.__game; g.start('training'); g.paused = true; g.swapAttachment('pusher');
      const inst = g.missions.instances.find((i) => i.def.id === 'm15');
      g.placeRobot(0.76, -0.325, -Math.PI / 4);
      g.simulate(0.65, ['KeyE']);                 // skylight first (plate above the lever)
      g.simulate(1.4, ['KeyW', 'ShiftLeft']);
      g.simulate(0.6, ['KeyS', 'ShiftLeft']);
      const mid = { ...inst.logic.state() };
      g.simulate(0.7, ['KeyQ']);
      g.simulate(1.4, ['KeyW', 'ShiftLeft']);     // then lever + push-to-open hatch
      g.simulate(0.8, ['KeyS']);
      g.simulate(1.5, []);
      const m = g.lastScore.missions.find((x) => x.id === 'm15');
      return { mid, ...inst.logic.state(), points: m.points, blocked: m.blocked };
    },
    check: (r) => (r.dock === 'mine' && r.canopy && r.hatch && r.skylight && r.points === 40) || 'building mission failed',
  },
];
