// Round MIRAS 2.8 club badge on a short mast at the back of the robot.
// Visual only (no colliders). The logo faces both ways, so it is seen from the
// chase camera behind the robot and from the front in the free camera. It stays
// low enough not to hide the easy-mode guide arrow (y = 0.14) or the attachments.
import * as THREE from 'three';

export const BADGE = {
  radius: 0.03,           // 60 mm badge
  thickness: 0.003,
  center: [0, 0.098, 0.084],
  tilt: -0.6,             // leans forward so the logo looks up at the chase camera
  mastBottom: 0.05,
  logo: 'assets/logo.webp',
};

let logoTexture = null;
function loadLogo(renderer) {
  if (!logoTexture) {
    logoTexture = new THREE.TextureLoader().load(BADGE.logo);
    logoTexture.colorSpace = THREE.SRGBColorSpace;
    logoTexture.anisotropy = Math.min(8, renderer?.renderer?.capabilities.getMaxAnisotropy?.() || 1);
  }
  return logoTexture;
}

export function buildTeamBadge(renderer) {
  const { radius: R, thickness: T, center: [cx, cy, cz], tilt, mastBottom } = BADGE;
  const g = new THREE.Group();
  g.name = 'team-badge';

  const tex = loadLogo(renderer);
  const face = new THREE.MeshStandardMaterial({
    map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.32,
    roughness: 0.38, metalness: 0, transparent: true, alphaTest: 0.5,
  });
  face.name = 'team-badge:logo';
  const yellow = renderer.material('yellow');
  const black = renderer.material('black');

  // disc body (navy) with a brick-yellow rim, like the logo ring on the team site
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(R, R, T, 48), new THREE.MeshStandardMaterial({ color: 0x0a2a66, roughness: 0.5 }));
  disc.rotation.x = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.0028, 10, 56), yellow);
  const geo = new THREE.CircleGeometry(R * 0.965, 48);
  const back = new THREE.Mesh(geo, face);       // faces +z: towards the chase camera
  back.position.z = T / 2 + 0.0004;
  const front = new THREE.Mesh(geo, face);      // faces -z: seen from the front
  front.rotation.y = Math.PI;
  front.position.z = -T / 2 - 0.0004;
  const plate = new THREE.Group();
  plate.add(disc, rim, back, front);
  plate.position.set(cx, cy, cz);
  plate.rotation.x = tilt;

  // Technic-axle mast with a yellow collar
  const mastH = cy - mastBottom;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.0024, 0.0024, mastH, 10), black);
  mast.position.set(cx, mastBottom + mastH / 2, cz);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.006, 14), yellow);
  collar.position.set(cx, mastBottom + 0.003, cz);

  g.add(mast, collar, plate);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
  return g;
}
