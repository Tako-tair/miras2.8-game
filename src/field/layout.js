// BIOGLOW field layout (Founders Edition), measured from the official
// Robot Game Rulebook 2026 (mission map p.8, home/launch areas p.6).
// Units: metres. World frame: origin = mat centre, +x = right (east),
// +z = towards the technicians (south / bottom edge of the mat), +y = up.
//
// Positions are approximations read from the rulebook images (±1–2 cm).
// Adjust here if you measure a real field — mission modules read these values.

export const TABLE = {
  // inner playing surface between the border walls (standard FLL table)
  innerW: 2.362,
  innerD: 1.143,
  wallT: 0.038,
  wallH: 0.064,
};

export const MAT = {
  w: 2.020,           // 2362 - 2 x 171 mm storage strips (RGR rule 9)
  d: 1.143,
};

// Optional: path to a mat image (2020 x 1143 mm aspect, top = north), e.g.
// 'assets/textures/mat.jpg'. When null, the procedural mat texture is used.
export const FIELD_CONFIG = { matImage: null };

export const STORAGE_W = (TABLE.innerW - MAT.w) / 2; // 0.171 m each side

const MX = MAT.w / 2;   // 1.010
const MZ = MAT.d / 2;   // 0.5715

// Launch areas are quarter circles in the two bottom corners of the mat.
export const LAUNCH = {
  left:  { cx: -MX, cz: MZ, r: 0.485, color: '#e3262f' },
  right: { cx: MX, cz: MZ, r: 0.485, color: '#2a62c9' },
};

// Home = launch area + storage strip on the same side (yellow dashed area in RGR p.6).
export function inHome(side, x, z) {
  const L = LAUNCH[side];
  if (side === 'left' && x < -MX) return x > -TABLE.innerW / 2 - 0.01 && Math.abs(z) <= MZ;
  if (side === 'right' && x > MX) return x < TABLE.innerW / 2 + 0.01 && Math.abs(z) <= MZ;
  return Math.hypot(x - L.cx, z - L.cz) <= L.r && z <= MZ + 0.01;
}
export function inLaunchArea(side, x, z) {
  const L = LAUNCH[side];
  return Math.hypot(x - L.cx, z - L.cz) <= L.r && Math.abs(x) <= MX && z <= MZ;
}

// Robot start poses (heading: radians around +y, 0 = facing north / -z).
export const START = {
  left:  { x: -0.80, z: 0.40, heading: -Math.PI / 4 },
  right: { x: 0.80, z: 0.40, heading: Math.PI / 4 },
};

// Mission model placements (centre of model footprint, rotation about +y).
export const MISSION_POSES = {
  m01: { x: -0.10, z: 0.44, ry: 0 },
  m01lidar: { x: 0.081, z: 0.328, ry: 0.5 },  // LiDAR map hinge next to the survey area
  m02: { x: -0.37, z: 0.04, ry: 0 },
  m03: { x: -0.915, z: -0.10, ry: 0 },
  m04: { x: -0.86, z: -0.42, ry: 0 },
  m05: { x: -0.63, z: -0.47, ry: 0 },
  m06: { x: 0.50, z: -0.43, ry: 0 },        // leafcutter nest (bags 8-10)
  m07: { x: 0.635, z: -0.47, ry: 0 },       // humongous fungus (bag 10)
  m08: { x: -0.40, z: -0.43, ry: 0 },       // big tree: Tangled + Research Platform (bags 11-15)
  m10spider: { x: -0.20, z: -0.47, ry: 0 },
  m10snail: { x: 0.08, z: -0.19, ry: 0.5 },
  m11: { x: 0.39, z: -0.03, ry: 0 },
  m12: { x: 0.895, z: -0.18, ry: 0 },
};

// Interchangeable model docks for missions 13-15 (white rounded squares on the mat).
// ry turns the model's front (local +z) towards the side a robot can reach.
export const DOCKS = {
  farm: { x: -0.01, z: -0.055, ry: 0 },
  city: { x: 0.275, z: 0.475, ry: Math.PI },
  mine: { x: 0.885, z: -0.45, ry: -Math.PI / 4 },   // corner dock: front faces south-west
};
export const DOCK_SIZE = 0.09;

/** Pose of the dock a model (m13/m14/m15) is assigned to, with the dock name. */
export function dockPose(config, missionId) {
  const dock = Object.keys(config.docks).find((d) => config.docks[d] === missionId) || 'farm';
  return { ...DOCKS[dock], dock };
}

// Team equipment that starts in home (keystone species model for M13).
export const KEYSTONE_START = { x: -0.95, z: 0.505, ry: 0.4 };

// Mat markings used by missions.
export const AREAS = {
  // M01 survey area: small square near the river (rotated)
  survey: { x: 0.05, z: 0.345, size: 0.06, ry: 0.5 },
  // M04 leaf habitat: nest + marked area around it
  leafHabitat: { x: -0.86, z: -0.42, w: 0.22, d: 0.20 },
};

// Black guide lines on the mat (polyline points [x, z]).
export const LINES = [
  [[-0.557, -0.240], [-0.498, -0.315], [-0.254, -0.324]],
  [[0.333, -0.399], [0.434, -0.299], [0.678, -0.299]],
  [[-0.070, 0.145], [0.014, 0.279]],
];
export const LINE_W = 0.022;
