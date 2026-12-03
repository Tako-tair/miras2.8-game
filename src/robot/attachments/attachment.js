// Base class for front attachments.
// Each moving part is its own dynamic rigid body connected to the robot by a
// fixed joint whose anchor/frame follows the mechanism state (like a servo with
// end stops). Because the joint solver moves the part, contacts get real
// velocities: lifted objects are carried smoothly, walls stop the mechanism, and
// reaction forces act on the robot (pushing heavy objects slows it down).
import * as THREE from 'three';
import { RAPIER, COLLISION } from '../../core/physics.js';
import { part } from '../../core/assets.js';

const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _rq = new THREE.Quaternion();

export class Attachment {
  constructor(robot, model) {
    this.robot = robot;
    this.model = model;           // GLB scene clone (child of robot visual)
    this.parts = {};              // name -> { node, boxes, body, joint, colliders }
    this.physics = null;
  }

  get type() { return 'none'; }

  /** Register a movable part: GLB node + collider boxes in part-local coords. */
  _part(name, boxes, opts = {}) {
    const node = part(this.model, name);
    this.parts[name] = { node, boxes, body: null, joint: null, colliders: [], friction: opts.friction ?? 0.6, mass: opts.mass ?? 0.02 };
    return this.parts[name];
  }

  createColliders(physics, robotBody) {
    this.physics = physics;
    const w = physics.world;
    for (const [name, p] of Object.entries(this.parts)) {
      const pose = this.partPose(name);
      const wp = this._worldPose(pose);
      p.body = physics.body(RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(wp.p.x, wp.p.y, wp.p.z)
        .setRotation({ x: wp.q.x, y: wp.q.y, z: wp.q.z, w: wp.q.w })
        .setCanSleep(false));
      p.colliders = p.boxes.map((b) => {
        const c = b.c || [0, 0, 0];
        const desc = RAPIER.ColliderDesc.cuboid(b.hx, b.hy, b.hz).setTranslation(c[0], c[1], c[2])
          .setFriction(p.friction).setRestitution(0)
          .setMass(p.mass / p.boxes.length)
          .setCollisionGroups(COLLISION.attach);
        return physics.collider(desc, p.body, { kind: 'attach', attachment: this.type, part: name });
      });
      const data = RAPIER.JointData.fixed(
        { x: pose.pos.x, y: pose.pos.y, z: pose.pos.z }, { x: pose.quat.x, y: pose.quat.y, z: pose.quat.z, w: pose.quat.w },
        { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 });
      p.joint = w.createImpulseJoint(data, robotBody, p.body, true);
      p.joint.setContactsEnabled(false);
    }
    this.applyPoses();
  }

  _worldPose(pose) {
    const b = this.robot.body;
    const t = b.translation(), r = b.rotation();
    _rq.set(r.x, r.y, r.z, r.w);
    const p = _v.copy(pose.pos).applyQuaternion(_rq).add(new THREE.Vector3(t.x, t.y, t.z)).clone();
    const q = _rq.clone().multiply(pose.quat);
    return { p, q };
  }

  removeColliders() {
    if (!this.physics) return;
    const w = this.physics.world;
    for (const p of Object.values(this.parts)) {
      try {
        if (p.joint?.isValid?.()) w.removeImpulseJoint(p.joint, false);
        if (p.body?.isValid?.()) w.removeRigidBody(p.body);
      } catch { /* world was rebuilt */ }
      p.body = null; p.joint = null; p.colliders = [];
    }
  }

  /** Pose of each part relative to the robot origin: { pos: Vector3, quat: Quaternion }. */
  partPose(/* name */) { return null; }

  /** Push current mechanism state to the joints and visuals. */
  applyPoses() {
    for (const [name, p] of Object.entries(this.parts)) {
      const pose = this.partPose(name);
      if (!pose) continue;
      if (p.node) { p.node.position.copy(pose.pos); p.node.quaternion.copy(pose.quat); }
      if (p.joint) {
        p.joint.setAnchor1({ x: pose.pos.x, y: pose.pos.y, z: pose.pos.z });
        p.joint.setFrameX1({ x: pose.quat.x, y: pose.quat.y, z: pose.quat.z, w: pose.quat.w });
      }
    }
  }

  /** Teleport parts with the robot (restart / interruption). */
  snapToRobot() {
    for (const [name, p] of Object.entries(this.parts)) {
      if (!p.body) continue;
      const wp = this._worldPose(this.partPose(name));
      p.body.setTranslation({ x: wp.p.x, y: wp.p.y, z: wp.p.z }, true);
      p.body.setRotation({ x: wp.q.x, y: wp.q.y, z: wp.q.z, w: wp.q.w }, true);
      p.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      p.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    }
  }

  /** dt: physics step; lift: -1..1 (Q/E); action: true on Space press. */
  update(/* dt, lift, action */) {}

  /** Short status for the HUD. */
  status() { return {}; }

  colliders() { return Object.values(this.parts).flatMap((p) => p.colliders); }
  bodies() { return Object.values(this.parts).map((p) => p.body).filter(Boolean); }

  reset() {}
}

export const IDENTITY = new THREE.Quaternion();
export function approach(cur, target, maxDelta) {
  if (cur < target) return Math.min(target, cur + maxDelta);
  return Math.max(target, cur - maxDelta);
}
export { _q };
