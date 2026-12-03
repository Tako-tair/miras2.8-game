// Generates all GLB models into assets/models from procedural LEGO definitions.
// Usage: npm run build:models
import { writeFile, mkdir, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { buildRobot, buildPusher, buildLifter, buildGripper } from './models/robot.mjs';
import { decorate } from './models/decor.mjs';

// --- minimal browser shims needed by GLTFExporter in Node ---
globalThis.FileReader = class {
  readAsArrayBuffer(blob) { blob.arrayBuffer().then((r) => { this.result = r; this.onloadend?.(); this.onload?.({ target: this }); }); }
  readAsDataURL(blob) {
    blob.arrayBuffer().then((r) => {
      this.result = 'data:' + (blob.type || 'application/octet-stream') + ';base64,' + Buffer.from(r).toString('base64');
      this.onloadend?.(); this.onload?.({ target: this });
    });
  }
};

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'assets', 'models');

async function exportGLB(object, file) {
  const exporter = new GLTFExporter();
  const glb = await exporter.parseAsync(object, { binary: true, onlyVisible: true });
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, Buffer.from(glb));
  let tris = 0, meshes = 0;
  object.traverse((o) => {
    if (o.isMesh) {
      meshes++;
      const n = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
      tris += o.isInstancedMesh ? n * o.count : n;
    }
  });
  console.log(`  ${path.relative(root, file).padEnd(44)} ${String(Math.round(glb.byteLength / 1024)).padStart(5)} KB  ${String(meshes).padStart(3)} meshes  ${String(Math.round(tris)).padStart(6)} tris`);
}

const only = process.argv[2];
console.log('Building GLB models…');
if (!only || only === 'robot') {
  await exportGLB(buildRobot(), path.join(out, 'robot.glb'));
  await exportGLB(buildPusher(), path.join(out, 'att_pusher.glb'));
  await exportGLB(buildLifter(), path.join(out, 'att_lifter.glb'));
  await exportGLB(buildGripper(), path.join(out, 'att_gripper.glb'));
}

// Each mission folder may contain model.mjs exporting `buildModel()` (one GLB per mission).
const missionsDir = path.join(root, 'src', 'missions');
for (const dir of (await readdir(missionsDir, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
  const modelFile = path.join(missionsDir, dir, 'model.mjs');
  if (!existsSync(modelFile)) continue;
  if (only && only !== 'robot' && !dir.startsWith(only)) continue;
  if (only === 'robot') continue;
  const mod = await import(pathToFileURL(modelFile).href);
  const models = await mod.buildModels();
  // decorative flora around the main placement (uses the footprint from spec.js)
  const specFile = path.join(missionsDir, dir, 'spec.js');
  if (existsSync(specFile)) {
    const { SPEC } = await import(pathToFileURL(specFile).href);
    for (const [name, obj] of Object.entries(models)) {
      const main = obj.getObjectByName('main');
      if (main && SPEC?.footprint) decorate(main, SPEC.footprint, parseInt(name.slice(1), 10) * 7919 + 13);
    }
  }
  for (const [name, obj] of Object.entries(models)) {
    await exportGLB(obj, path.join(out, 'missions', `${name}.glb`));
  }
}
console.log('Done.');
