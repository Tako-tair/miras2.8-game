// GLB loading with a cache. Returned scenes are clones sharing geometry/materials.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export class Assets {
  constructor(renderer, base = 'assets/models/') {
    this.renderer = renderer;
    this.base = base;
    this.loader = new GLTFLoader();
    this.cache = new Map();
    this.onProgress = null;
    this.loaded = 0;
    this.requested = 0;
  }

  /** Loads a GLB once; returns a fresh clone of its scene. */
  async model(name) {
    if (!this.cache.has(name)) {
      this.requested++;
      const p = this.loader.loadAsync(this.base + name + '.glb').then((gltf) => {
        this.loaded++;
        this.onProgress?.(this.loaded, this.requested);
        this.renderer.prepareModel(gltf.scene);
        return gltf.scene;
      });
      this.cache.set(name, p);
    }
    const scene = await this.cache.get(name);
    return scene.clone(true);
  }

  async preload(names) {
    await Promise.all(names.map((n) => this.model(n)));
  }
}

/** Finds a direct or nested child by exact name. */
export function part(root, name) {
  let found = null;
  root.traverse((o) => { if (!found && o.name === name) found = o; });
  return found;
}
