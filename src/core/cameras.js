// Two camera modes:
//  - free:   orbit / zoom / pan with the mouse (OrbitControls) + top-view preset
//  - follow: chase camera behind the robot; mouse drag orbits, wheel zooms
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export class CameraRig {
  constructor(camera, dom) {
    this.camera = camera;
    this.dom = dom;
    this.mode = 'follow';
    this.settings = { followDistance: 0.55, followHeight: 0.32, smoothing: 6, fov: 50 };
    this.controls = new OrbitControls(camera, dom);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.12;
    this.controls.minDistance = 0.15;
    this.controls.maxDistance = 3.6;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.target.set(0, 0, 0.05);
    this.controls.screenSpacePanning = true;
    this.controls.enabled = false;
    camera.position.set(0, 1.55, 1.75);

    // follow-mode mouse orbit
    this.yawOffset = 0;
    this.pitch = 0;
    this.zoom = 1;
    this._drag = null;
    dom.addEventListener('pointerdown', (e) => {
      if (this.mode !== 'follow') return;
      this._drag = { x: e.clientX, y: e.clientY };
      dom.setPointerCapture?.(e.pointerId);
    });
    dom.addEventListener('pointermove', (e) => {
      if (!this._drag) return;
      this.yawOffset -= (e.clientX - this._drag.x) * 0.006;
      this.pitch = THREE.MathUtils.clamp(this.pitch + (e.clientY - this._drag.y) * 0.004, -0.5, 0.9);
      this._drag = { x: e.clientX, y: e.clientY };
    });
    const end = () => { this._drag = null; };
    dom.addEventListener('pointerup', end);
    dom.addEventListener('pointercancel', end);
    dom.addEventListener('wheel', (e) => {
      if (this.mode !== 'follow') return;
      this.zoom = THREE.MathUtils.clamp(this.zoom * (e.deltaY > 0 ? 1.1 : 0.9), 0.45, 3);
    }, { passive: true });
    dom.addEventListener('dblclick', () => { if (this.mode === 'follow') { this.yawOffset = 0; this.pitch = 0; this.zoom = 1; } });

    this._pos = new THREE.Vector3().copy(camera.position);
    this._look = new THREE.Vector3();
    this._fly = null; // free-camera animation
  }

  setMode(mode) {
    this.mode = mode;
    this.controls.enabled = mode === 'free';
    if (mode === 'free') {
      this.controls.target.copy(this._look);
      this.controls.update();
    }
  }

  toggle() { this.setMode(this.mode === 'follow' ? 'free' : 'follow'); return this.mode; }

  /** Smoothly moves the free camera to a preset. */
  flyTo(position, target, duration = 0.8) {
    if (this.mode !== 'free') this.setMode('free');
    this._fly = {
      t: 0, duration,
      fromP: this.camera.position.clone(), toP: position.clone(),
      fromT: this.controls.target.clone(), toT: target.clone(),
    };
  }

  topView() { this.flyTo(new THREE.Vector3(0, 2.45, 0.02), new THREE.Vector3(0, 0, 0)); }
  overview() { this.flyTo(new THREE.Vector3(0, 1.55, 1.75), new THREE.Vector3(0, 0, 0.05)); }
  focus(x, z) { this.flyTo(new THREE.Vector3(x + 0.05, 0.45, z + 0.5), new THREE.Vector3(x, 0.03, z)); }

  setFov(fov) {
    this.settings.fov = fov;
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
  }

  /** robotPose: { position: Vector3, heading: number } */
  update(dt, robotPose) {
    if (this._fly) {
      const f = this._fly;
      f.t = Math.min(1, f.t + dt / f.duration);
      const k = f.t * f.t * (3 - 2 * f.t);
      this.camera.position.lerpVectors(f.fromP, f.toP, k);
      this.controls.target.lerpVectors(f.fromT, f.toT, k);
      if (f.t >= 1) this._fly = null;
    }
    if (this.mode === 'free') {
      this.controls.update();
      this._look.copy(this.controls.target);
      return;
    }
    if (!robotPose) return;
    const { position, heading } = robotPose;
    const yaw = heading + this.yawOffset;
    const dist = this.settings.followDistance * this.zoom;
    const height = this.settings.followHeight * this.zoom + this.pitch * dist;
    // camera sits behind the robot (forward = -z rotated by heading)
    const back = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(dist);
    const desired = new THREE.Vector3(position.x + back.x, Math.max(0.08, position.y + height), position.z + back.z);
    const look = new THREE.Vector3(position.x - Math.sin(heading) * 0.12, position.y + 0.04, position.z - Math.cos(heading) * 0.12);
    let k = 1 - Math.exp(-this.settings.smoothing * dt);
    if (this._introT > 0) { this._introT -= dt; k = 1 - Math.exp(-2.2 * dt); }
    this._pos.lerp(desired, k);
    this._look.lerp(look, Math.min(1, k * 1.6));
    this.camera.position.copy(this._pos);
    this.camera.lookAt(this._look);
  }

  /** Start of a match: glide from a high overview down behind the robot. */
  intro() {
    if (this.mode !== 'follow') return;
    this._pos.set(0, 1.5, 1.7);
    this._look.set(0, 0, 0);
    this._introT = 1.6;
  }

  /** Jump instantly to the follow position (after restart). */
  snapFollow(robotPose) {
    this._pos.set(0, 0, 0);
    const s = this.settings.smoothing;
    this.settings.smoothing = 1e6;
    this.update(1, robotPose);
    this.settings.smoothing = s;
  }
}
