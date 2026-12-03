// Mission toolkit: creates rigid bodies, colliders and joints for a mission
// model placed on the field, and offers state queries for scoring.
// Every mission module gets its own kit, so missions stay independent.
import * as THREE from 'three';
import { RAPIER, COLLISION, collidersOf } from '../core/physics.js';
import { part } from '../core/assets.js';

// Joint motors use Rapier's force-based model: stiffness in N·m/rad (or N/m for
// sliders) and damping in N·m·s/rad (N·s/m). Values are physical, so they scale
// with the weight and size of each part (see mission specs).
export const SPRING = {
  latch: { stiffness: 0.5, damping: 0.01 },   // keeps a light part (≈10 g) in place until released
};

const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();
const Y = new THREE.Vector3(0, 1, 0);

/** Placement transform helper (x, z on the mat, rotation ry about +y). */
export class Placement {
  constructor(meta) {
    const { x, z, ry = 0, y = 0 } = meta;
    this.meta = meta;          // original pose object (may carry e.g. { dock: 'mine' })
    this.pos = new THREE.Vector3(x, y, z);
    this.quat = new THREE.Quaternion().setFromAxisAngle(Y, ry);
    this.ry = ry;
  }
  point(local, out = new THREE.Vector3()) {
    return out.set(local[0], local[1], local[2]).applyQuaternion(this.quat).add(this.pos);
  }
  dir(local, out = new THREE.Vector3()) {
    return out.set(local[0], local[1], local[2]).applyQuaternion(this.quat).normalize();
  }
  /** World xz -> local xz */
  toLocal(world, out = new THREE.Vector3()) {
    return out.copy(world).sub(this.pos).applyQuaternion(_q.copy(this.quat).invert());
  }
}

export class MissionKit {
  constructor({ mission, physics, scene, model, placement, ground, shared }) {
    this.mission = mission;
    this.physics = physics;
    this.world = physics.world;
    this.scene = scene;
    this.model = model;        // THREE.Object3D of this placement (from GLB)
    this.place = placement;
    this.ground = ground;
    this.shared = shared;
    this.colliders = [];       // all colliders of this mission model
    this.joints = [];          // joint wrappers (ratchets etc.)
    this.bodies = {};
  }

  _info(partName) { return { kind: 'mission', mission: this.mission.id, part: partName }; }

  _addBoxes(body, boxes, { friction = 0.6, restitution = 0.05, density, mass, group, partName }) {
    const totalVol = boxes.reduce((s, b) => s + b.hx * b.hy * b.hz, 0);
    for (const b of boxes) {
      let desc;
      if (b.r !== undefined && b.hy !== undefined && b.cyl) desc = RAPIER.ColliderDesc.cylinder(b.hy, b.r);
      else if (b.r !== undefined && b.ball) desc = RAPIER.ColliderDesc.ball(b.r);
      else desc = RAPIER.ColliderDesc.cuboid(b.hx, b.hy, b.hz);
      const c = b.c || [0, 0, 0];
      desc.setTranslation(c[0], c[1], c[2]);
      if (b.ry || b.rx || b.rz) {
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(b.rx || 0, b.ry || 0, b.rz || 0, 'YXZ'));
        desc.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w });
      }
      desc.setFriction(b.friction ?? friction).setRestitution(restitution).setCollisionGroups(group);
      if (mass !== undefined) {
        const vol = b.ball ? b.r ** 3 : b.cyl ? b.r * b.r * b.hy : b.hx * b.hy * b.hz;
        desc.setMass(mass * (vol / (totalVol || vol)));
      } else if (density !== undefined) desc.setDensity(density);
      const col = this.physics.collider(desc, body, this._info(partName));
      this.colliders.push(col);
    }
  }

  /** Fixed (static) body at the placement with box colliders in placement-local coords. */
  fixed(boxes, opts = {}) {
    const p = this.place;
    const body = this.physics.body(RAPIER.RigidBodyDesc.fixed()
      .setTranslation(p.pos.x, p.pos.y, p.pos.z)
      .setRotation({ x: p.quat.x, y: p.quat.y, z: p.quat.z, w: p.quat.w }));
    this._addBoxes(body, boxes, { ...opts, group: COLLISION.static, partName: opts.name || 'static' });
    if (opts.name) this.bodies[opts.name] = body;
    return body;
  }

  /**
   * Dynamic part. The GLB node `name` defines the rest pose (relative to the placement);
   * colliders are given in the part's local frame.
   */
  dynamic(name, { boxes, mass = 0.05, friction = 0.6, restitution = 0.05, linearDamping = 0.1, angularDamping = 0.3, ccd = false, sleeping = true, pos, quat } = {}) {
    const node = part(this.model, name) || this._nodeCache?.[name];
    if (node) {
      this._nodeCache = this._nodeCache || {};
      this._nodeCache[name] = node;
      if (!node.userData.rest) {
        node.userData.rest = { p: node.position.clone(), q: node.quaternion.clone() };
        // detach: dynamic visuals live at scene root and follow the body
        this.scene.add(node);
      }
    }
    const restP = pos ? new THREE.Vector3(...pos) : node ? node.userData.rest.p : new THREE.Vector3();
    const restQ = quat || (node ? node.userData.rest.q : new THREE.Quaternion());
    const wp = this.place.point([restP.x, restP.y, restP.z]);
    const wq = this.place.quat.clone().multiply(restQ);
    const body = this.physics.body(RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(wp.x, wp.y, wp.z)
      .setRotation({ x: wq.x, y: wq.y, z: wq.z, w: wq.w })
      .setLinearDamping(linearDamping).setAngularDamping(angularDamping)
      .setCcdEnabled(ccd));
    this._addBoxes(body, boxes, { friction, restitution, mass, group: COLLISION.object, partName: name });
    if (sleeping) body.sleep();
    this.physics.track(body, node);
    body.userData = { mission: this.mission.id, part: name, startP: wp.clone(), startQ: wq.clone() };
    this.bodies[name] = body;
    return body;
  }

  /** Revolute joint between bodies a (usually fixed) and b around a pivot/axis in placement-local coords. */
  revolute(a, b, pivot, axis, { limits, friction = 0, spring, ratchet = false } = {}) {
    const W = this.place.point(pivot);
    const axisW = this.place.dir(axis);
    const anchorA = localPoint(a, W), anchorB = localPoint(b, W);
    const axisA = localDir(a, axisW);
    const data = RAPIER.JointData.revolute(vec(anchorA), vec(anchorB), vec(axisA));
    const joint = this.world.createImpulseJoint(data, a, b, true);
    joint.setContactsEnabled(false);
    joint.configureMotorModel(RAPIER.MotorModel.ForceBased);
    const wrap = new JointWrap('revolute', joint, a, b, axisA, limits);
    if (limits) joint.setLimits(limits[0], limits[1]);
    if (spring) joint.configureMotorPosition(spring.target ?? 0, spring.stiffness, spring.damping ?? 0);
    else if (friction) joint.configureMotorVelocity(0, friction);
    wrap.ratchet = ratchet;
    this.joints.push(wrap);
    return wrap;
  }

  /** Prismatic (sliding) joint along axis (placement-local), anchored at point. */
  prismatic(a, b, point, axis, { limits, friction = 0, spring, ratchet = false } = {}) {
    const W = this.place.point(point);
    const axisW = this.place.dir(axis);
    const anchorA = localPoint(a, W), anchorB = localPoint(b, W);
    const axisA = localDir(a, axisW);
    const data = RAPIER.JointData.prismatic(vec(anchorA), vec(anchorB), vec(axisA));
    const joint = this.world.createImpulseJoint(data, a, b, true);
    joint.setContactsEnabled(false);
    joint.configureMotorModel(RAPIER.MotorModel.ForceBased);
    const wrap = new JointWrap('prismatic', joint, a, b, axisA, limits);
    wrap.anchorA = anchorA; wrap.anchorB = anchorB;
    if (limits) joint.setLimits(limits[0], limits[1]);
    if (spring) joint.configureMotorPosition(spring.target ?? 0, spring.stiffness, spring.damping ?? 0.01);
    else if (friction) joint.configureMotorVelocity(0, friction);
    wrap.ratchet = ratchet;
    this.joints.push(wrap);
    return wrap;
  }

  /** Glue b to a with a fixed joint at their current relative pose (removable). */
  glue(a, b) {
    const pa = a.translation(), qa = a.rotation(), pb = b.translation(), qb = b.rotation();
    const qA = new THREE.Quaternion(qa.x, qa.y, qa.z, qa.w), qAi = qA.clone().invert();
    const rel = new THREE.Vector3(pb.x - pa.x, pb.y - pa.y, pb.z - pa.z).applyQuaternion(qAi);
    const relQ = qAi.multiply(new THREE.Quaternion(qb.x, qb.y, qb.z, qb.w));
    const data = RAPIER.JointData.fixed(vec(rel), { x: relQ.x, y: relQ.y, z: relQ.z, w: relQ.w }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 });
    const joint = this.world.createImpulseJoint(data, a, b, true);
    joint.setContactsEnabled(false);
    return { joint, remove: () => { if (joint.isValid()) this.world.removeImpulseJoint(joint, true); } };
  }

  /** Called before each physics step. */
  stepJoints() {
    for (const j of this.joints) if (j.ratchet) j.applyRatchet();
  }

  // ------------------------------------------------------- easy-mode helpers
  /** True if any collider of the body touches the robot or its attachment. */
  touchingEquipment(body) {
    for (const c of collidersOf(body)) {
      for (const o of this.physics.contactsOf(c, 0.003)) {
        const k = this.physics.info(o)?.kind;
        if (k === 'robot' || k === 'attach') return true;
      }
    }
    return false;
  }

  /** True while the gripper holds this body. */
  isHeld(body) {
    return collidersOf(body).some((c) => c.collisionGroups() === COLLISION.held);
  }

  /** Let a body drop through fixed model parts onto the mat (easy-mode assist). */
  dropThroughModels(body) {
    for (const c of collidersOf(body)) c.setCollisionGroups(COLLISION.loose);
    body.wakeUp();
  }

  /** Teleport a loose body to a placement-local point (easy-mode "snap" assist). */
  snapTo(body, local, yaw = 0) {
    const p = this.place.point(local);
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.place.ry + yaw);
    body.setTranslation({ x: p.x, y: p.y, z: p.z }, true);
    body.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true);
    body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.physics.snap(body);
  }

  // ---------------------------------------------------------------- queries
  touchingMat(body) { return this.physics.bodiesTouching(body, this.ground); }
  touching(a, b) { return this.physics.bodiesTouching(a, b); }

  /** World xz corner points of all cuboid colliders of a body (for area tests). */
  footprint(body) {
    const pts = [];
    for (const c of collidersOf(body)) {
      const he = c.halfExtents?.();
      const t = c.translation(), r = c.rotation();
      _q.set(r.x, r.y, r.z, r.w);
      if (!he) { pts.push([t.x, t.z]); continue; }
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
        _v.set(sx * he.x, sy * he.y, sz * he.z).applyQuaternion(_q);
        pts.push([t.x + _v.x, t.z + _v.z, t.y + _v.y]);
      }
    }
    return pts;
  }

  /** Distance moved (m) and rotation (rad) of a dynamic body from its start pose. */
  displacement(body) {
    const p = body.translation(), q = body.rotation();
    const s = body.userData;
    const d = Math.hypot(p.x - s.startP.x, p.y - s.startP.y, p.z - s.startP.z);
    _q.set(q.x, q.y, q.z, q.w);
    const a = 2 * Math.acos(Math.min(1, Math.abs(_q.dot(s.startQ))));
    return { d, angle: a };
  }

  upDot(body) {
    const q = body.rotation();
    _q.set(q.x, q.y, q.z, q.w);
    return _v.set(0, 1, 0).applyQuaternion(_q).y;
  }

  point(body, local) {
    const p = body.translation(), q = body.rotation();
    _q.set(q.x, q.y, q.z, q.w);
    return new THREE.Vector3(local[0], local[1], local[2]).applyQuaternion(_q).add(_v.set(p.x, p.y, p.z));
  }
}

export class JointWrap {
  constructor(type, joint, a, b, axisA, limits) {
    this.type = type; this.joint = joint; this.a = a; this.b = b;
    this.axisA = new THREE.Vector3(axisA.x, axisA.y, axisA.z);
    this.limits = limits ? [...limits] : null;
    const qa = rot(a), qb = rot(b);
    this.rel0 = qa.clone().invert().multiply(qb);
    const pa = a.translation(), pb = b.translation();
    this.d0 = new THREE.Vector3(pb.x - pa.x, pb.y - pa.y, pb.z - pa.z).applyQuaternion(qa.clone().invert());
  }

  /** Current joint angle (revolute) in radians relative to the start pose. */
  angle() {
    const qa = rot(this.a), qb = rot(this.b);
    const rel = qa.clone().invert().multiply(qb);
    const d = rel.multiply(this.rel0.clone().invert());
    let ang = 2 * Math.atan2(d.x * this.axisA.x + d.y * this.axisA.y + d.z * this.axisA.z, d.w);
    if (ang > Math.PI) ang -= 2 * Math.PI;
    if (ang < -Math.PI) ang += 2 * Math.PI;
    return ang;
  }

  /** Current slide (prismatic) in metres relative to the start pose. */
  position() {
    const qa = rot(this.a);
    const pa = this.a.translation(), pb = this.b.translation();
    const d = new THREE.Vector3(pb.x - pa.x, pb.y - pa.y, pb.z - pa.z).applyQuaternion(qa.invert()).sub(this.d0);
    return d.dot(this.axisA);
  }

  value() { return this.type === 'revolute' ? this.angle() : this.position(); }

  setLimits(min, max) { this.limits = [min, max]; this.joint.setLimits(min, max); }

  /** One-way ratchet: the lower limit follows the furthest position reached. */
  applyRatchet() {
    if (!this.limits) return;
    const v = this.value();
    if (v > this.limits[0] + 0.004) this.setLimits(Math.min(v - 0.002, this.limits[1]), this.limits[1]);
  }

  /** Drive towards a position (force-based motor: N·m/rad, N·m·s/rad). */
  drive(target, stiffness, damping) {
    this.joint.configureMotorPosition(target, stiffness, damping);
    this.b.wakeUp();
  }
  free(friction = 0) { this.joint.configureMotorVelocity(0, friction); }
}

function rot(body) { const q = body.rotation(); return new THREE.Quaternion(q.x, q.y, q.z, q.w); }
function vec(v) { return { x: v.x, y: v.y, z: v.z }; }
function localPoint(body, world) {
  const p = body.translation();
  return world.clone().sub(new THREE.Vector3(p.x, p.y, p.z)).applyQuaternion(rot(body).invert());
}
function localDir(body, dirW) { return dirW.clone().applyQuaternion(rot(body).invert()).normalize(); }

export { pointInRect, anyIn, allIn } from './areas.js';
