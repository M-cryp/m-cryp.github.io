// Light you can see in the air: moonbeams, the projector's cone and floating dust.
import { random, touch } from '../utils/math.js';
import { PYRAMID_TIP, ROOF_HEIGHT } from './config.js';
import { commonGLSL, noiseAndMoonGLSL, flatVertex } from './shaders/common.js';
import { beamFragment, coneFragment, dustVertex, dustFragment } from './shaders/atmosphere.js';
import { withShared } from './uniforms.js';
import { scene, addMesh } from './world.js';

const THREE = window.THREE;

const glowMaterial = (fragment, extra = {}) =>
  new THREE.ShaderMaterial({
    uniforms: withShared(extra),
    vertexShader: flatVertex,
    fragmentShader: commonGLSL + fragment,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

// ---------- moonbeams, one per distance ----------
[-1, -5.4, -9.9, -16.6, -23].forEach((z, i) => {
  const halfWidth = 1.7 + random() * 0.9;
  const left = -1 + random() * 1.6;
  const slant = 0.6 * ROOF_HEIGHT; // how far a beam leans between the roof and the floor
  const geometry = new THREE.PlaneGeometry(1, 1);
  const corners = [
    [left - halfWidth, ROOF_HEIGHT],
    [left + halfWidth, ROOF_HEIGHT],
    [left - halfWidth + slant, 0],
    [left + halfWidth + slant, 0],
  ];
  corners.forEach(([x, y], j) => geometry.attributes.position.setXYZ(j, x, y, y ? z : z - 1.2));
  addMesh(geometry, glowMaterial(beamFragment(left, halfWidth), { uI: { value: i } })).renderOrder = 5;
});

// ---------- the cone of light between the pyramid and the steps ----------
const coneHeight = PYRAMID_TIP - 0.5;
export const projectorCone = addMesh(
  new THREE.CylinderGeometry(0.03, 1.42, coneHeight, 48, 1, true).translate(0, 0.5 + coneHeight / 2, 0),
  glowMaterial(coneFragment),
);
projectorCone.renderOrder = 6;

// ---------- dust ----------
const places = [];
const seeds = [];
for (let i = 0; i < (touch ? 260 : 520); i++) {
  places.push((random() - 0.5) * 15, random() * 8, 9 - random() * 26);
  seeds.push(random());
}
const dustGeometry = new THREE.BufferGeometry();
dustGeometry.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
dustGeometry.setAttribute('aS', new THREE.Float32BufferAttribute(seeds, 1));

export const dust = new THREE.Points(
  dustGeometry,
  new THREE.ShaderMaterial({
    uniforms: withShared({ uPx: { value: 1 } }),
    vertexShader: noiseAndMoonGLSL + dustVertex,
    fragmentShader: dustFragment,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }),
);
dust.frustumCulled = false;
dust.renderOrder = 7;
scene.add(dust);
