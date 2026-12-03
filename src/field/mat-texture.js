// Procedural BIOGLOW mat texture (canvas). Recreates the layout and colour
// scheme of the official mat: rainforest canopy, rivers, farm, city, launch
// areas, guide lines, docks and mission-model wireframes.
// An official mat image can be used instead (see README, assets/textures/mat.jpg).
import * as THREE from 'three';
import { MAT, LAUNCH, DOCKS, DOCK_SIZE, AREAS, LINES, LINE_W } from './layout.js';

// River courses [points [x, z], width at start, width at end] (shared with the water shimmer mask).
export const RIVERS = [
  [[[-0.38, 0.57], [-0.27, 0.36], [-0.12, 0.18], [0.0, 0.10], [0.10, 0.06], [0.12, -0.05], [0.10, -0.18], [0.05, -0.30], [-0.02, -0.45], [-0.03, -0.57]], 0.07, 0.025],
  [[[0.10, 0.06], [0.25, 0.05], [0.33, -0.05], [0.45, -0.10], [0.58, -0.16], [0.72, -0.20], [0.85, -0.26], [1.0, -0.30]], 0.05, 0.03],
  [[[0.58, -0.16], [0.62, -0.30], [0.70, -0.42], [0.74, -0.57]], 0.03, 0.02],
  [[[0.02, 0.57], [0.03, 0.40], [0.08, 0.25], [0.10, 0.06]], 0.035, 0.05],
  [[[0.12, -0.05], [0.18, -0.20], [0.30, -0.28], [0.36, -0.45]], 0.025, 0.018],
];

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function createMatTexture(resolution = 2048, footprints = [], maxAnisotropy = 4) {
  const W = resolution, H = Math.round(resolution * MAT.d / MAT.w);
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const sx = W / MAT.w, sz = H / MAT.d;
  const X = (x) => (x + MAT.w / 2) * sx;
  const Z = (z) => (z + MAT.d / 2) * sz;
  const L = (m) => m * sx;
  const rand = rng(2026);

  // --- base canopy ---
  g.fillStyle = '#2f7d32';
  g.fillRect(0, 0, W, H);
  const greens = ['#2e7a2c', '#3c9a35', '#4fae3c', '#67c24a', '#2a6e2a', '#86cf52', '#3a8a3a'];
  const n = Math.round(2400 * (W / 2048) ** 1.2);
  for (let i = 0; i < n; i++) {
    const x = rand() * W, y = rand() * H, r = L(0.012 + rand() * 0.03);
    // crown shadow (sun from the north-west), crown with radial shading, highlight
    g.fillStyle = 'rgba(8,40,14,0.35)';
    g.beginPath(); g.arc(x + r * 0.22, y + r * 0.22, r, 0, Math.PI * 2); g.fill();
    const base = greens[(rand() * greens.length) | 0];
    const grad = g.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    grad.addColorStop(0, shade(base, 1.25));
    grad.addColorStop(0.7, base);
    grad.addColorStop(1, shade(base, 0.78));
    g.fillStyle = grad;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    if (rand() < 0.35) {
      g.fillStyle = 'rgba(255,255,230,0.10)';
      for (let k = 0; k < 3; k++) {
        const a = rand() * Math.PI * 2, d = r * 0.45;
        g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.28, 0, Math.PI * 2); g.fill();
      }
    }
  }
  // glowing fungi / bioluminescent dots on the forest floor
  for (let i = 0; i < Math.round(160 * (W / 2048)); i++) {
    const x = rand() * W, y = rand() * H * 0.7;
    g.fillStyle = ['rgba(125,255,106,0.55)', 'rgba(61,245,255,0.5)', 'rgba(255,95,210,0.45)'][i % 3];
    g.beginPath(); g.arc(x, y, L(0.0025), 0, Math.PI * 2); g.fill();
  }

  // --- dirt (orange earth) left/top-left and right edge ---
  const dirt = (pts, w) => {
    g.strokeStyle = '#d9824a'; g.lineWidth = L(w); g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke();
  };
  dirt([[-0.98, -0.05], [-0.78, -0.12], [-0.70, -0.25], [-0.62, -0.30], [-0.48, -0.28]], 0.05);
  dirt([[-0.70, -0.25], [-0.72, -0.40], [-0.66, -0.52]], 0.035);
  dirt([[-0.72, -0.12], [-0.55, 0.05], [-0.40, 0.25], [-0.30, 0.45]], 0.03);
  dirt([[0.70, -0.52], [0.82, -0.42], [0.95, -0.45]], 0.06);

  // --- farm (terracotta + plots) ---
  g.fillStyle = '#e8b48a';
  g.fillRect(X(-0.27), Z(-0.20), L(0.30), L(0.24));
  g.fillStyle = '#c96f3e';
  g.fillRect(X(-0.30), Z(0.0), L(0.16), L(0.20));
  for (let i = 0; i < 6; i++) {
    g.fillStyle = i % 2 ? '#8fbf5a' : '#6ea548';
    g.fillRect(X(-0.12 + i * 0.022), Z(0.0), L(0.016), L(0.12));
  }
  g.fillStyle = '#b5d98a';
  g.fillRect(X(-0.22), Z(-0.19), L(0.08), L(0.05));
  g.fillStyle = '#d63a2f';
  g.fillRect(X(-0.26), Z(-0.06), L(0.03), L(0.015));

  // --- rivers ---
  const river = (pts, w0, w1) => {
    for (let pass = -1; pass < 2; pass++) {
      if (pass === -1) {
        g.strokeStyle = 'rgba(214,190,120,0.75)'; g.lineCap = 'round'; g.lineJoin = 'round';
        for (let i = 1; i < pts.length; i++) {
          const t = i / (pts.length - 1);
          g.lineWidth = L((w0 + (w1 - w0) * t) * 1.25);
          g.beginPath(); g.moveTo(X(pts[i - 1][0]), Z(pts[i - 1][1])); g.lineTo(X(pts[i][0]), Z(pts[i][1])); g.stroke();
        }
        continue;
      }
      g.strokeStyle = pass ? '#4fb3e8' : '#2b86c8';
      g.lineCap = 'round'; g.lineJoin = 'round';
      for (let i = 1; i < pts.length; i++) {
        const t = i / (pts.length - 1);
        g.lineWidth = L((w0 + (w1 - w0) * t) * (pass ? 0.72 : 1));
        g.beginPath(); g.moveTo(X(pts[i - 1][0]), Z(pts[i - 1][1])); g.lineTo(X(pts[i][0]), Z(pts[i][1])); g.stroke();
      }
    }
  };

  for (const [pts, w0, w1] of RIVERS) river(pts, w0, w1);

  // --- city (bottom right) ---
  g.fillStyle = '#9aa3a8';
  g.fillRect(X(0.14), Z(0.30), L(0.38), L(0.28));
  g.fillStyle = '#6c757b';
  g.fillRect(X(0.30), Z(0.12), L(0.035), L(0.45));
  g.fillRect(X(0.15), Z(0.20), L(0.50), L(0.03));
  g.fillRect(X(0.55), Z(-0.05), L(0.035), L(0.30));
  const bcol = ['#e2dccf', '#c94c3c', '#5f8fbf', '#d9c27e', '#7c8c99', '#efefef'];
  for (let i = 0; i < 26; i++) {
    const bx = 0.16 + rand() * 0.40, bz = 0.32 + rand() * 0.22;
    g.fillStyle = bcol[(rand() * bcol.length) | 0];
    g.fillRect(X(bx), Z(bz), L(0.02 + rand() * 0.03), L(0.015 + rand() * 0.02));
  }
  // sports field + buildings in the right-centre
  g.fillStyle = '#3f8f3a'; g.fillRect(X(0.58), Z(-0.04), L(0.14), L(0.10));
  g.strokeStyle = '#ffffff'; g.lineWidth = L(0.002); g.strokeRect(X(0.585), Z(-0.035), L(0.13), L(0.09));
  g.fillStyle = '#b8b0a4'; g.fillRect(X(0.66), Z(0.08), L(0.16), L(0.08));

  // --- launch areas (white quarter circles with grid) ---
  for (const side of ['left', 'right']) {
    const la = LAUNCH[side];
    g.save();
    g.beginPath();
    g.moveTo(X(la.cx), Z(la.cz));
    g.arc(X(la.cx), Z(la.cz), L(la.r), side === 'left' ? -Math.PI / 2 : Math.PI, side === 'left' ? 0 : -Math.PI / 2, false);
    g.closePath();
    g.fillStyle = '#f7f8f6'; g.fill();
    g.clip();
    g.strokeStyle = '#c8d0dc'; g.lineWidth = Math.max(1, L(0.0012));
    for (let k = -1.0; k <= 1.0; k += 0.04) {
      g.beginPath(); g.moveTo(X(k), 0); g.lineTo(X(k), H); g.stroke();
      g.beginPath(); g.moveTo(0, Z(k)); g.lineTo(W, Z(k)); g.stroke();
    }
    g.restore();
    g.strokeStyle = la.color; g.lineWidth = L(0.006);
    g.beginPath();
    g.arc(X(la.cx), Z(la.cz), L(la.r), side === 'left' ? -Math.PI / 2 : Math.PI, side === 'left' ? 0 : -Math.PI / 2, false);
    g.stroke();
    // tick marks
    g.strokeStyle = '#1d2125'; g.lineWidth = L(0.002);
    for (let a = 0; a <= 90; a += 6) {
      const ang = (side === 'left' ? -a : 180 + a) * Math.PI / 180;
      const r0 = la.r - 0.015, r1 = la.r;
      g.beginPath();
      g.moveTo(X(la.cx + Math.cos(ang) * r0), Z(la.cz + Math.sin(ang) * r0));
      g.lineTo(X(la.cx + Math.cos(ang) * r1), Z(la.cz + Math.sin(ang) * r1));
      g.stroke();
    }
    for (let d = 0.04; d < la.r; d += 0.04) {
      const xx = side === 'left' ? la.cx + d : la.cx - d;
      g.beginPath(); g.moveTo(X(xx), Z(MAT.d / 2)); g.lineTo(X(xx), Z(MAT.d / 2 - (d % 0.2 < 0.01 ? 0.03 : 0.015))); g.stroke();
    }
  }
  // labels in launch areas
  g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillStyle = '#1d2125';
  g.font = `bold ${L(0.032)}px Arial, sans-serif`;
  g.fillText('MIRAS', X(-0.96), Z(0.40));
  g.font = `bold ${L(0.022)}px Arial, sans-serif`;
  g.fillText('ROBOTICS', X(-0.96), Z(0.44));
  g.fillStyle = '#e3262f';
  g.fillRect(X(-0.96), Z(0.465), L(0.13), L(0.026));
  g.fillStyle = '#fff'; g.font = `bold ${L(0.016)}px Arial, sans-serif`;
  g.fillText('CHALLENGE', X(-0.95), Z(0.478));
  // BIOGLOW badge (right)
  g.fillStyle = '#1f5e24'; g.fillRect(X(0.78), Z(0.39), L(0.17), L(0.05));
  g.fillStyle = '#b388e6'; g.fillRect(X(0.78), Z(0.44), L(0.17), L(0.014));
  g.fillStyle = '#e9ffe0'; g.font = `bold ${L(0.03)}px Arial, sans-serif`;
  g.fillText('BIOGLOW', X(0.79), Z(0.416));

  // --- docks ---
  for (const d of Object.values(DOCKS)) {
    roundRect(g, X(d.x - DOCK_SIZE / 2), Z(d.z - DOCK_SIZE / 2), L(DOCK_SIZE), L(DOCK_SIZE), L(0.015));
    g.fillStyle = '#ffffff'; g.fill();
    g.strokeStyle = '#e3262f'; g.lineWidth = L(0.004); g.stroke();
  }

  // --- guide lines (black with white edge) ---
  for (const pts of LINES) {
    for (const [col, w] of [['#ffffff', LINE_W + 0.012], ['#111111', LINE_W]]) {
      g.strokeStyle = col; g.lineWidth = L(w); g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke();
    }
  }

  // --- survey area (M01) ---
  {
    const a = AREAS.survey;
    g.save(); g.translate(X(a.x), Z(a.z)); g.rotate(-a.ry);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.fillRect(-L(a.size / 2), -L(a.size / 2), L(a.size), L(a.size));
    g.strokeStyle = '#111'; g.lineWidth = L(0.003);
    g.strokeRect(-L(a.size / 2), -L(a.size / 2), L(a.size), L(a.size));
    g.restore();
  }
  // --- leaf habitat (M04) ---
  {
    const a = AREAS.leafHabitat;
    g.fillStyle = 'rgba(190,240,150,0.35)';
    g.fillRect(X(a.x - a.w / 2), Z(a.z - a.d / 2), L(a.w), L(a.d));
    g.setLineDash([L(0.012), L(0.008)]);
    g.strokeStyle = '#f5ffe8'; g.lineWidth = L(0.003);
    g.strokeRect(X(a.x - a.w / 2), Z(a.z - a.d / 2), L(a.w), L(a.d));
    g.setLineDash([]);
  }

  // --- mission model wireframes (footprints registered by missions) ---
  g.strokeStyle = 'rgba(20,20,20,0.55)'; g.lineWidth = Math.max(1, L(0.0015));
  for (const f of footprints) {
    g.save(); g.translate(X(f.x), Z(f.z)); g.rotate(-(f.ry || 0));
    g.strokeRect(-L(f.w / 2), -L(f.d / 2), L(f.w), L(f.d));
    g.restore();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
  g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
  g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y);
  g.closePath();
}

function shade(hex, k) {
  const v = parseInt(hex.slice(1), 16);
  const c = (s) => Math.max(0, Math.min(255, Math.round(((v >> s) & 255) * k)));
  return `rgb(${c(16)},${c(8)},${c(0)})`;
}

/** White-on-black mask of the rivers (used as alphaMap for the animated water). */
export function createRiverMask(resolution = 1024) {
  const W = resolution, H = Math.round(resolution * MAT.d / MAT.w);
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const sx = W / MAT.w;
  const X = (x) => (x + MAT.w / 2) * sx, Z = (z) => (z + MAT.d / 2) * sx;
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [pts, w0, w1] of RIVERS) {
    for (let i = 1; i < pts.length; i++) {
      const t = i / (pts.length - 1);
      g.lineWidth = (w0 + (w1 - w0) * t) * 0.8 * sx;
      g.beginPath(); g.moveTo(X(pts[i - 1][0]), Z(pts[i - 1][1])); g.lineTo(X(pts[i][0]), Z(pts[i][1])); g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  return tex;
}

/** Tileable soft caustic pattern for moving highlights on the water. */
export function createCausticTexture(size = 256) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, size, size);
  const rand = rng(77);
  for (let i = 0; i < 90; i++) {
    const x = rand() * size, y = rand() * size, r = 4 + rand() * 16;
    for (const [ox, oy] of [[0, 0], [size, 0], [-size, 0], [0, size], [0, -size]]) {
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      gr.addColorStop(0, 'rgba(190,240,255,0.55)'); gr.addColorStop(1, 'rgba(190,240,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x + ox, y + oy, r, 0, Math.PI * 2); g.fill();
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
