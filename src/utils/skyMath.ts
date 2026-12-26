/**
 * World-locked 3D camera rotation & spherical projection math.
 * Stored as 3x3 row-major matrices; camera looks along -Z in camera space,
 * +X is right, +Y is up.
 * World basis: +X = East, +Y = Up / Zenith, +Z = South (-Z = North).
 */

export type Mat3 = [
  number, number, number,
  number, number, number,
  number, number, number,
];

export type Vec3 = [number, number, number];

export interface ProjectedPoint {
  x: number;
  y: number;
  visible: boolean;
  fx: number;
  fy: number;
  fz: number;
}

export interface AzAlt {
  azDeg: number;
  altDeg: number;
  azRad: number;
  altRad: number;
}

export function wrapAngle(a: number): number {
  let angle = a;
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
}

export function wrapDegrees(deg: number): number {
  let d = deg % 360;
  if (d < 0) d += 360;
  return d;
}

export function mat3Identity(): Mat3 {
  return [
    1, 0, 0,
    0, 1, 0,
    0, 0, 1,
  ];
}

export function mat3Multiply(A: Mat3, B: Mat3): Mat3 {
  return [
    A[0] * B[0] + A[1] * B[3] + A[2] * B[6],
    A[0] * B[1] + A[1] * B[4] + A[2] * B[7],
    A[0] * B[2] + A[1] * B[5] + A[2] * B[8],
    A[3] * B[0] + A[4] * B[3] + A[5] * B[6],
    A[3] * B[1] + A[4] * B[4] + A[5] * B[7],
    A[3] * B[2] + A[4] * B[5] + A[5] * B[8],
    A[6] * B[0] + A[7] * B[3] + A[8] * B[6],
    A[6] * B[1] + A[7] * B[4] + A[8] * B[7],
    A[6] * B[2] + A[7] * B[5] + A[8] * B[8],
  ];
}

export function mat3Transpose(M: Mat3): Mat3 {
  return [
    M[0], M[3], M[6],
    M[1], M[4], M[7],
    M[2], M[5], M[8],
  ];
}

export function mat3MulVec(M: Mat3, v: Vec3): Vec3 {
  return [
    M[0] * v[0] + M[1] * v[1] + M[2] * v[2],
    M[3] * v[0] + M[4] * v[1] + M[5] * v[2],
    M[6] * v[0] + M[7] * v[1] + M[8] * v[2],
  ];
}

export function rotAxisAngle(ax: number, ay: number, az: number, rad: number): Mat3 {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const t = 1 - c;
  return [
    t * ax * ax + c,      t * ax * ay - s * az, t * ax * az + s * ay,
    t * ax * ay + s * az, t * ay * ay + c,      t * ay * az - s * ax,
    t * ax * az - s * ay, t * ay * az + s * ax, t * az * az + c,
  ];
}

/**
 * W3C DeviceOrientation Z-X'-Y'' rotation matrix (device frame -> earth frame)
 */
export function deviceOrientationToMatrix(
  alphaDeg: number | null,
  betaDeg: number | null,
  gammaDeg: number | null
): Mat3 {
  const deg2rad = Math.PI / 180;
  const alpha = (alphaDeg || 0) * deg2rad;
  const beta = (betaDeg || 0) * deg2rad;
  const gamma = (gammaDeg || 0) * deg2rad;

  const cA = Math.cos(alpha), sA = Math.sin(alpha);
  const cB = Math.cos(beta),  sB = Math.sin(beta);
  const cG = Math.cos(gamma), sG = Math.sin(gamma);

  const Rz: Mat3 = [
    cA, -sA, 0,
    sA,  cA, 0,
    0,    0, 1,
  ];
  const Rx: Mat3 = [
    1,  0,   0,
    0, cB, -sB,
    0, sB,  cB,
  ];
  const Ry: Mat3 = [
     cG, 0, sG,
      0, 1,  0,
    -sG, 0, cG,
  ];
  return mat3Multiply(mat3Multiply(Rz, Rx), Ry);
}

export function getScreenOrientationRad(): number {
  let angle = 0;
  if (typeof screen !== 'undefined' && screen.orientation && typeof screen.orientation.angle === 'number') {
    angle = screen.orientation.angle;
  } else if (typeof window !== 'undefined' && typeof (window as unknown as { orientation?: number }).orientation === 'number') {
    angle = (window as unknown as { orientation: number }).orientation;
  }
  return (angle * Math.PI) / 180;
}

/**
 * Linear blend followed by Gram-Schmidt column orthonormalization to prevent drift
 */
export function lerpMatrix(A: Mat3, B: Mat3, t: number): Mat3 {
  const out = new Array<number>(9);
  for (let i = 0; i < 9; i++) out[i] = A[i] + (B[i] - A[i]) * t;

  let c0: Vec3 = [out[0], out[3], out[6]];
  const len0 = Math.hypot(c0[0], c0[1], c0[2]) || 1;
  c0 = [c0[0] / len0, c0[1] / len0, c0[2] / len0];

  let c1: Vec3 = [out[1], out[4], out[7]];
  const d01 = c0[0] * c1[0] + c0[1] * c1[1] + c0[2] * c1[2];
  c1 = [c1[0] - d01 * c0[0], c1[1] - d01 * c0[1], c1[2] - d01 * c0[2]];
  const len1 = Math.hypot(c1[0], c1[1], c1[2]) || 1;
  c1 = [c1[0] / len1, c1[1] / len1, c1[2] / len1];

  const c2: Vec3 = [
    c0[1] * c1[2] - c0[2] * c1[1],
    c0[2] * c1[0] - c0[0] * c1[2],
    c0[0] * c1[1] - c0[1] * c1[0],
  ];

  return [
    c0[0], c1[0], c2[0],
    c0[1], c1[1], c2[1],
    c0[2], c1[2], c2[2],
  ];
}

export function skyAnglesToWorldVec(yaw: number, pitch: number): Vec3 {
  const cosP = Math.cos(pitch);
  return [
    cosP * Math.sin(yaw),
    Math.sin(pitch),
    -cosP * Math.cos(yaw),
  ];
}

export function vecToAzAlt(v: Vec3): AzAlt {
  const altRad = Math.asin(Math.max(-1, Math.min(1, v[1])));
  let azRad = Math.atan2(v[0], -v[2]);
  if (azRad < 0) azRad += Math.PI * 2;
  return {
    azRad,
    altRad,
    azDeg: (azRad * 180) / Math.PI,
    altDeg: (altRad * 180) / Math.PI,
  };
}

export function getCameraAzAlt(camMatrix: Mat3): AzAlt {
  const forwardWorld = mat3MulVec(camMatrix, [0, 0, -1]);
  return vecToAzAlt(forwardWorld);
}

/**
 * Projects a celestial sphere angle (yaw, pitch) into 2D screen coordinates
 * using the inverse of the current world-locked camera matrix.
 */
export function projectSkyPoint(
  yaw: number,
  pitch: number,
  worldToCam: Mat3,
  width: number,
  height: number,
  fovScale = 0.92
): ProjectedPoint {
  const worldVec = skyAnglesToWorldVec(yaw, pitch);
  return projectWorldVec(worldVec, worldToCam, width, height, fovScale);
}

export function projectWorldVec(
  worldVec: Vec3,
  worldToCam: Mat3,
  width: number,
  height: number,
  fovScale = 0.92
): ProjectedPoint {
  const camVec = mat3MulVec(worldToCam, worldVec);
  const rx = camVec[0];
  const ry = camVec[1];
  const depth = -camVec[2];
  const fov = Math.min(width, height) * fovScale;

  if (depth <= 0.05) {
    return {
      x: rx < 0 ? -999 : width + 999,
      y: height * 0.5 - ry * fov,
      visible: false,
      fx: rx,
      fy: ry,
      fz: depth,
    };
  }

  return {
    x: width * 0.5 + (rx / depth) * fov,
    y: height * 0.5 - (ry / depth) * fov,
    visible: true,
    fx: rx,
    fy: ry,
    fz: depth,
  };
}

export function formatRaHours(yaw: number): string {
  // Subtle deterministic astrometric display relative to vernal equinox (Pisces)
  const totalHours = wrapDegrees((-yaw * 180) / Math.PI + 360) / 15;
  const h = Math.floor(totalHours);
  const mFloat = (totalHours - h) * 60;
  const m = Math.floor(mFloat);
  const s = ((mFloat - m) * 60).toFixed(1);
  return `${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${s.padStart(4, '0')}s`;
}

export function cardinalFromAzimuth(azDeg: number): string {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const idx = Math.round(wrapDegrees(azDeg) / 22.5) % 16;
  return dirs[idx];
}

export function computeStarRelativeAzAlt(
  starYaw: number,
  starPitch: number,
  camMatrix: Mat3
): { relAzDeg: number; relAltDeg: number; camVec: Vec3 } {
  const w2c = mat3Transpose(camMatrix);
  const wv = skyAnglesToWorldVec(starYaw, starPitch);
  const cv = mat3MulVec(w2c, wv);
  const relAzDeg = (Math.atan2(cv[0], -cv[2]) * 180) / Math.PI;
  const relAltDeg = (Math.asin(Math.max(-1, Math.min(1, cv[1]))) * 180) / Math.PI;
  return { relAzDeg, relAltDeg, camVec: cv };
}
