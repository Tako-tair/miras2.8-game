// SPIKE Prime drive base with two driven wheels and a ball caster.
// Visual model (GLB) and physics colliders are separate. Driving uses a
// differential-drive model: each wheel's commanded speed ramps with motor
// acceleration limits, and the resulting chassis velocity is applied through a
// traction limit (tyre friction), so the robot slows down when pushing heavy
// objects and is stopped by walls and fixed mission models.
import * as THREE from 'three';
import { RAPIER, COLLISION } from '../core/physics.js';
import { part } from '../core/assets.js';
import { ROBOT } from './robot-spec.js';
import { Pusher } from './attachments/pusher.js';
import { Lifter } from './attachments/lifter.js';
import { Gripper } from './attachments/gripper.js';
import { buildTeamBadge } from './team-badge.js';

const ATTACHMENT_CLASSES = { pusher: Pusher, lifter: Lifter, gripper: Gripper };
export const ATTACHMENT_TYPES = ['pusher', 'lifter', 'gripper'];

const _q = new THREE.Quaternion();
const _f = new THREE.Vector3();

export class Robot {
  constructor(renderer) {
    this.renderer = renderer;
    this.visual = new THREE.Group();
    this.visual.name = 'robot-root';
    this.models = {};
    this.attachment = null;
    this.attachmentType = 'pusher';
    this.body = null;
    this.physics = null;
    this.enabled = true;
    this.speedScale = 1;   // difficulty: easy mode drives a bit slower and turns gentler
    this.turnScale = 1;
    this.cmdL = 0; this.cmdR = 0;   // commanded wheel surface speeds (m/s)
    this.wheelAngleL = 0; this.wheelAngleR = 0;
    this.speed = 0; this.turnRate = 0;
    this.heading = 0;
    this.position = new THREE.Vector3();
  }

  async load(assets) {
    const base = await assets.model('robot');
    this.visual.add(base);
    this.badge = buildTeamBadge(this.renderer);   // MIRAS 2.8 club logo on the robot
    this.visual.add(this.badge);
    this.wheelL = part(base, 'wheel_L');
    this.wheelR = part(base, 'wheel_R');
    for (const t of ATTACHMENT_TYPES) {
      const m = await assets.model('att_' + t);
      m.visible = false;
      this.visual.add(m);
      this.models[t] = m;
    }
    this.renderer.scene.add(this.visual);
  }

  /** Creates the rigid body at a pose { x, z, heading }. */
  createPhysics(physics, pose) {
    this.physics = physics;
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), pose.heading);
    const body = physics.body(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(pose.x, 0.002, pose.z)
        .setRotation({ x: q.x, y: q.y, z: q.z, w: q.w })
        .setLinearDamping(0.05).setAngularDamping(0.5)
        .setCanSleep(false)
        .enabledRotations(false, true, false)
        .setCcdEnabled(true));
    this.body = body;
    const info = { kind: 'robot' };
    const C = ROBOT.chassis;
    physics.collider(RAPIER.ColliderDesc.cuboid(C.hx, C.hy, C.hz).setTranslation(0, C.cy, C.cz)
      .setMass(ROBOT.mass.chassis).setFriction(0.4).setCollisionGroups(COLLISION.robot), body, info);
    // wheels (axis along x) – friction handled by the traction model
    const wq = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2);
    for (const s of [-1, 1]) {
      physics.collider(RAPIER.ColliderDesc.cylinder(ROBOT.wheelWidth / 2, ROBOT.wheelRadius)
        .setTranslation(s * ROBOT.track / 2, ROBOT.wheelRadius, 0)
        .setRotation({ x: wq.x, y: wq.y, z: wq.z, w: wq.w })
        .setMass(ROBOT.mass.wheel).setFriction(0).setRestitution(0)
        .setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min)
        .setCollisionGroups(COLLISION.robot), body, info);
    }
    physics.collider(RAPIER.ColliderDesc.ball(ROBOT.caster.r).setTranslation(0, ROBOT.caster.r, ROBOT.caster.z)
      .setMass(ROBOT.mass.caster).setFriction(0).setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min)
      .setCollisionGroups(COLLISION.robot), body, info);
    physics.track(body, this.visual);
    this.cmdL = this.cmdR = 0;
    this.setAttachment(this.attachmentType, true);
    this._readPose();
  }

  setAttachment(type, force = false) {
    if (!force && type === this.attachmentType && this.attachment) return;
    if (this.attachment) this.attachment.removeColliders();
    for (const [t, m] of Object.entries(this.models)) m.visible = t === type;
    this.attachmentType = type;
    if (type === 'none' || !ATTACHMENT_CLASSES[type]) { this.attachment = null; return; }
    this.attachment = new ATTACHMENT_CLASSES[type](this, this.models[type]);
    if (this.body) this.attachment.createColliders(this.physics, this.body);
  }

  /** Drive + attachment update before each physics step. */
  prePhysics(dt, input) {
    const b = this.body;
    if (!b) return;
    let throttle = 0, steer = 0, lift = 0;
    if (this.enabled) { throttle = input.throttle; steer = input.steer; lift = input.lift; }
    const slow = input.precise ? ROBOT.preciseFactor : 1;
    const vmax = ROBOT.maxSpeed * slow * this.speedScale;
    const half = ROBOT.track / 2;
    // command -> wheel targets
    const v = throttle * vmax;
    const w = steer * ROBOT.maxTurnRate * this.turnScale * slow * (throttle !== 0 ? 0.75 : 1);
    let tl = v - w * half, tr = v + w * half;
    const m = Math.max(Math.abs(tl), Math.abs(tr));
    if (m > vmax) { tl *= vmax / m; tr *= vmax / m; }
    const ramp = (cur, target) => {
      const accelerating = Math.abs(target) > Math.abs(cur) && Math.sign(target || cur) === Math.sign(cur || target);
      const rate = (accelerating ? ROBOT.motorAccel : ROBOT.motorDecel) * dt;
      return cur < target ? Math.min(target, cur + rate) : Math.max(target, cur - rate);
    };
    this.cmdL = ramp(this.cmdL, tl);
    this.cmdR = ramp(this.cmdR, tr);
    const vCmd = (this.cmdL + this.cmdR) / 2;
    const wCmd = (this.cmdR - this.cmdL) / ROBOT.track;

    // traction-limited velocity control
    const q = b.rotation();
    _q.set(q.x, q.y, q.z, q.w);
    _f.set(0, 0, -1).applyQuaternion(_q);
    _f.y = 0; _f.normalize();
    // Differential drive turns about the axle midpoint (robot origin), while Rapier
    // velocities refer to the centre of mass: convert between the two.
    const lv = b.linvel(), av = b.angvel(), com = b.worldCom(), org = b.translation();
    const rx = org.x - com.x, rz = org.z - com.z;          // origin relative to COM
    const ox = lv.x + av.y * rz, oz = lv.z - av.y * rx;   // current origin velocity
    const grounded = org.y < 0.02;
    const maxDv = grounded ? ROBOT.traction * 9.81 * dt : 0;
    const dvx = _f.x * vCmd - ox, dvz = _f.z * vCmd - oz;
    const dl = Math.hypot(dvx, dvz);
    const k = dl > maxDv ? maxDv / dl : 1;
    const nox = ox + dvx * k, noz = oz + dvz * k;
    const maxDw = grounded ? (ROBOT.traction * 9.81 * dt) / (ROBOT.track * 0.5) : 0;
    const wy = av.y + THREE.MathUtils.clamp(wCmd - av.y, -maxDw, maxDw);
    b.setLinvel({ x: nox - wy * rz, y: lv.y, z: noz + wy * rx }, true);
    b.setAngvel({ x: 0, y: wy, z: 0 }, true);
    // attachment parts move rigidly with the chassis (the joints only correct small errors)
    if (this.attachment) {
      for (const pb of this.attachment.bodies()) {
        const pc = pb.worldCom(), pv = pb.linvel();
        const px = pc.x - org.x, pz = pc.z - org.z;
        pb.setLinvel({ x: nox + wy * pz, y: pv.y, z: noz - wy * px }, true);
        pb.setAngvel({ x: 0, y: wy, z: 0 }, true);
      }
    }

    if (this.attachment) this.attachment.update(dt, lift, this._action);
    this._action = false;
  }

  /** Space press (queued until the next physics step). */
  action() { if (this.enabled) this._action = true; }

  postPhysics(dt) {
    this._readPose();
    const lv = this.body.linvel();
    _f.set(-Math.sin(this.heading), 0, -Math.cos(this.heading));
    this.speed = lv.x * _f.x + lv.z * _f.z;
    this.turnRate = this.body.angvel().y;
    const half = ROBOT.track / 2;
    this.wheelAngleL += ((this.speed - this.turnRate * half) / ROBOT.wheelRadius) * dt;
    this.wheelAngleR += ((this.speed + this.turnRate * half) / ROBOT.wheelRadius) * dt;
  }

  _readPose() {
    const p = this.body.translation(), q = this.body.rotation();
    this.position.set(p.x, p.y, p.z);
    _q.set(q.x, q.y, q.z, q.w);
    _f.set(0, 0, -1).applyQuaternion(_q);
    this.heading = Math.atan2(-_f.x, -_f.z);
  }

  /** Per rendered frame visual details. */
  updateVisual() {
    // wheels spin forward = negative rotation about +x (forward is -z)
    if (this.wheelL) this.wheelL.rotation.x = -this.wheelAngleL;
    if (this.wheelR) this.wheelR.rotation.x = -this.wheelAngleR;
  }

  /** Corner points of the robot footprint (+attachment) in world xz. */
  footprint() {
    const pts = [];
    const ext = this.attachment ? 0.155 : 0.075;
    const local = [[-0.075, ext], [0.075, ext], [0.075, -0.1], [-0.075, -0.1]];
    const c = Math.cos(this.heading), s = Math.sin(this.heading);
    for (const [x, zf] of local) {
      // zf: forward distance (+ = in front)
      const lz = -zf;
      pts.push([this.position.x + x * c + lz * s, this.position.z - x * s + lz * c]);
    }
    return pts;
  }

  /** All equipment colliders: chassis, wheels, caster and attachment parts. */
  colliders() {
    const out = [];
    for (let i = 0; i < this.body.numColliders(); i++) out.push(this.body.collider(i));
    if (this.attachment) out.push(...this.attachment.colliders());
    return out;
  }

  get pose() { return { position: this.position, heading: this.heading }; }
}
