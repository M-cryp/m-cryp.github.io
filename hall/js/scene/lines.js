// The plan of the hall in thin lines. It is what you see before you enter, and it grows while you hold.
import { lerp, random } from '../utils/math.js';
import { COLUMN_X, COLUMN_Z, COLUMN_PROFILE, PYRAMID_TIP, PYRAMID_RADIUS, PYRAMID_HEIGHT } from './config.js';
import { commonGLSL } from './shaders/common.js';
import { lineVertex, lineFragment } from './shaders/lines.js';
import { withShared } from './uniforms.js';
import { scene } from './world.js';
import { boxes, pyramid } from './architecture.js';

const THREE = window.THREE;

const TURN = 6.28318; // a full circle in radians

// alwaysOn is for the pyramid, whose lines do not wait for the hall to grow.
function makeLines(coordinates, alwaysOn, parent = scene) {
  const seeds = [];
  for (let i = 0; i < coordinates.length / 6; i++) {
    const r = random();
    seeds.push(r, r);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(coordinates, 3));
  geometry.setAttribute('aS', new THREE.Float32BufferAttribute(seeds, 1));
  const material = new THREE.ShaderMaterial({
    uniforms: withShared(),
    defines: alwaysOn ? { OWN: 1 } : {},
    vertexShader: lineVertex,
    fragmentShader: commonGLSL + lineFragment,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const lines = new THREE.LineSegments(geometry, material);
  lines.frustumCulled = false;
  lines.renderOrder = 4;
  parent.add(lines);
  return lines;
}

const addSegment = (list, from, to) => list.push(...from, ...to);

function addCircle(list, radius, y, x = 0, z = 0, parts = 48) {
  const at = (i) => [x + radius * Math.cos((i / parts) * TURN), y, z + radius * Math.sin((i / parts) * TURN)];
  for (let i = 0; i < parts; i++) addSegment(list, at(i), at(i + 1));
}

// ---------- the hall ----------
const hall = [];
for (const x of COLUMN_X) {
  for (const z of COLUMN_Z) {
    if (Math.abs(x) > 9 && z < -16) continue; // too far away to notice
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * TURN + 0.2;
      const at = ([radius, y]) => [x + radius * Math.cos(angle), y, z + radius * Math.sin(angle)];
      for (let k = 3; k < COLUMN_PROFILE.length - 2; k++)
        addSegment(hall, at(COLUMN_PROFILE[k]), at(COLUMN_PROFILE[k + 1]));
    }
    for (const k of [0, 5, 8, 13, 15]) addCircle(hall, ...COLUMN_PROFILE[k], x, z, 20);
  }
}
for (const [w, h, d, x, y, z] of boxes) {
  const xs = [x - w / 2, x + w / 2];
  const ys = [y - h / 2, y + h / 2];
  const zs = [z - d / 2, z + d / 2];
  for (const a of ys) {
    for (const b of xs) addSegment(hall, [b, a, zs[0]], [b, a, zs[1]]);
    for (const c of zs) addSegment(hall, [xs[0], a, c], [xs[1], a, c]);
  }
}
for (let i = -8; i <= 8; i++) addSegment(hall, [i * 1.5, 0.01, 9], [i * 1.5, 0.01, -34]);
for (let z = 9; z > -34; z -= 1.5) addSegment(hall, [-12, 0.01, z], [12, 0.01, z]);
const stepEdges = [
  [2.6, 0],
  [2.6, 0.17],
  [2.05, 0.17],
  [2.05, 0.34],
  [1.55, 0.34],
  [1.55, 0.5],
  [1.46, 0.5],
];
for (const [radius, y] of stepEdges) addCircle(hall, radius, y, 0, 0, 72);
export const hallLines = makeLines(hall, false);

// ---------- the pyramid ----------
const edges = [];
const tip = [0, PYRAMID_TIP, 0];
const corners = [0, 1, 2, 3].map((i) => {
  const angle = (i * Math.PI) / 2;
  return [PYRAMID_RADIUS * Math.sin(angle), PYRAMID_TIP + PYRAMID_HEIGHT, PYRAMID_RADIUS * Math.cos(angle)];
});
corners.forEach((corner, i) => {
  const next = corners[(i + 1) % 4];
  const partWay = (point, k) => point.map((v, j) => lerp(tip[j], v, k));
  addSegment(edges, corner, next);
  addSegment(edges, tip, corner);
  for (const k of [0.45, 0.72]) addSegment(edges, partWay(corner, k), partWay(next, k));
});
makeLines(edges, true, pyramid);
