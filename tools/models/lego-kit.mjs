// LEGO-style procedural model kit (build-time only, runs in Node).
// Produces optimized THREE groups: one merged mesh per colour and one
// InstancedMesh per colour for studs (exported as EXT_mesh_gpu_instancing).
// Hidden internal details are intentionally not modelled.

import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { LEGO_COLORS } from '../../src/core/lego-colors.js';

export const S = 0.008;   // stud pitch, m
export const P = 0.0032;  // plate height, m
export const B = 0.0096;  // brick height, m
const GAP = 0.0002;       // visual seam between neighbouring elements

const STUD_R = 0.0024;
const STUD_H = 0.0017;
const studGeometry = (() => {
  const g = new THREE.CylinderGeometry(STUD_R, STUD_R, STUD_H, 10, 1, false);
  g.translate(0, STUD_H / 2, 0);
  g.deleteAttribute('uv');
  return g;
})();

function cleanGeo(g) {
  if (g.index) g = g.toNonIndexed();
  for (const name of Object.keys(g.attributes)) {
    if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
  }
  return g;
}

export class Builder {
  constructor() {
    this.parts = new Map();   // colour -> BufferGeometry[]
    this.studs = new Map();   // colour -> Matrix4[]
    this.matrix = new THREE.Matrix4();
    this.stack = [];
  }

  // ---- transform stack -------------------------------------------------
  push(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    this.stack.push(this.matrix.clone());
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')),
      new THREE.Vector3(1, 1, 1));
    this.matrix.multiply(m);
    return this;
  }
  pop() { this.matrix = this.stack.pop(); return this; }
  with(x, y, z, ry, fn, rx = 0, rz = 0) { this.push(x, y, z, ry, rx, rz); fn(this); this.pop(); return this; }

  _add(color, geo, local) {
    if (!LEGO_COLORS[color]) throw new Error('Unknown LEGO colour ' + color);
    geo = cleanGeo(geo);
    const m = this.matrix.clone();
    if (local) m.multiply(local);
    geo.applyMatrix4(m);
    if (!this.parts.has(color)) this.parts.set(color, []);
    this.parts.get(color).push(geo);
  }

  _stud(color, x, y, z) {
    const m = this.matrix.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z));
    if (!this.studs.has(color)) this.studs.set(color, []);
    this.studs.get(color).push(m);
  }

  // ---- primitives (sizes in metres, position = centre) ------------------
  box(w, h, d, color, x = 0, y = 0, z = 0) {
    // LEGO elements have softly rounded edges that catch highlights; tiny parts stay plain boxes
    const m = Math.min(w, h, d);
    const geo = m > 0.0025 ? new RoundedBoxGeometry(w, h, d, 1, Math.min(0.0007, m * 0.22)) : new THREE.BoxGeometry(w, h, d);
    this._add(color, geo, new THREE.Matrix4().makeTranslation(x, y, z));
    return this;
  }
  cylinder(r, h, color, x = 0, y = 0, z = 0, axis = 'y', seg = 16, rTop = r) {
    const g = new THREE.CylinderGeometry(rTop, r, h, seg);
    if (axis === 'x') g.rotateZ(Math.PI / 2);
    if (axis === 'z') g.rotateX(Math.PI / 2);
    this._add(color, g, new THREE.Matrix4().makeTranslation(x, y, z));
    return this;
  }
  sphere(r, color, x = 0, y = 0, z = 0, ws = 12, hs = 8) {
    this._add(color, new THREE.SphereGeometry(r, ws, hs), new THREE.Matrix4().makeTranslation(x, y, z));
    return this;
  }
  cone(r, h, color, x = 0, y = 0, z = 0, seg = 12) {
    const g = new THREE.ConeGeometry(r, h, seg);
    this._add(color, g, new THREE.Matrix4().makeTranslation(x, y + h / 2, z));
    return this;
  }
  geometry(geo, color) { this._add(color, geo); return this; }

  /**
   * Draws collider-style boxes ({ hx, hy, hz, c:[x,y,z], rx, ry, rz }) so visuals
   * match physics exactly. opts.studs adds studs on the top face of unrotated boxes.
   */
  blocks(list, color, opts = {}) {
    for (const bx of list) {
      const c = bx.c || [0, 0, 0];
      this.push(c[0], c[1], c[2], bx.ry || 0, bx.rx || 0, bx.rz || 0);
      if (bx.ball) this.sphere(bx.r, color, 0, 0, 0, 12, 8);
      else if (bx.cyl) this.cylinder(bx.r, bx.hy * 2, color, 0, 0, 0, 'y', 16);
      else {
        this.box(bx.hx * 2 - GAP, bx.hy * 2, bx.hz * 2 - GAP, color);
        if (opts.studs && !bx.rx && !bx.rz) {
          const nx = Math.max(1, Math.floor((bx.hx * 2 + 0.001) / S)), nz = Math.max(1, Math.floor((bx.hz * 2 + 0.001) / S));
          for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) this._stud(opts.studColor || color, (i - (nx - 1) / 2) * S, bx.hy, (j - (nz - 1) / 2) * S);
        }
      }
      this.pop();
    }
    return this;
  }

  // ---- LEGO elements ----------------------------------------------------
  /** Brick/plate: size in studs (w along x, d along z) and plates (h). Position = bottom centre. */
  brick(w, d, plates, color, x = 0, y = 0, z = 0, opts = {}) {
    const W = w * S - GAP, D = d * S - GAP, H = plates * P;
    this.box(W, H, D, color, x, y + H / 2, z);
    if (opts.studs !== false) {
      const studColor = opts.studColor || color;
      for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) {
        this._stud(studColor, x + (i - (w - 1) / 2) * S, y + H, z + (j - (d - 1) / 2) * S);
      }
    }
    return this;
  }
  plate(w, d, color, x, y, z, opts) { return this.brick(w, d, 1, color, x, y, z, opts); }
  tile(w, d, color, x, y, z) { return this.brick(w, d, 1, color, x, y, z, { studs: false }); }

  /** Round brick (1x1 or 2x2 style): diameter in studs, height in plates. */
  round(diaStuds, plates, color, x = 0, y = 0, z = 0, opts = {}) {
    const r = diaStuds * S / 2 - GAP, H = plates * P;
    this.cylinder(r, H, color, x, y + H / 2, z, 'y', 16);
    if (opts.studs !== false) {
      if (diaStuds === 1) this._stud(color, x, y + H, z);
      else for (let i = 0; i < diaStuds; i++) for (let j = 0; j < diaStuds; j++)
        this._stud(color, x + (i - (diaStuds - 1) / 2) * S, y + H, z + (j - (diaStuds - 1) / 2) * S);
    }
    return this;
  }

  /** Technic liftarm with `holes` holes, laid along local x, holes along z. Position = centre. */
  beam(holes, color, x = 0, y = 0, z = 0, opts = {}) {
    const len = (holes - 1) * S;
    const r = 0.0037, hr = 0.0024, t = opts.thick === false ? 0.0036 : 0.0072;
    const shape = new THREE.Shape();
    shape.moveTo(-len / 2, -r);
    shape.lineTo(len / 2, -r);
    shape.absarc(len / 2, 0, r, -Math.PI / 2, Math.PI / 2, false);
    shape.lineTo(-len / 2, r);
    shape.absarc(-len / 2, 0, r, Math.PI / 2, Math.PI * 1.5, false);
    if (opts.holes !== false) {
      for (let i = 0; i < holes; i++) {
        const h = new THREE.Path();
        h.absarc(-len / 2 + i * S, 0, hr, 0, Math.PI * 2, true);
        shape.holes.push(h);
      }
    }
    const g = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: 5 });
    g.translate(0, 0, -t / 2);
    this._add(color, g, new THREE.Matrix4().makeTranslation(x, y, z));
    return this;
  }

  /** Wheel with tyre; axis along x. Position = wheel centre. */
  wheel(radius, width, tyreColor, hubColor, x = 0, y = 0, z = 0) {
    const pts = [];
    const ri = radius * 0.62, ro = radius, hw = width / 2, bev = Math.min(width * 0.25, radius * 0.12);
    pts.push(new THREE.Vector2(ri, -hw));
    pts.push(new THREE.Vector2(ro - bev, -hw));
    pts.push(new THREE.Vector2(ro, -hw + bev));
    pts.push(new THREE.Vector2(ro, hw - bev));
    pts.push(new THREE.Vector2(ro - bev, hw));
    pts.push(new THREE.Vector2(ri, hw));
    const tyre = new THREE.LatheGeometry(pts, 24);
    tyre.rotateZ(Math.PI / 2);
    this._add(tyreColor, tyre, new THREE.Matrix4().makeTranslation(x, y, z));
    // tread blocks for visible rotation
    const n = 12;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const m = new THREE.Matrix4().makeTranslation(x, y, z)
        .multiply(new THREE.Matrix4().makeRotationX(a))
        .multiply(new THREE.Matrix4().makeTranslation(0, ro + 0.0006, 0));
      this._add(tyreColor, new THREE.BoxGeometry(width * 0.8, 0.0014, radius * 0.18), m);
    }
    const hub = new THREE.CylinderGeometry(ri, ri, width * 0.92, 16);
    hub.rotateZ(Math.PI / 2);
    this._add(hubColor, hub, new THREE.Matrix4().makeTranslation(x, y, z));
    // spokes on outer face give a visible rotation cue
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Matrix4().makeTranslation(x, y, z)
        .multiply(new THREE.Matrix4().makeRotationX(i * Math.PI / 3));
      this._add('dbg', new THREE.BoxGeometry(width * 0.96, ri * 1.7, 0.0018), m);
    }
    return this;
  }

  // ---- output -----------------------------------------------------------
  /**
   * Returns a Group: all opaque colours merged into ONE vertex-coloured mesh (one draw
   * call), transparent/glowing colours as separate meshes. Studs of static parts
   * (name starts with "static") become InstancedMeshes (batched field-wide at runtime);
   * studs of moving parts are merged into the part's mesh.
   */
  build(name = 'part', userData = {}) {
    const group = new THREE.Group();
    group.name = name;
    Object.assign(group.userData, userData);
    const instanced = name.startsWith('static');
    const opaque = [];
    const addColored = (geo, color) => {
      const c = new THREE.Color(LEGO_COLORS[color].hex);   // linear working space
      const n = geo.attributes.position.count;
      const arr = new Uint8Array(n * 4);
      const r = Math.round(c.r * 255), gg = Math.round(c.g * 255), bb = Math.round(c.b * 255);
      for (let i = 0; i < n; i++) { arr[i * 4] = r; arr[i * 4 + 1] = gg; arr[i * 4 + 2] = bb; arr[i * 4 + 3] = 255; }
      geo.setAttribute('color', new THREE.BufferAttribute(arr, 4, true));
      opaque.push(geo);
    };
    for (const [color, geos] of this.parts) {
      const c = LEGO_COLORS[color];
      if (c.trans || c.glow) {
        group.add(this._mesh(geos, makeMaterial(color), `${name}__${color}`));
      } else {
        for (const g of geos) addColored(g, color);
      }
    }
    for (const [color, mats] of this.studs) {
      const c = LEGO_COLORS[color];
      if (instanced || c.trans || c.glow) {
        const im = new THREE.InstancedMesh(studGeometry, makeMaterial(color), mats.length);
        mats.forEach((m, i) => im.setMatrixAt(i, m));
        im.name = `${name}__studs_${color}`;
        im.userData.studs = true;
        group.add(im);
      } else {
        for (const m of mats) { const g = cleanGeo(studGeometry.clone()); g.applyMatrix4(m); addColored(g, color); }
      }
    }
    if (opaque.length) group.add(this._mesh(opaque, makeMaterial('vertex'), `${name}__lego`));
    this.parts = new Map();
    this.studs = new Map();
    return group;
  }

  _mesh(geos, material, meshName) {
    let merged = mergeGeometries(geos, false);
    merged.normalizeNormals();
    merged = mergeVertices(merged, 1e-5);
    merged.computeBoundingBox();
    merged.computeBoundingSphere();
    const mesh = new THREE.Mesh(merged, material);
    mesh.name = meshName;
    return mesh;
  }
}

const materialCache = new Map();
export function makeMaterial(color) {
  if (materialCache.has(color)) return materialCache.get(color);
  if (color === 'vertex') {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.4, metalness: 0 });
    m.name = 'lego:vertex';
    materialCache.set(color, m);
    return m;
  }
  const c = LEGO_COLORS[color];
  const m = new THREE.MeshStandardMaterial({
    color: c.hex, roughness: c.trans ? 0.15 : 0.38, metalness: 0,
    transparent: !!c.trans, opacity: c.trans ? 0.7 : 1,
    emissive: c.glow ? c.hex : 0x000000, emissiveIntensity: c.glow ? 0.9 : 0,
  });
  m.name = 'lego:' + color;
  materialCache.set(color, m);
  return m;
}

/** Empty node used as a named anchor (pivot / mount point). */
export function anchor(name, x = 0, y = 0, z = 0) {
  const o = new THREE.Group();
  o.name = name;
  o.position.set(x, y, z);
  return o;
}
