// The cloud of points in the middle, and the morph from one shape to the next.
import { calm, lerp, random } from '../utils/math.js';
import { POINT_COUNT, TRAIL_LENGTH } from './config.js';
import { pointsVertex, pointsFragment } from './shaders/hologram.js';
import { getCloud } from './shapes/cloud.js';
import { withShared } from './uniforms.js';
import { scene } from './world.js';

const THREE = window.THREE;

// Where the pointer has been (x, y, z, strength), and which way it was moving.
export const trail = Array.from({ length: TRAIL_LENGTH }, () => new THREE.Vector4(0, -50, 0, 0));
export const trailPush = Array.from({ length: TRAIL_LENGTH }, () => new THREE.Vector3());

export const pointsGeometry = new THREE.BufferGeometry();

function addAttribute(name, size) {
  const attribute = new THREE.BufferAttribute(new Float32Array(POINT_COUNT * size), size);
  attribute.usage = THREE.DynamicDrawUsage;
  pointsGeometry.setAttribute(name, attribute);
  return attribute;
}

const fromPosition = addAttribute('position', 3);
const fromNormal = addAttribute('aNA', 3);
const toPosition = addAttribute('aB', 3);
const toNormal = addAttribute('aNB', 3);
const randoms = addAttribute('aR', 4).array;
for (let i = 0; i < randoms.length; i++) randoms[i] = random();

export const pointsUniforms = withShared({
  uMix: { value: 1 }, // 0 is the old shape, 1 is the new one
  uBirth: { value: 0 }, // 0 is inside the pyramid, 1 is fully formed
  uRot: { value: 0 },
  uPx: { value: 1 },
  uTrail: { value: trail },
  uPush: { value: trailPush },
  uPulse: { value: 9 }, // radius of the ring that runs through when you tap
  uGain: { value: 1 },
  uThin: { value: 1 },
});

const points = new THREE.Points(
  pointsGeometry,
  new THREE.ShaderMaterial({
    uniforms: pointsUniforms,
    vertexShader: pointsVertex,
    fragmentShader: pointsFragment,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }),
);
points.frustumCulled = false;
points.renderOrder = 8;
scene.add(points);

export let currentShape = 'plane';

export function morphTo(name, instant) {
  const cloud = getCloud(name);
  const mix = pointsUniforms.uMix.value;
  if (instant || calm) {
    fromPosition.array.set(cloud.positions);
    fromNormal.array.set(cloud.normals);
  } else if (mix >= 1) {
    fromPosition.array.set(toPosition.array);
    fromNormal.array.set(toNormal.array);
  } else {
    // Still changing: start from where the points are right now.
    const k = mix * mix * (3 - 2 * mix);
    for (let i = 0; i < fromPosition.array.length; i++) {
      fromPosition.array[i] = lerp(fromPosition.array[i], toPosition.array[i], k);
      fromNormal.array[i] = lerp(fromNormal.array[i], toNormal.array[i], k);
    }
  }
  toPosition.array.set(cloud.positions);
  toNormal.array.set(cloud.normals);
  for (const attribute of [fromPosition, fromNormal, toPosition, toNormal]) attribute.needsUpdate = true;
  pointsUniforms.uMix.value = instant || calm ? 1 : 0;
  currentShape = name;
}
