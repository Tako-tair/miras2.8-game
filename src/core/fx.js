// Lightweight visual effects: pulsing mission marker on the mat and floating
// "+points" labels projected from 3D positions (DOM, no extra draw calls).
import * as THREE from 'three';

const _v = new THREE.Vector3();

/** Soft round sprite for particles. */
function dotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.25, 'rgba(255,255,255,0.8)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const GLOW_COLORS = [0xffc61a, 0x7db2ff, 0xffffff, 0xffe07a].map((c) => new THREE.Color(c));

export class Effects {
  constructor(renderer, hudEl) {
    this.renderer = renderer;
    this.hud = hudEl;
    this.labels = [];
    // marker: two additive rings that pulse for a few seconds
    const mat = new THREE.MeshBasicMaterial({ color: 0xffc61a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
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

    this.dot = dotTexture();
    this._makeFireflies(140);
    this.bursts = [];
    this.rings = new Map();   // mission id -> ring mesh (mission fully completed)
    this.ringMat = new THREE.MeshBasicMaterial({ color: 0xffc61a, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    this.ringGeo = new THREE.RingGeometry(0.105, 0.118, 56);

    // easy-mode navigator: a glowing arrow above the robot pointing to the next mission
    // flat arrow lying above the robot, pointing towards -z (rotated to the target)
    const shape = new THREE.Shape();
    [[0, 0.065], [0.04, 0.012], [0.015, 0.012], [0.015, -0.045], [-0.015, -0.045], [-0.015, 0.012], [-0.04, 0.012]]
      .forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
    shape.closePath();
    const arrowGeo = new THREE.ShapeGeometry(shape);
    arrowGeo.rotateX(-Math.PI / 2);
    const fill = new THREE.Mesh(arrowGeo, new THREE.MeshBasicMaterial({ color: 0xffc61a, toneMapped: false, fog: false, side: THREE.DoubleSide }));
    const edge = new THREE.Mesh(arrowGeo, new THREE.MeshBasicMaterial({ color: 0x0a2a66, toneMapped: false, fog: false, side: THREE.DoubleSide }));
    edge.scale.setScalar(1.22); edge.position.y = -0.002;
    this.guide = new THREE.Group();
    this.guide.add(edge, fill);
    this.guide.visible = false;
    this.guideTarget = null;
    this.robotRef = null;
    renderer.scene.add(this.guide);
  }

  /** Bioluminescent fireflies drifting over the rainforest (one draw call). */
  _makeFireflies(n) {
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    this.ff = [];
    for (let i = 0; i < n; i++) {
      const p = { x: (Math.random() - 0.5) * 2.2, y: 0.03 + Math.random() * 0.22, z: (Math.random() - 0.5) * 1.3, ph: Math.random() * 10, sp: 0.3 + Math.random() * 0.7 };
      this.ff.push(p);
      const c = GLOW_COLORS[i % GLOW_COLORS.length];
      col.set([c.r, c.g, c.b], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size: 0.012, map: this.dot, vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
    this.fireflies = new THREE.Points(geo, mat);
    this.fireflies.frustumCulled = false;
    this.renderer.scene.add(this.fireflies);
  }

  /** Burst of glowing particles (scoring celebration). */
  burst(x, y, z, count = 48) {
    const pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
    const vel = [];
    for (let i = 0; i < count; i++) {
      pos.set([x, y, z], i * 3);
      const a = Math.random() * Math.PI * 2, e = 0.4 + Math.random() * 0.9, sp = 0.35 + Math.random() * 0.55;
      vel.push([Math.cos(a) * Math.cos(e) * sp, Math.sin(e) * sp * 1.4, Math.sin(a) * Math.cos(e) * sp]);
      const c = i % 3 ? GLOW_COLORS[0] : GLOW_COLORS[1 + (i % 3)];
      col.set([c.r, c.g, c.b], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size: 0.028, map: this.dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    this.renderer.scene.add(pts);
    this.bursts.push({ pts, vel, t: 0, life: 1.4 });
  }

  /** Persistent glowing ring around a fully completed mission. */
  setComplete(id, x, z, on) {
    let ring = this.rings.get(id);
    if (on && !ring) {
      ring = new THREE.Mesh(this.ringGeo, this.ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x, 0.0025, z);
      this.renderer.scene.add(ring);
      this.rings.set(id, ring);
    } else if (!on && ring) {
      this.renderer.scene.remove(ring);
      this.rings.delete(id);
    }
  }

  clearComplete() { for (const id of [...this.rings.keys()]) this.setComplete(id, 0, 0, false); }

  setQuality(name) { this.fireflies.visible = name !== 'low'; }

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
    // navigator arrow
    const r = this.robotRef, g = this.guideTarget;
    if (r && g) {
      const dx = g.x - r.x, dz = g.z - r.z, d = Math.hypot(dx, dz);
      this.guide.visible = d > 0.22 && this.guideFollowOnly !== false;
      this.guide.position.set(r.x, 0.14 + Math.sin(time * 4) * 0.01, r.z);
      this.guide.scale.setScalar(1 + 0.1 * Math.sin(time * 6));
      this.guide.rotation.y = Math.atan2(-dx, -dz);
    } else this.guide.visible = false;
    // fireflies
    const fp = this.fireflies.geometry.attributes.position;
    for (let i = 0; i < this.ff.length; i++) {
      const f = this.ff[i], t = time * f.sp + f.ph;
      fp.setXYZ(i, f.x + Math.sin(t * 0.7) * 0.06, f.y + Math.sin(t * 1.3) * 0.025, f.z + Math.cos(t * 0.6) * 0.05);
    }
    fp.needsUpdate = true;
    this.fireflies.material.opacity = 0.45 + 0.3 * Math.sin(time * 1.7);
    this.ringMat.opacity = 0.35 + 0.25 * Math.sin(time * 3);
    // bursts
    this.bursts = this.bursts.filter((b) => {
      b.t += dt;
      const a = b.pts.geometry.attributes.position;
      for (let i = 0; i < b.vel.length; i++) {
        const v = b.vel[i];
        v[1] -= 1.6 * dt;
        a.setXYZ(i, a.getX(i) + v[0] * dt, Math.max(0.002, a.getY(i) + v[1] * dt), a.getZ(i) + v[2] * dt);
      }
      a.needsUpdate = true;
      b.pts.material.opacity = Math.max(0, 1 - b.t / b.life);
      if (b.t >= b.life) { this.renderer.scene.remove(b.pts); b.pts.geometry.dispose(); b.pts.material.dispose(); return false; }
      return true;
    });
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
