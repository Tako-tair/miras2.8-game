// Game orchestration: fixed-step simulation loop, match modes, restart,
// interruption (precision tokens), attachment swaps in home, scoring.
import * as THREE from 'three';
import { Renderer } from '../core/renderer.js';
import { Physics } from '../core/physics.js';
import { Assets } from '../core/assets.js';
import { Input } from '../core/input.js';
import { CameraRig } from '../core/cameras.js';
import { Field } from '../field/field.js';
import { START, inHome, LAUNCH } from '../field/layout.js';
import { Robot } from '../robot/robot.js';
import { MissionManager } from '../missions/manager.js';
import { loadMissionDefs } from '../missions/index.js';
import { computeScore } from './scoring.js';
import { Effects } from '../core/fx.js';
import { Sound } from './audio.js';
import { Achievements } from './achievements.js';

export const MATCH_TIME = 150;   // 2.5 minutes (RGR)
export const EASY_MATCH_TIME = 180;
export const VERSION = '0.1.0';
const STEP = 1 / 120;

// Practice start poses (x, z, heading, attachment) in front of each mission.
const PRACTICE = {
  m01: [-0.01, 0.30, Math.PI, 'pusher'],
  m02: [-0.37, 0.24, 0, 'pusher'],
  m03: [-0.68, -0.10, Math.PI / 2, 'pusher'],
  m04: [-0.66, -0.432, Math.PI / 2, 'gripper'],
  m05: [-0.63, -0.30, 0, 'pusher'],
  m06: [0.50, -0.17, 0, 'pusher'],
  m07: [0.635, -0.25, 0, 'pusher'],
  m08: [-0.314, -0.25, 0, 'gripper'],
  m09: [-0.45, -0.25, 0, 'pusher'],
  m10: [-0.20, -0.25, 0, 'pusher'],
  m11: [0.334, 0.19, 0, 'pusher'],
  m12: [0.91, 0.09, 0, 'lifter'],
};
const MAX_STEPS = 8;

export class Game {
  constructor(container, settings) {
    this.container = container;
    this.settings = settings;
    this.mode = 'training';
    this.phase = 'menu';          // menu | countdown | running | ended
    this.paused = true;
    this.timeLeft = MATCH_TIME;
    this.tokens = 6;
    this.config = { side: 'left', docks: { mine: 'm15', city: 'm14', farm: 'm13' }, team: 'Miras Robotics', difficulty: settings.difficulty || 'easy' };
    this.listeners = {};
    this.lastScore = null;
    this.simTime = 0;
    this.stats = { fps: 0, frameMs: 0, physicsMs: 0 };
    this.sound = new Sound();
    this.achievements = new Achievements();
    this.usedAttachments = new Set();
    this.onFrame = null;
  }

  on(evt, fn) { (this.listeners[evt] ||= []).push(fn); }
  emit(evt, data) { (this.listeners[evt] || []).forEach((fn) => fn(data)); }

  async init(onProgress) {
    const params = new URLSearchParams(location.search);
    this.renderer = new Renderer(this.container, this.settings.quality);
    this.renderer.autoScale = this.settings.autoRes;
    onProgress?.(0.05, 'physics');
    await Physics.init();
    this.physics = new Physics({ timestep: STEP });
    this.assets = new Assets(this.renderer);
    this.input = new Input();
    this.cameraRig = new CameraRig(this.renderer.camera, this.container);
    this.cameraRig.settings.followDistance = this.settings.followDistance;
    this.cameraRig.settings.smoothing = this.settings.smoothing;
    this.cameraRig.setFov(this.settings.fov);
    this.field = new Field(this.renderer);
    this.fx = new Effects(this.renderer, document.getElementById('hud'));
    this.fx.robotRef = null;
    onProgress?.(0.15, 'models');
    this.robot = new Robot(this.renderer);
    await this.robot.load(this.assets);
    const filter = params.get('missions')?.split(',').map((s) => s.trim().toLowerCase());
    this.missionDefs = await loadMissionDefs(filter);
    this.missions = new MissionManager(this.renderer, this.assets, this.missionDefs);
    // loose equipment (e.g. the team's keystone species model) counts as equipment
    this.extraEquipment = () => this.missions.shared.equipment || [];
    this.assets.onProgress = (a, b) => onProgress?.(0.2 + 0.7 * (a / Math.max(1, b)), 'models');
    await this.missions.loadVisuals(this.config);
    onProgress?.(0.92, 'field');
    await this.field.buildMat(this.renderer.q.matTex, this.missions.footprints(this.config));
    this.reset();
    this.cameraRig.setMode(this.settings.camera || 'follow');
    this.cameraRig.snapFollow(this.robot.pose);
    onProgress?.(1, 'ready');
    this._last = performance.now();
    // own rAF loop: the WebGLRenderer can be recreated when the quality changes
    const loop = () => { requestAnimationFrame(loop); this.frame(); };
    requestAnimationFrame(loop);
  }

  // ------------------------------------------------------------------ state
  reset() {
    this.physics.create();
    const ground = this.field.createPhysics(this.physics);
    this.ground = ground;
    const easy = this.easy;
    this.missions.build(this.physics, ground, { easy });
    this.robot.easy = easy;
    this.robot.speedScale = easy ? 0.85 : 1;
    this.robot.turnScale = easy ? 0.7 : 1;
    this.robot.enabled = true;
    this.robot.createPhysics(this.physics, START[this.config.side]);
    this.robot.attachment?.reset();
    this.tokens = 6;
    this.timeLeft = this.matchTime;
    this.simTime = 0;
    this.lastScore = null;
    this.acc = 0;
    // let mission models settle for a moment so nothing starts moving at launch
    for (let i = 0; i < 30; i++) { this.missions.step(STEP); this.physics.step(); }
    this.robot.postPhysics(0);
    this.physics.tracked.forEach((t) => t.body.isDynamic() && this.physics.snap(t.body));
    this.updateScore(true);
    this.emit('reset');
  }

  /** Start a match in the chosen mode (from the menu or "again"). */
  start(mode = this.mode, { intro = false } = {}) {
    this.mode = mode;
    this.reset();
    this.paused = false;
    this.cameraRig.snapFollow(this.robot.pose);
    if (intro) this.cameraRig.intro();
    this.usedAttachments = new Set([this.robot.attachmentType]);
    this.fx.clearComplete();
    if (mode === 'competition') {
      this.phase = 'countdown';
      this.countdown = 3;
      this.robot.enabled = false;
      this.emit('countdown', 3);
    } else {
      this.phase = 'running';
    }
    this.emit('start', mode);
  }

  restart() { this.start(this.mode); this.emit('toast', { key: 'toast.restarted' }); }

  setPaused(p) { this.paused = p; this.emit('pause', p); }

  async setDocks(docks) {
    this.config.docks = { ...docks };
    await this.missions.loadVisuals(this.config);
    await this.field.buildMat(this.renderer.q.matTex, this.missions.footprints(this.config));
    this.reset();
  }

  async setQuality(q) {
    const prevTex = this.renderer.q.matTex;
    this.renderer.setQuality(q);
    if (this.renderer.q.matTex !== prevTex) await this.field.buildMat(this.renderer.q.matTex, this.missions.footprints(this.config));
  }

  setSide(side) { this.config.side = side; }

  // ----------------------------------------------------------------- frame
  frame() {
    const now = performance.now();
    const dt = Math.min(0.1, (now - this._last) / 1000);
    this._last = now;
    this._handleActions();

    const t0 = performance.now();
    if (!this.paused) this._simulate(dt);
    const t1 = performance.now();

    this.physics.syncVisuals(this.paused ? 1 : this.acc / STEP);
    this.robot.updateVisual();
    if (this.phase === 'menu') this._menuOrbit(dt);
    else this.cameraRig.update(dt, this.robot.pose);
    this.renderer.tick(now / 1000);
    this.field.animate(now / 1000);
    const driving = this.phase === 'running' && !this.paused && this.robot.enabled;
    this.sound.motor(driving ? this.robot.speed : 0, driving ? this.robot.turnRate : 0, driving ? this.input.lift : 0);
    this.onFrame?.(dt);
    this.fx.update(dt, this.renderer.camera, now / 1000);
    this.renderer.render();
    this.renderer.adapt(dt);

    // stats
    this.stats.frameMs = this.stats.frameMs * 0.9 + (now - (this._prevNow || now)) * 0.1;
    this._prevNow = now;
    this.stats.physicsMs = this.stats.physicsMs * 0.9 + (t1 - t0) * 0.1;
    this.stats.fps = 1000 / Math.max(1, this.stats.frameMs);
    this._uiTimer = (this._uiTimer || 0) + dt;
    if (this._uiTimer > 0.2) { this._uiTimer = 0; this.emit('tick'); }
  }

  /** Slow cinematic orbit around the field behind the main menu. */
  _menuOrbit(dt) {
    this._orbit = (this._orbit || 0.6) + dt * 0.06;
    const a = this._orbit, cam = this.renderer.camera;
    cam.position.set(Math.sin(a) * 1.75, 0.78 + Math.sin(a * 0.7) * 0.12, Math.cos(a) * 1.3);
    cam.lookAt(0, 0.02, 0);
  }

  _simulate(dt) {
    this.acc += dt;
    let steps = 0;
    while (this.acc >= STEP && steps < MAX_STEPS) {
      this._step(STEP);
      this.acc -= STEP;
      steps++;
    }
    if (steps === MAX_STEPS) this.acc = Math.min(this.acc, STEP);
    this._scoreTimer = (this._scoreTimer || 0) + dt;
    if (this._scoreTimer > 0.25) { this._scoreTimer = 0; this.updateScore(); }
  }

  _step(dt) {
    if (this.phase === 'countdown') {
      const before = Math.ceil(this.countdown);
      this.countdown -= dt;
      if (Math.ceil(this.countdown) !== before) this.emit('countdown', Math.max(0, Math.ceil(this.countdown)));
      if (this.countdown <= 0) {
        this.phase = 'running';
        this.robot.enabled = true;
        this.emit('countdown', 0);
        this.emit('go');
      }
    }
    if (this.phase === 'running' && this.mode === 'competition') {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) { this.timeLeft = 0; this._endMatch(); }
    }
    if (this.phase === 'ended') {
      this._settle -= dt;
      if (this._settle <= 0 && !this._finalized) this._finalize();
    }
    this.simTime += dt;
    this.robot.prePhysics(dt, this.input);
    this.missions.step(dt);
    this.physics.step();
    this.robot.postPhysics(dt);
    if (this.robot.position.y < -0.3) this._rescueRobot();
  }

  _handleActions() {
    for (const a of this.input.consume()) {
      switch (a) {
        case 'menu': this.emit('menu'); break;
        case 'fullscreen': this.emit('fullscreen'); break;
        case 'missions': this.emit('missionsPanel'); break;
        case 'camera': this.emit('camera', this.cameraRig.toggle()); break;
        case 'topView': this.cameraRig.topView(); this.emit('camera', 'free'); break;
        default:
          if (this.paused) break;
          if (a === 'restart') this.restart();
          else if (a === 'action') { this.robot.action(); this.sound.click(); }
          else if (a === 'interrupt') this.interrupt();
          else if (a.startsWith('attach')) this.swapAttachment(['none', 'pusher', 'lifter', 'gripper'][+a.slice(6)]);
      }
    }
  }

  // ------------------------------------------------------------ rules
  /** Which home area (left/right) the robot is completely inside, or null. */
  robotHome() {
    const pts = this.robot.footprint();
    for (const side of ['left', 'right']) if (pts.every(([x, z]) => inHome(side, x, z))) return side;
    return null;
  }

  robotPartlyHome() {
    const pts = this.robot.footprint();
    for (const side of ['left', 'right']) if (pts.some(([x, z]) => inHome(side, x, z))) return side;
    return null;
  }

  swapAttachment(type) {
    if (!type || type === this.robot.attachmentType) return;
    if (this.phase === 'ended') return;
    if (!this.easy && !this.robotHome()) { this.emit('toast', { key: 'toast.swapHomeOnly', warn: true }); this.sound.warn(); return; }
    this.robot.setAttachment(type);
    this.usedAttachments.add(type);
    this.sound.click();
    this.emit('attachment', type);
  }

  /** Technicians interrupt the robot and bring it back to home (RGR rules 15, 17). */
  interrupt() {
    if (this.phase !== 'running') return;
    const home = this.robotHome();
    const partly = this.robotPartlyHome();
    const held = this.robot.attachment?.held?.body;
    const heldOutside = held && !this._bodyInHome(held);
    let side = this.config.side;
    if (!home) {
      if (this.tokens > 0 && this.mode === 'competition' && !this.easy) { this.tokens--; this.sound.warn(); }
      side = partly || this.config.side;
      const lost = this.mode === 'competition' && !this.easy;
      this.emit('toast', { key: lost ? 'toast.tokenLost' : 'toast.interrupted', warn: lost });
    } else {
      side = home;
    }
    this.robot.attachment?.release?.();
    if (heldOutside) this._handToReferee(held);
    this._placeRobot(START[side]);
    this.updateScore(true);
  }

  _bodyInHome(body) {
    const p = body.translation();
    return inHome('left', p.x, p.z) || inHome('right', p.x, p.z);
  }

  _handToReferee(body) {
    body.setTranslation({ x: 0, y: -2, z: 0 }, false);
    body.setEnabled(false);
    const t = this.physics.tracked.find((x) => x.body === body);
    if (t?.node) t.node.visible = false;
  }

  _placeRobot(pose) {
    const b = this.robot.body;
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), pose.heading);
    b.setTranslation({ x: pose.x, y: 0.003, z: pose.z }, true);
    b.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true);
    b.setLinvel({ x: 0, y: 0, z: 0 }, true);
    b.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.robot.cmdL = this.robot.cmdR = 0;
    this.robot.attachment?.snapToRobot();
    this.physics.snap(b);
    this.robot.postPhysics(0);
    this.cameraRig.snapFollow(this.robot.pose);
  }

  _rescueRobot() {
    this.emit('toast', { key: 'toast.rescued', warn: true });
    this._placeRobot(START[this.config.side]);
  }

  _endMatch() {
    this.phase = 'ended';
    this.robot.enabled = false;   // technicians stop the robot (RGR rule 21)
    this._settle = 0.8;           // let moving objects come to rest before scoring
    this._finalized = false;
    this.emit('timeUp');
  }

  async _finalize() {
    this._finalized = true;
    const score = this.updateScore(true);
    this.paused = true;
    this.emit('results', score);
  }

  /** Computes the current score from the field state. */
  updateScore(force = false) {
    if (!force && this.phase === 'ended' && this._finalized) return this.lastScore;
    const equipment = this.robot.colliders().concat(this.extraEquipment?.() || []);
    const score = computeScore({
      missions: this.missions, physics: this.physics, equipment,
      tokens: this.tokens, inspection: true,
    });
    this.lastScore = score;
    this.emit('score', score);
    return score;
  }

  get launchAreas() { return LAUNCH; }

  /** 'easy' (default, for kids) or 'normal' (FLL rules as written). */
  get easy() { return this.config.difficulty !== 'normal'; }
  get matchTime() { return this.easy ? EASY_MATCH_TIME : MATCH_TIME; }
  setDifficulty(d) { this.config.difficulty = d === 'normal' ? 'normal' : 'easy'; }

  /** Training helper: put the robot in front of a mission with a suitable attachment. */
  practice(id) {
    if (this.mode !== 'training' || this.phase !== 'running') return false;
    const fixed = PRACTICE[id];
    let pose, att;
    if (fixed) [pose, att] = [{ x: fixed[0], z: fixed[1], heading: fixed[2] }, fixed[3]];
    else {
      const def = this.missionDefs.find((d) => d.id === id);
      const P = this.missions.placementsOf(def, this.config).main;
      const p = P.point([0, 0, 0.2]);
      pose = { x: p.x, z: p.z, heading: P.ry };
      att = id === 'm14' ? 'gripper' : 'pusher';
    }
    if (att !== this.robot.attachmentType) { this.robot.setAttachment(att); this.usedAttachments.add(att); }
    this._placeRobot(pose);
    this.robot.attachment?.reset();
    this.cameraRig.setMode('follow');
    this.cameraRig.snapFollow(this.robot.pose);
    this.sound.click();
    this.emit('camera', 'follow');
    return true;
  }

  // ------------------------------------------------------------- testing
  /** Deterministic fixed-step simulation for automated tests (ignores real time). */
  simulate(seconds, keys = [], { action = false } = {}) {
    const prev = this.input.down;
    this.input.down = new Set(keys);
    if (action) this.robot.action();
    const n = Math.round(seconds / STEP);
    for (let i = 0; i < n; i++) this._step(STEP);
    this.input.down = prev;
    return this.updateScore(true);
  }

  /** Places the robot at a pose (tests / debugging). */
  placeRobot(x, z, heading) { this._placeRobot({ x, z, heading }); }
}
