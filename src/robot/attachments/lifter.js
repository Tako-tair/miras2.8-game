// Lifter (подъёмник): forklift-style fork on a vertical mast.
// Q/E lower/raise the fork, Space tilts the fork tips up (hold / flip) and back.
import * as THREE from 'three';
import { Attachment, approach } from './attachment.js';
import { ATTACHMENTS } from '../robot-spec.js';

const S = ATTACHMENTS.lifter;
const TILT_UP = 0.38;

export class Lifter extends Attachment {
  constructor(robot, model) {
    super(robot, model);
    this.lift = 0;
    this.tilt = 0;
    this.tiltTarget = 0;
    const f = S.fork;
    this._part('fork', [
      { hx: f.back.hx, hy: f.back.hy, hz: f.back.hz, c: f.back.c },
      ...f.tines.map((t) => ({ hx: t.hx, hy: t.hy, hz: t.hz, c: t.c })),
    ], { mass: S.mass, friction: 0.8 });
    this._pos = new THREE.Vector3();
    this._quat = new THREE.Quaternion();
    this._axis = new THREE.Vector3(1, 0, 0);
  }

  get type() { return 'lifter'; }

  partPose() {
    const r = S.fork.rest;
    this._pos.set(r[0], r[1] + this.lift, r[2]);
    this._quat.setFromAxisAngle(this._axis, this.tilt);
    return { pos: this._pos, quat: this._quat };
  }

  update(dt, lift, action) {
    if (action) this.tiltTarget = this.tiltTarget > 0 ? 0 : TILT_UP;
    this.lift = THREE.MathUtils.clamp(this.lift + lift * S.lift.speed * dt, S.lift.min, S.lift.max);
    this.tilt = approach(this.tilt, this.tiltTarget, S.tilt.speed * dt);
    this.applyPoses();
  }

  reset() { this.lift = 0; this.tilt = 0; this.tiltTarget = 0; this.applyPoses(); }

  status() {
    return { lift: this.lift / S.lift.max, action: this.tiltTarget > 0 ? 'tilted' : 'flat' };
  }
}
