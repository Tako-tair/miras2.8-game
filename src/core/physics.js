// Rapier 3D wrapper: fixed time step, collision groups, body <-> visual sync
// with interpolation, and small query helpers used by missions and scoring.
import RAPIER from 'rapier';
import * as THREE from 'three';

export { RAPIER };

// Collision group bits
export const G = {
  GROUND: 0x0001,
  STATIC: 0x0002,
  ROBOT: 0x0004,
  ATTACH: 0x0008,
  OBJECT: 0x0010,
  SENSOR: 0x0020,
  HELD: 0x0040,
};
export const ALL = 0xffff;
export const groups = (member, filter) => ((member & 0xffff) << 16) | (filter & 0xffff);

export const COLLISION = {
  ground: groups(G.GROUND, G.ROBOT | G.OBJECT | G.HELD),
  static: groups(G.STATIC, G.ROBOT | G.ATTACH | G.OBJECT | G.HELD),
  robot: groups(G.ROBOT, G.GROUND | G.STATIC | G.OBJECT),
  attach: groups(G.ATTACH, G.STATIC | G.OBJECT),
  object: groups(G.OBJECT, G.GROUND | G.STATIC | G.ROBOT | G.ATTACH | G.OBJECT | G.HELD),
  held: groups(G.HELD, G.GROUND | G.STATIC | G.OBJECT),
  // easy-mode: falls through fixed model parts but still lands on the mat
  loose: groups(G.OBJECT, G.GROUND | G.ROBOT | G.ATTACH | G.OBJECT | G.HELD),
};

const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();

export class Physics {
  static async init() {
    await RAPIER.init();
  }

  constructor({ timestep = 1 / 120, iterations = 6 } = {}) {
    this.timestep = timestep;
    this.iterations = iterations;
    this.world = null;
    this.tracked = [];            // { body, node, prev:{p,q}, curr:{p,q} }
    this.colliderInfo = new Map(); // collider handle -> { kind, mission, part }
    this.stepCount = 0;
    this.create();
  }

  create() {
    if (this.world) this.world.free();
    const w = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    w.timestep = this.timestep;
    w.numSolverIterations = this.iterations;
    w.lengthUnit = 0.1; // typical object size ~10 cm
    this.world = w;
    this.tracked = [];
    this.colliderInfo.clear();
    this.stepCount = 0;
  }

  step() {
    for (const t of this.tracked) {
      t.prevP.copy(t.currP);
      t.prevQ.copy(t.currQ);
    }
    this.world.step();
    this.stepCount++;
    for (const t of this.tracked) {
      if (t.body.isSleeping()) continue;
      const p = t.body.translation();
      const q = t.body.rotation();
      t.currP.set(p.x, p.y, p.z);
      t.currQ.set(q.x, q.y, q.z, q.w);
    }
  }

  /** Link a rigid body to a THREE object; its transform follows the body. */
  track(body, node) {
    const p = body.translation(), q = body.rotation();
    const t = {
      body, node,
      prevP: new THREE.Vector3(p.x, p.y, p.z), currP: new THREE.Vector3(p.x, p.y, p.z),
      prevQ: new THREE.Quaternion(q.x, q.y, q.z, q.w), currQ: new THREE.Quaternion(q.x, q.y, q.z, q.w),
    };
    this.tracked.push(t);
    if (node) { node.position.copy(t.currP); node.quaternion.copy(t.currQ); }
    return t;
  }

  /** Called every rendered frame with alpha = accumulator / timestep. */
  syncVisuals(alpha) {
    for (const t of this.tracked) {
      if (!t.node) continue;
      t.node.position.lerpVectors(t.prevP, t.currP, alpha);
      t.node.quaternion.slerpQuaternions(t.prevQ, t.currQ, alpha);
    }
  }

  /** Teleport a tracked body (no interpolation smear). */
  snap(body) {
    const t = this.tracked.find((x) => x.body === body);
    if (!t) return;
    const p = body.translation(), q = body.rotation();
    t.prevP.set(p.x, p.y, p.z); t.currP.copy(t.prevP);
    t.prevQ.set(q.x, q.y, q.z, q.w); t.currQ.copy(t.prevQ);
  }

  // ------------------------------------------------------------ builders
  body(desc) { return this.world.createRigidBody(desc); }

  collider(desc, body, info) {
    const c = this.world.createCollider(desc, body);
    if (info) this.colliderInfo.set(c.handle, info);
    return c;
  }

  info(collider) { return this.colliderInfo.get(collider.handle); }

  // ------------------------------------------------------------- queries
  /** True if two colliders currently have an actual contact point. */
  touching(c1, c2, tolerance = 0.0015) {
    let hit = false;
    this.world.contactPair(c1, c2, (manifold) => {
      for (let i = 0; i < manifold.numContacts(); i++) {
        if (manifold.contactDist(i) <= tolerance) { hit = true; return; }
      }
    });
    return hit;
  }

  /** Colliders in actual contact with collider c. */
  contactsOf(c, tolerance = 0.0015) {
    const out = [];
    this.world.contactPairsWith(c, (other) => {
      if (this.touching(c, other, tolerance)) out.push(other);
    });
    return out;
  }

  /** True if any collider of bodyA touches any collider of bodyB (or a collider list). */
  bodiesTouching(a, b, tolerance) {
    const ca = collidersOf(a), cb = collidersOf(b);
    for (const x of ca) for (const y of cb) if (this.touching(x, y, tolerance)) return true;
    return false;
  }
}

export function collidersOf(x) {
  if (Array.isArray(x)) return x.flatMap(collidersOf);
  if (x && typeof x.numColliders === 'function') {
    const out = [];
    for (let i = 0; i < x.numColliders(); i++) out.push(x.collider(i));
    return out;
  }
  return x ? [x] : [];
}

export function bodyPose(body, outP = new THREE.Vector3(), outQ = new THREE.Quaternion()) {
  const p = body.translation(), q = body.rotation();
  outP.set(p.x, p.y, p.z);
  outQ.set(q.x, q.y, q.z, q.w);
  return { p: outP, q: outQ };
}

/** World-space up vector of a body. */
export function bodyUp(body, out = new THREE.Vector3()) {
  const q = body.rotation();
  _q.set(q.x, q.y, q.z, q.w);
  return out.set(0, 1, 0).applyQuaternion(_q);
}

/** Transforms a local point of a body into world space. */
export function bodyPoint(body, local, out = new THREE.Vector3()) {
  const p = body.translation(), q = body.rotation();
  _q.set(q.x, q.y, q.z, q.w);
  return out.set(local[0], local[1], local[2]).applyQuaternion(_q).add(_v.set(p.x, p.y, p.z));
}
