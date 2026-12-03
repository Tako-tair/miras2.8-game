// Decorative LEGO flora placed at the corners of each mission model's footprint
// (visual only: no colliders, kept low so it never hides mechanisms).
import { Builder } from './lego-kit.mjs';

const LEAF = ['green', 'brightGreen', 'darkGreen', 'lime'];
const BLOOM = ['glowGreen', 'glowCyan', 'glowPink', 'glowYellow', 'magenta', 'orange', 'yellow'];

function rng(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

function plant(b, x, z, r) {
  b.plate(2, 2, LEAF[(r() * 4) | 0], x, 0, z);
  const kind = (r() * 3) | 0;
  if (kind === 0) {                       // fern: leaves fanning out
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + r();
      b.with(x + Math.cos(a) * 0.006, 0.0032, z + Math.sin(a) * 0.006, -a, (bb) => bb.box(0.016, 0.0016, 0.006, LEAF[i % 4], 0.006, 0.004, 0), 0, 0.35);
    }
  } else if (kind === 1) {                // glowing mushrooms
    for (let i = 0; i < 2; i++) {
      const dx = (i ? 0.005 : -0.004), dz = (i ? -0.003 : 0.004), h = 0.007 + i * 0.004;
      b.cylinder(0.0016, h, 'white', x + dx, 0.0032 + h / 2, z + dz, 'y', 6);
      b.cylinder(0.0055 - i * 0.001, 0.003, BLOOM[(r() * 4) | 0], x + dx, 0.0032 + h + 0.0015, z + dz, 'y', 10, 0.002);
    }
  } else {                                 // flower on a stem
    b.cylinder(0.0012, 0.016, 'green', x, 0.0112, z, 'y', 5);
    b.sphere(0.0042, BLOOM[(r() * BLOOM.length) | 0], x, 0.0205, z, 8, 6);
    b.box(0.01, 0.0015, 0.004, 'brightGreen', x + 0.004, 0.009, z);
  }
}

/** Adds a 'static_decor' group to `parent` around a footprint { w, d, x, z }. */
export function decorate(parent, footprint, seed) {
  const r = rng(seed);
  const b = new Builder();
  const hw = footprint.w / 2 + 0.014, hd = footprint.d / 2 + 0.014;
  const cx = footprint.x || 0, cz = footprint.z || 0;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    if (r() < 0.2) continue;
    plant(b, cx + sx * hw, cz + sz * hd, r);
  }
  const g = b.build('static_decor');
  parent.add(g);
}
