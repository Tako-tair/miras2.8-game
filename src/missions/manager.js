// Loads mission modules, places their GLB models on the field, batches the
// static parts, (re)builds physics on every restart and updates mission logic.
import * as THREE from 'three';
import { MissionKit, Placement } from './kit.js';
import { StaticBatcher } from '../core/batcher.js';

export class MissionManager {
  constructor(renderer, assets, defs) {
    this.renderer = renderer;
    this.assets = assets;
    this.defs = defs;
    this.visualRoot = null;
    this.staticBatch = null;
    this.instances = [];
    this.models = new Map();   // mission id -> { placements: { key: Object3D } }
    this.shared = {};
  }

  placementsOf(def, config) {
    const p = typeof def.placements === 'function' ? def.placements(config) : def.placements;
    return Object.fromEntries(Object.entries(p).map(([k, v]) => [k, new Placement(v)]));
  }

  /** World position to fly the camera to for a mission. */
  focusOf(def, config) {
    const pl = this.placementsOf(def, config);
    const P = pl.main || Object.values(pl)[0];
    return { x: P.pos.x, z: P.pos.z };
  }

  /** Footprints for the mat wireframes (world coords). */
  footprints(config) {
    const out = [];
    for (const def of this.defs) {
      const pl = this.placementsOf(def, config);
      for (const f of def.footprints || []) {
        const P = pl[f.placement || 'main'];
        const c = P.point([f.x || 0, 0, f.z || 0]);
        out.push({ x: c.x, z: c.z, w: f.w, d: f.d, ry: P.ry + (f.ry || 0) });
      }
    }
    return out;
  }

  /** Loads (or reloads) all mission visuals for the given configuration. */
  async loadVisuals(config) {
    const scene = this.renderer.scene;
    if (this.visualRoot) {
      scene.remove(this.visualRoot);
      for (const m of this.models.values()) for (const o of Object.values(m.dynamicNodes || {})) scene.remove(o);
    }
    if (this.staticBatch) { scene.remove(this.staticBatch); this.staticBatch.traverse((o) => o.geometry?.dispose()); }
    this.visualRoot = new THREE.Group();
    this.visualRoot.name = 'missions';
    this.models.clear();
    const batcher = new StaticBatcher();
    for (const def of this.defs) {
      const glb = await this.assets.model('missions/' + def.model);
      const placements = this.placementsOf(def, config);
      const entry = { placements: {}, placementTf: placements, dynamicNodes: {} };
      for (const [key, P] of Object.entries(placements)) {
        let node = glb.getObjectByName(key);
        if (!node) node = glb;
        node.position.copy(P.pos);
        node.quaternion.copy(P.quat);
        this.visualRoot.add(node);
        entry.placements[key] = node;
        // batch static parts
        node.updateMatrixWorld(true);
        const statics = [];
        node.traverse((o) => { if (o.name.startsWith('static')) statics.push(o); });
        for (const s of statics) { batcher.add(s); s.parent.remove(s); }
      }
      this.models.set(def.id, entry);
    }
    this.staticBatch = batcher.build('missions-static');
    this.renderer.prepareModel(this.staticBatch);
    scene.add(this.visualRoot, this.staticBatch);
  }

  /** Creates physics + logic for all missions (called on every restart). */
  build(physics, ground, options = {}) {
    this.instances = [];
    this.shared = {};
    for (const def of this.defs) {
      const entry = this.models.get(def.id);
      const kits = {};
      for (const [key, P] of Object.entries(entry.placementTf)) {
        kits[key] = new MissionKit({
          mission: def, physics, scene: this.renderer.scene, model: entry.placements[key],
          placement: P, ground, shared: this.shared,
        });
        // keep detached dynamic nodes findable across restarts
        kits[key]._nodeCache = entry.dynamicNodes;
        kits[key].easy = !!options.easy;
      }
      const kit = kits.main || Object.values(kits)[0];
      kit.kits = kits;
      const logic = def.build(kit, kits) || {};
      this.instances.push({ def, kits: Object.values(kits), logic });
    }
  }

  step(dt) {
    for (const inst of this.instances) {
      for (const k of inst.kits) k.stepJoints();
      inst.logic.update?.(dt);
    }
  }

  /** Colliders belonging to a mission (for the No Equipment Constraint). */
  collidersOf(inst) { return inst.kits.flatMap((k) => k.colliders); }
}
