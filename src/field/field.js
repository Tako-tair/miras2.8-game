// Competition table: surface, border walls, storage strips and the mat.
// Static rigid bodies only (cheap, never simulated).
import * as THREE from 'three';
import { RAPIER, COLLISION } from '../core/physics.js';
import { TABLE, MAT, STORAGE_W, FIELD_CONFIG } from './layout.js';
import { createMatTexture, createRiverMask, createCausticTexture } from './mat-texture.js';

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
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshLambertMaterial({ color: 0x08132e }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.75;
    floor.receiveShadow = true;
    this.group.add(floor);
    this._buildSurroundings(innerW + wallT * 2, innerD + wallT * 2);
  }

  /** Table legs, a bioluminescent glow on the floor and a LEGO rainforest around the table. */
  _buildSurroundings(W, D) {
    const legMat = new THREE.MeshLambertMaterial({ color: 0x1a1d21 });
    const legGeo = new THREE.BoxGeometry(0.07, 0.71, 0.07);
    const legs = new THREE.InstancedMesh(legGeo, legMat, 6);
    [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1]].forEach(([x, z], i) => {
      legs.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x * (W / 2 - 0.08), -0.395, z * (D / 2 - 0.08)));
    });
    this.group.add(legs);
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(W + 0.04, 0.09, D + 0.04), new THREE.MeshLambertMaterial({ color: 0x0f2457, emissive: 0x1e5bc6, emissiveIntensity: 0.45 }));
    skirt.position.y = -0.085;
    this.group.add(skirt);

    // floor glow halo
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(128, 128, 10, 128, 128, 128);
    grad.addColorStop(0, 'rgba(61,123,234,0.6)'); grad.addColorStop(0.5, 'rgba(255,198,26,0.12)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.6), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.rotation.x = -Math.PI / 2; halo.position.y = -0.748;
    this.group.add(halo);

    // LEGO-style rainforest: trunks + stacked foliage + glowing mushrooms (instanced)
    const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
    const N = 34;
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.045, 0.42, 8), new THREE.MeshLambertMaterial({ color: 0x582a12 }), N);
    const leaf = new THREE.InstancedMesh(new THREE.ConeGeometry(0.2, 0.32, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), N * 3);
    const shroom = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff }), N * 2);
    const greens = [0x1e5bc6, 0x0055bf, 0x14386e, 0x3d7bea].map((h) => new THREE.Color(h)); // LEGO blues (site palette)
    const glows = [0xffc61a, 0x7db2ff, 0xffe07a].map((h) => new THREE.Color(h));
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3();
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 + rnd() * 0.12;
      const rx = W / 2 + 0.55 + rnd() * 0.9, rz = D / 2 + 0.5 + rnd() * 0.7;
      const x = Math.cos(a) * rx, z = Math.sin(a) * rz, s = 0.8 + rnd() * 0.7;
      trunk.setMatrixAt(i, m.compose(p.set(x, -0.75 + 0.21 * s, z), q.identity(), sc.set(s, s, s)));
      for (let k = 0; k < 3; k++) {
        const ks = s * (1.15 - k * 0.25);
        leaf.setMatrixAt(i * 3 + k, m.compose(p.set(x, -0.75 + (0.42 + k * 0.17) * s, z), q.identity(), sc.set(ks, ks, ks)));
        leaf.setColorAt(i * 3 + k, greens[(i + k) % greens.length]);
      }
      for (let k = 0; k < 2; k++) {
        const ma = rnd() * Math.PI * 2;
        shroom.setMatrixAt(i * 2 + k, m.compose(p.set(x + Math.cos(ma) * 0.18, -0.75, z + Math.sin(ma) * 0.18), q.identity(), sc.setScalar(0.6 + rnd())));
        shroom.setColorAt(i * 2 + k, glows[(i + k) % 3]);
      }
    }
    for (const im of [trunk, leaf, shroom]) { im.frustumCulled = false; this.group.add(im); }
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
      // animated water shimmer over the rivers (one transparent draw call)
      const caustic = createCausticTexture(256);
      caustic.repeat.set(9, 5);
      const water = new THREE.Mesh(geo.clone(), new THREE.MeshBasicMaterial({
        map: caustic, alphaMap: createRiverMask(1024), transparent: true, depthWrite: false,
        blending: THREE.AdditiveBlending, opacity: 0.85,
      }));
      water.position.y = 0.0012;
      water.name = 'water';
      this.water = water;
      this.group.add(water);
    } else {
      this.matMesh.material.map.dispose();
      this.matMesh.material.map = tex;
      this.matMesh.material.needsUpdate = true;
    }
  }

  /** Moves the water highlights (called every frame). */
  animate(time) {
    if (!this.water) return;
    const m = this.water.material.map;
    m.offset.set(time * 0.018, time * 0.011);
    this.water.material.opacity = 0.65 + 0.2 * Math.sin(time * 1.3);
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
