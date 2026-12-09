// Gripper (захват): two jaws on a lifting arm. Q/E lower/raise the arm,
// Space closes/opens the jaws. When both jaws press on the same object the
// jaws stop and the object is held by a fixed joint (friction grip model).
import * as THREE from 'three';
import { Attachment, IDENTITY, approach } from './attachment.js';
import { ATTACHMENTS } from '../robot-spec.js';
import { RAPIER, COLLISION } from '../../core/physics.js';

const S = ATTACHMENTS.gripper;

export class Gripper extends Attachment {
  constructor(robot, model) {
    super(robot, model);
    this.lift = 0;
    this.jawX = S.jawX.open;
    this.closing = false;
    this.held = null;       // { body, joint, anchor: Vector3, liftAtGrab }
    this._part('arm', [{ hx: S.arm.hx, hy: S.arm.hy, hz: S.arm.hz, c: [0, 0, 0] }], { mass: S.mass * 0.5 });
    const j = { hx: S.jaw.hx, hy: S.jaw.hy, hz: S.jaw.hz, c: [0, 0, 0] };
    this._part('jaw_L', [j], { mass: S.mass * 0.25, friction: 1.0 });
    this._part('jaw_R', [j], { mass: S.mass * 0.25, friction: 1.0 });
    this._poses = { arm: new THREE.Vector3(), jaw_L: new THREE.Vector3(), jaw_R: new THREE.Vector3() };
  }

  get type() { return 'gripper'; }

  partPose(name) {
    const p = this._poses[name];
    if (name === 'arm') p.set(S.arm.rest[0], S.arm.rest[1] + this.lift, S.arm.rest[2]);
    else p.set((name === 'jaw_L' ? -1 : 1) * this.jawX, S.jaw.restY + this.lift, S.jaw.restZ);
    return { pos: p, quat: IDENTITY };
  }

  update(dt, lift, action) {
    if (action) {
      this.closing = !this.closing;
      if (!this.closing) this.release();
    }
    this.lift = THREE.MathUtils.clamp(this.lift + lift * S.lift.speed * dt, S.lift.min, S.lift.max);
    if (this.closing && !this.held) {
      const target = this._contactTarget();
      if (target) this.grab(target);
      else this.jawX = approach(this.jawX, S.jawX.closed, S.jawX.speed * dt);
    } else if (!this.closing) {
      this.jawX = approach(this.jawX, S.jawX.open, S.jawX.speed * dt);
    }
    if (this.held) this.held.body.wakeUp();
    this.applyPoses();
  }

  /** Dynamic body touched by both jaws (or by one jaw while jaws are nearly closed). */
  _contactTarget() {
    const phys = this.physics;
    const L = this.parts.jaw_L.colliders[0];
    const R = this.parts.jaw_R.colliders[0];
    if (!L || !R) return null;
    const own = new Set([this.robot.body.handle, ...this.bodies().map((b) => b.handle)]);
    const bodiesOf = (c) => phys.contactsOf(c, 0.002)
      .map((o) => o.parent())
      .filter((b) => b && b.isDynamic() && !own.has(b.handle));
    const l = bodiesOf(L), r = bodiesOf(R);
    for (const b of l) if (r.some((x) => x.handle === b.handle)) return b;
    // easy mode: one jaw touching is enough once the jaws are half closed
    if (this.robot.easy && this.jawX < 0.035) return l[0] || r[0] || null;
    return null;
  }

  grab(body) {
    const robot = this.parts.arm.body;   // the held object rides on the arm
    const rp = robot.translation(), rq = robot.rotation();
    const bp = body.translation(), bq = body.rotation();
    const qR = new THREE.Quaternion(rq.x, rq.y, rq.z, rq.w);
    const qInv = qR.clone().invert();
    const rel = new THREE.Vector3(bp.x - rp.x, bp.y - rp.y, bp.z - rp.z).applyQuaternion(qInv);
    const relQ = qInv.multiply(new THREE.Quaternion(bq.x, bq.y, bq.z, bq.w));
    const data = RAPIER.JointData.fixed(
      { x: rel.x, y: rel.y, z: rel.z }, { x: relQ.x, y: relQ.y, z: relQ.z, w: relQ.w },
      { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 });
    const joint = this.physics.world.createImpulseJoint(data, robot, body, true);
    joint.setContactsEnabled(false);
    this.held = { body, joint, groups: [] };
    // the held object must not fight the jaws or the chassis while carried
    for (let i = 0; i < body.numColliders(); i++) {
      const c = body.collider(i);
      this.held.groups.push([c, c.collisionGroups()]);
      c.setCollisionGroups(COLLISION.held);
    }
  }

  release() {
    if (!this.held) return;
    try {
      if (this.held.joint.isValid()) this.physics.world.removeImpulseJoint(this.held.joint, true);
      for (const [c, g] of this.held.groups) if (c.isValid()) c.setCollisionGroups(g);
    } catch { /* world rebuilt */ }
    this.held = null;
  }

  removeColliders() { this.release(); super.removeColliders(); }

  reset() { this.release(); this.lift = 0; this.jawX = S.jawX.open; this.closing = false; this.applyPoses(); }

  status() {
    return { lift: this.lift / S.lift.max, action: this.held ? 'holding' : this.closing ? 'closed' : 'open' };
  }
}
