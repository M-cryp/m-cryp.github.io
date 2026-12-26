// Everything built of stone: columns, roof, steps and the hanging pyramid. Then the far door and the sky.
import { touch } from '../utils/math.js';
import {
  COLUMN_X,
  COLUMN_Z,
  COLUMN_PROFILE,
  ROOF_HEIGHT,
  PYRAMID_TIP,
  PYRAMID_RADIUS,
  PYRAMID_HEIGHT,
} from './config.js';
import { commonGLSL, flatVertex } from './shaders/common.js';
import { stoneVertex, stoneFragment } from './shaders/stone.js';
import { doorFragment, skyFragment } from './shaders/backdrop.js';
import { withShared } from './uniforms.js';
import { scene, addMesh } from './world.js';

const THREE = window.THREE;

const points2D = (list) => list.map(([x, y]) => new THREE.Vector2(x, y));

const stoneMaterial = (kind) =>
  new THREE.ShaderMaterial({
    uniforms: withShared(),
    defines: { [kind]: 1 },
    vertexShader: stoneVertex,
    fragmentShader: commonGLSL + stoneFragment,
    side: THREE.DoubleSide,
    extensions: { derivatives: true },
  });

// ---------- columns: one shape, drawn many times ----------
const columnGeometry = new THREE.LatheGeometry(points2D(COLUMN_PROFILE), touch ? 26 : 40);
const columns = new THREE.InstancedMesh(columnGeometry, stoneMaterial('COLUMN'), COLUMN_X.length * COLUMN_Z.length);
const place = new THREE.Matrix4();
let index = 0;
for (const x of COLUMN_X) {
  for (const z of COLUMN_Z) columns.setMatrixAt(index++, place.makeTranslation(x, 0, z));
}
columns.frustumCulled = false;
scene.add(columns);

// ---------- roof: beams along the columns, slabs over the sides, bars across the aisle ----------
const plainStone = stoneMaterial('PLAIN');
export const boxes = []; // lines.js draws the edges of these

function addBox(width, height, depth, x, y, z) {
  const geometry = new THREE.BoxGeometry(width, height, depth);
  geometry.translate(x, y, z);
  boxes.push([width, height, depth, x, y, z]);
  addMesh(geometry, plainStone);
}

for (const x of COLUMN_X) addBox(1.9, 0.85, 46, x, 8.92, -13);
for (const side of [-1, 1]) addBox(10.6, 0.3, 46, side * 8.6, 9.5, -13);
for (let z = 5.62; z > -34; z -= 4.5) addBox(7, 0.7, 0.7, 0, ROOF_HEIGHT + 0.1, z);

// ---------- the round steps under the hologram ----------
const stepsProfile = [
  [2.6, 0],
  [2.6, 0.17],
  [2.05, 0.17],
  [2.05, 0.34],
  [1.55, 0.34],
  [1.55, 0.5],
  [1.5, 0.5],
  [0, 0.5],
];
const steps = addMesh(new THREE.LatheGeometry(points2D(stepsProfile), 72).toNonIndexed(), stoneMaterial('STEPS'));
steps.geometry.computeVertexNormals();

// ---------- the pyramid, upside down ----------
export const pyramid = new THREE.Group();
scene.add(pyramid);
const pyramidGeometry = new THREE.ConeGeometry(PYRAMID_RADIUS, PYRAMID_HEIGHT, 4, 1).toNonIndexed();
pyramidGeometry.rotateX(Math.PI);
pyramidGeometry.translate(0, PYRAMID_TIP + PYRAMID_HEIGHT / 2, 0);
pyramidGeometry.computeVertexNormals();
addMesh(pyramidGeometry, stoneMaterial('PYRAMID'), pyramid);

// ---------- far door ----------
const wall = new THREE.PlaneGeometry(44, 14);
wall.translate(0, 7, -36);
addMesh(
  wall,
  new THREE.ShaderMaterial({
    uniforms: withShared(),
    vertexShader: flatVertex,
    fragmentShader: commonGLSL + doorFragment,
    side: THREE.DoubleSide,
  }),
);

// ---------- night sky ----------
const sky = addMesh(
  new THREE.SphereGeometry(90, 24, 12),
  new THREE.ShaderMaterial({
    uniforms: withShared(),
    vertexShader: flatVertex,
    fragmentShader: commonGLSL + skyFragment,
    side: THREE.BackSide,
    depthWrite: false,
  }),
);
sky.renderOrder = -5;
