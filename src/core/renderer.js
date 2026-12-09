// Three.js renderer with low / medium / high presets and automatic resolution
// scaling to keep the frame rate playable on integrated GPUs.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { LEGO_COLORS } from './lego-colors.js';

export const QUALITY = {
  low:    { maxPixelRatio: 0.75, antialias: false, shadows: false, shadowMap: 0,    studs: false, standard: false, matTex: 2048 },
  medium: { maxPixelRatio: 1.0,  antialias: true,  shadows: true,  shadowMap: 1024, studs: true,  standard: true,  matTex: 2048 },
  high:   { maxPixelRatio: 2.0,  antialias: true,  shadows: true,  shadowMap: 2048, studs: true,  standard: true,  matTex: 4096 },
};

export class Renderer {
  constructor(container, quality = 'medium') {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.background = skyTexture();
    this.scene.fog = new THREE.Fog(0x081534, 5, 11);
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.02, 30);
    this.qualityName = quality;
    this.q = QUALITY[quality] || QUALITY.medium;
    this.renderScale = 1;           // dynamic resolution factor (0.5 .. 1)
    this.autoScale = true;
    this.materials = new Map();     // 'lego:color' -> material (shared)
    this._createRenderer();
    this._createLights();
    this._fpsSamples = [];
    window.addEventListener('resize', () => this.resize());
  }

  _createRenderer() {
    if (this.renderer) {
      this.renderer.domElement.remove();
      this.renderer.dispose();
    }
    const r = new THREE.WebGLRenderer({ antialias: this.q.antialias, powerPreference: 'high-performance', stencil: false });
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = this.q.shadows;
    r.shadowMap.type = this.q.shadowMap >= 2048 ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    r.domElement.className = 'game-canvas';
    this.container.prepend(r.domElement);
    this.renderer = r;
    this.resize();
    this._applyEnvironment();
  }

  /** Soft studio reflections on LEGO plastic (medium/high only, generated once). */
  _applyEnvironment() {
    if (this._envTex) { this._envTex.dispose(); this._envTex = null; }
    this.scene.environment = null;
    if (!this.q.standard) return;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this._envTex = pmrem.fromScene(room, 0.04).texture;
    room.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
    pmrem.dispose();
    this.scene.environment = this._envTex;
    this.scene.environmentIntensity = 0.45;
  }

  /** Per-frame cosmetic animation: bioluminescent parts glow gently. */
  tick(time) {
    const k = 0.75 + 0.35 * Math.sin(time * 2.2);
    for (const [name, m] of this.materials) {
      if (LEGO_COLORS[name]?.glow) m.emissiveIntensity = k;
    }
  }

  _createLights() {
    const hemi = new THREE.HemisphereLight(0xe8f4ff, 0x2a3a5a, 1.05);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff4e0, 2.1);
    sun.position.set(-0.9, 2.6, 1.3);
    sun.target.position.set(0, 0, 0);
    const s = sun.shadow;
    s.camera.left = -1.35; s.camera.right = 1.35; s.camera.top = 0.8; s.camera.bottom = -0.8;
    s.camera.near = 0.5; s.camera.far = 5;
    s.bias = -0.0004; s.normalBias = 0.002;
    this.scene.add(sun, sun.target);
    this.sun = sun;
    this.applyShadowSettings();
  }

  applyShadowSettings() {
    this.sun.castShadow = this.q.shadows;
    if (this.q.shadows) {
      this.sun.shadow.mapSize.set(this.q.shadowMap, this.q.shadowMap);
      if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    }
  }

  setQuality(name) {
    const prev = this.q;
    this.qualityName = name;
    this.q = QUALITY[name] || QUALITY.medium;
    if (prev.antialias !== this.q.antialias) this._createRenderer();
    this.renderer.shadowMap.enabled = this.q.shadows;
    this.renderer.shadowMap.type = this.q.shadowMap >= 2048 ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    if (prev.antialias === this.q.antialias) this._applyEnvironment();
    this.applyShadowSettings();
    this.renderScale = 1;
    this.updateMaterials();
    this.scene.traverse((o) => {
      if (o.userData.studs) o.visible = this.q.studs;
      if (o.material) o.material.needsUpdate = true;
    });
    this.resize();
  }

  /** Shared LEGO material by colour name; Lambert on low quality. */
  material(colorName) {
    const key = colorName;
    if (this.materials.has(key)) return this.materials.get(key);
    const m = this._makeMaterial(colorName);
    this.materials.set(key, m);
    return m;
  }

  _makeMaterial(colorName) {
    if (colorName === 'vertex') {
      const m = this.q.standard
        ? new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.42, metalness: 0 })
        : new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });
      m.name = 'lego:vertex';
      return m;
    }
    const c = LEGO_COLORS[colorName] || { hex: 0xff00ff };
    const params = {
      color: c.hex,
      transparent: !!c.trans, opacity: c.trans ? 0.72 : 1,
      emissive: c.glow ? c.hex : 0x000000, emissiveIntensity: c.glow ? 0.85 : 0,
    };
    const m = this.q.standard
      ? new THREE.MeshStandardMaterial({ ...params, roughness: c.trans ? 0.15 : 0.42, metalness: 0 })
      : new THREE.MeshLambertMaterial(params);
    m.name = 'lego:' + colorName;
    return m;
  }

  updateMaterials() {
    for (const [name, old] of this.materials) {
      const isStd = old.isMeshStandardMaterial;
      if (isStd === this.q.standard) continue;
      const m = this._makeMaterial(name);
      this.materials.set(name, m);
      this.scene.traverse((o) => { if (o.material === old) o.material = m; });
      old.dispose();
    }
  }

  /** Replace GLB materials with shared library materials and set shadow flags. */
  prepareModel(root, { castShadow = true, receiveShadow = true } = {}) {
    root.traverse((o) => {
      if (!o.isMesh) return;
      const n = o.material?.name || '';
      if (n.startsWith('lego:')) o.material = this.material(n.slice(5));
      o.castShadow = castShadow && !o.userData.studs && !o.name.includes('__studs');
      o.receiveShadow = receiveShadow;
      if (o.isInstancedMesh && o.name.includes('__studs')) {
        o.userData.studs = true;
        o.visible = this.q.studs;
      }
    });
    return root;
  }

  resize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const pr = Math.min(window.devicePixelRatio || 1, this.q.maxPixelRatio) * this.renderScale;
    this.renderer.setPixelRatio(Math.max(0.4, pr));
    this.renderer.setSize(w, h, false);
    this.renderer.domElement.style.width = w + 'px';
    this.renderer.domElement.style.height = h + 'px';
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
  }

  /** Dynamic resolution: lower render scale when FPS stays under target. */
  adapt(frameDt) {
    if (!this.autoScale) return;
    this._fpsSamples.push(frameDt);
    if (this._fpsSamples.length < 90) return;
    const avg = this._fpsSamples.reduce((a, b) => a + b, 0) / this._fpsSamples.length;
    this._fpsSamples.length = 0;
    const fps = 1 / avg;
    let s = this.renderScale;
    if (fps < 42 && s > 0.55) s = Math.max(0.55, s - 0.1);
    else if (fps > 57 && s < 1) s = Math.min(1, s + 0.05);
    if (s !== this.renderScale) { this.renderScale = s; this.resize(); }
  }

  render() { this.renderer.render(this.scene, this.camera); }

  get info() { return this.renderer.info; }
}

/** Vertical gradient for the background (MIRAS 2.8 night-blue sky). */
function skyTexture() {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#030817');
  grad.addColorStop(0.55, '#0B2460');
  grad.addColorStop(0.8, '#163a8a');
  grad.addColorStop(1, '#06112C');
  g.fillStyle = grad; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
