// Competition table: surface, border walls, storage strips and the mat.
// Static rigid bodies only (cheap, never simulated).
import * as THREE from 'three';
import { RAPIER, COLLISION } from '../core/physics.js';
import { TABLE, MAT, STORAGE_W, FIELD_CONFIG } from './layout.js';
import { createMatTexture } from './mat-texture.js';

export class Field {
  constructor(renderer) {
    this.renderer = renderer;
    this.group = new THREE.Group();
    this.group.name = 'field';
    this.matMesh = null;
    this._buildTable();
    renderer.scene.add(this.group);
  }

  _buildTable() {
    const { innerW, innerD, wallT, wallH } = TABLE;
    const wood = new THREE.MeshLambertMaterial({ color: 0x2a2d31 });
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x1b1e22, roughness: 0.8 });
    const top = new THREE.MeshLambertMaterial({ color: 0x111316 });
    // table body
    const body = new THREE.Mesh(new THREE.BoxGeometry(innerW + wallT * 2 + 0.06, 0.04, innerD + wallT * 2 + 0.06), wood);
    body.position.y = -0.021;
    body.receiveShadow = true;
    this.group.add(body);
    // storage strips (matte black)
    for (const s of [-1, 1]) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(STORAGE_W, innerD), top);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(s * (MAT.w / 2 + STORAGE_W / 2), 0.0004, 0);
      strip.receiveShadow = true;
      this.group.add(strip);
    }
    // border walls
    const mk = (w, d, x, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), wallMat);
      m.position.set(x, wallH / 2, z);
      m.castShadow = true; m.receiveShadow = true;
      this.group.add(m);
    };
    mk(innerW + wallT * 2, wallT, 0, -innerD / 2 - wallT / 2);
    mk(innerW + wallT * 2, wallT, 0, innerD / 2 + wallT / 2);
    mk(wallT, innerD, -innerW / 2 - wallT / 2, 0);
    mk(wallT, innerD, innerW / 2 + wallT / 2, 0);
    // floor below
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshLambertMaterial({ color: 0x0e1813 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.75;
    this.group.add(floor);
  }

  /** (Re)creates the mat texture. Uses FIELD_CONFIG.matImage when set. */
  async buildMat(resolution, footprints) {
    let tex = null;
    if (FIELD_CONFIG.matImage) {
      try {
        tex = await new THREE.TextureLoader().loadAsync(FIELD_CONFIG.matImage);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
      } catch (e) { console.warn('Mat image not found, using procedural mat', e); }
    }
    if (!tex) tex = createMatTexture(resolution, footprints, this.renderer.renderer.capabilities.getMaxAnisotropy());
    if (!this.matMesh) {
      const geo = new THREE.PlaneGeometry(MAT.w, MAT.d);
      geo.rotateX(-Math.PI / 2);
      this.matMesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex }));
      this.matMesh.position.y = 0.0008;
      this.matMesh.receiveShadow = true;
      this.matMesh.name = 'mat';
      this.group.add(this.matMesh);
    } else {
      this.matMesh.material.map.dispose();
      this.matMesh.material.map = tex;
      this.matMesh.material.needsUpdate = true;
    }
  }

  /** Static physics for the table. Returns the ground collider. */
  createPhysics(physics) {
    const { innerW, innerD, wallT, wallH } = TABLE;
    const body = physics.body(RAPIER.RigidBodyDesc.fixed());
    const ground = physics.collider(
      RAPIER.ColliderDesc.cuboid(innerW / 2 + 0.2, 0.02, innerD / 2 + 0.2)
        .setTranslation(0, -0.02, 0).setFriction(0.6).setRestitution(0.05)
        .setCollisionGroups(COLLISION.ground),
      body, { kind: 'ground' });
    const wall = (hx, hz, x, z) => physics.collider(
      RAPIER.ColliderDesc.cuboid(hx, wallH / 2 + 0.004, hz).setTranslation(x, wallH / 2 + 0.004, z)
        .setFriction(0.3).setCollisionGroups(COLLISION.static),
      body, { kind: 'wall' });
    wall(innerW / 2 + wallT, wallT / 2, 0, -innerD / 2 - wallT / 2);
    wall(innerW / 2 + wallT, wallT / 2, 0, innerD / 2 + wallT / 2);
    wall(wallT / 2, innerD / 2, -innerW / 2 - wallT / 2, 0);
    wall(wallT / 2, innerD / 2, innerW / 2 + wallT / 2, 0);
    this.ground = ground;
    return ground;
  }
}
