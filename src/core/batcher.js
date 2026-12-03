// Merges static (never moving) model parts into one mesh per material and one
// InstancedMesh per stud colour. Cuts draw calls for the whole field.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export class StaticBatcher {
  constructor() {
    this.geos = new Map();   // material -> geometry[]
    this.studs = new Map();  // material -> { geometry, matrices[] }
  }

  /** Add every mesh under `root` using its current world transform. */
  add(root) {
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      if (!o.isMesh) return;
      if (o.isInstancedMesh) {
        const key = o.material;
        if (!this.studs.has(key)) this.studs.set(key, { geometry: o.geometry, matrices: [] });
        const m = new THREE.Matrix4();
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, m);
          this.studs.get(key).matrices.push(o.matrixWorld.clone().multiply(m));
        }
        return;
      }
      const g = o.geometry.clone();
      g.applyMatrix4(o.matrixWorld);
      for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal' && name !== 'color') g.deleteAttribute(name);
      const key = o.material;
      if (!this.geos.has(key)) this.geos.set(key, []);
      this.geos.get(key).push(g.index ? g : g);
    });
  }

  /** Builds a group with the merged meshes; the batcher is reset. */
  build(name = 'static-batch') {
    const group = new THREE.Group();
    group.name = name;
    for (const [mat, list] of this.geos) {
      const indexed = list.filter((g) => g.index), plain = list.filter((g) => !g.index);
      for (const part of [indexed, plain]) {
        if (!part.length) continue;
        const merged = mergeGeometries(part, false);
        if (!merged) continue;
        merged.computeBoundingSphere();
        const mesh = new THREE.Mesh(merged, mat);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.matrixAutoUpdate = false;
        group.add(mesh);
      }
      list.forEach((g) => g.dispose());
    }
    for (const [mat, { geometry, matrices }] of this.studs) {
      const im = new THREE.InstancedMesh(geometry, mat, matrices.length);
      matrices.forEach((m, i) => im.setMatrixAt(i, m));
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
      im.userData.studs = true;
      im.name = 'static__studs';
      im.receiveShadow = true;
      im.matrixAutoUpdate = false;
      group.add(im);
    }
    this.geos.clear();
    this.studs.clear();
    return group;
  }
}
