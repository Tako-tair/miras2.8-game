// Pusher (толкатель): wide front plate. Q/E raise/lower the plate,
// Space extends/retracts it (a short "punch" driven by the medium motor).
import * as THREE from 'three';
import { Attachment, IDENTITY, approach } from './attachment.js';
import { ATTACHMENTS } from '../robot-spec.js';

const S = ATTACHMENTS.pusher;

export class Pusher extends Attachment {
  constructor(robot, model) {
    super(robot, model);
    this.lift = 0;
    this.extend = 0;
    this.extendTarget = 0;
    this._part('plate', [{ hx: S.plate.hx, hy: S.plate.hy, hz: S.plate.hz, c: [0, 0, 0] }], { mass: S.mass, friction: 0.35 });
    this._pos = new THREE.Vector3();
  }

  get type() { return 'pusher'; }

  partPose() {
    const r = S.plate.rest;
    this._pos.set(r[0], r[1] + this.lift, r[2] - this.extend);
    return { pos: this._pos, quat: IDENTITY };
  }

  update(dt, lift, action) {
    if (action) this.extendTarget = this.extendTarget > 0 ? 0 : S.extend.max;
    this.lift = THREE.MathUtils.clamp(this.lift + lift * S.lift.speed * dt, S.lift.min, S.lift.max);
    this.extend = approach(this.extend, this.extendTarget, S.extend.speed * dt);
    this.applyPoses();
  }

  reset() { this.lift = 0; this.extend = 0; this.extendTarget = 0; this.applyPoses(); }

  status() {
    return { lift: this.lift / S.lift.max, action: this.extendTarget > 0 ? 'extended' : 'retracted' };
  }
}
