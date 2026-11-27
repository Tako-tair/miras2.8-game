// Lightweight visual effects: pulsing mission marker on the mat and floating
// "+points" labels projected from 3D positions (DOM, no extra draw calls).
import * as THREE from 'three';

const _v = new THREE.Vector3();

export class Effects {
  constructor(renderer, hudEl) {
    this.renderer = renderer;
    this.hud = hudEl;
    this.labels = [];
    // marker: two additive rings that pulse for a few seconds
    const mat = new THREE.MeshBasicMaterial({ color: 0x39e27a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    this.marker = new THREE.Group();
    for (const [r0, r1] of [[0.09, 0.1], [0.115, 0.122]]) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 48), mat);
      ring.rotation.x = -Math.PI / 2;
      this.marker.add(ring);
    }
    this.marker.position.y = 0.003;
    this.marker.visible = false;
    this.markerMat = mat;
    this.markerT = 0;
    renderer.scene.add(this.marker);
  }

  /** Highlight a mission location on the mat. */
  mark(x, z) {
    this.marker.position.set(x, 0.003, z);
    this.marker.visible = true;
    this.markerT = 3.2;
  }

  /** Floating label (e.g. "+20") at a world position. */
  popup(x, y, z, text, cls = '') {
    const el = document.createElement('div');
    el.className = 'fx-label ' + cls;
    el.textContent = text;
    this.hud.appendChild(el);
    this.labels.push({ el, p: new THREE.Vector3(x, y, z), t: 0, life: 1.8 });
  }

  update(dt, camera, time) {
    if (this.marker.visible) {
      this.markerT -= dt;
      const pulse = 0.5 + 0.5 * Math.sin(time * 6);
      this.markerMat.opacity = Math.min(1, this.markerT) * (0.35 + 0.5 * pulse);
      this.marker.scale.setScalar(1 + 0.08 * pulse);
      if (this.markerT <= 0) this.marker.visible = false;
    }
    if (!this.labels.length) return;
    const w = this.hud.clientWidth, h = this.hud.clientHeight;
    this.labels = this.labels.filter((l) => {
      l.t += dt;
      if (l.t >= l.life) { l.el.remove(); return false; }
      _v.copy(l.p).setY(l.p.y + l.t * 0.05).project(camera);
      const visible = _v.z < 1;
      l.el.style.display = visible ? '' : 'none';
      l.el.style.transform = `translate(${(_v.x * 0.5 + 0.5) * w}px, ${(-_v.y * 0.5 + 0.5) * h}px) translate(-50%, -100%) scale(${1 + 0.25 * Math.max(0, 0.3 - l.t)})`;
      l.el.style.opacity = String(Math.min(1, (l.life - l.t) * 2));
      return true;
    });
  }
}
