// The heart of the scene: what changes on every frame, and the functions the page may call.
import { calm, clamp, damp, lerp, touch } from '../utils/math.js';
import { COLUMN_X, COLUMN_Z, HOLOGRAM_CENTER, POINT_COUNT, TRAIL_LENGTH, quality } from './config.js';
import { canvas, renderer } from './renderer.js';
import { uniforms } from './uniforms.js';
import { camera, mirrorCamera, scene } from './world.js';
import { pyramid } from './architecture.js';
import { floor } from './floor.js';
import { hallLines } from './lines.js';
import { dust, projectorCone } from './atmosphere.js';
import { currentShape, morphTo, pointsGeometry, pointsUniforms, trail, trailPush } from './hologram.js';
import {
  drawToScreen,
  gradePass,
  height,
  mainTarget,
  pixelRatio,
  reflectionTarget,
  resizeTargets,
  width,
} from './post.js';
import { moveCamera } from './camera.js';
import { getCloud } from './shapes/cloud.js';

const THREE = window.THREE;

const FULLY_BUILT = 60; // the distance at which the whole hall has turned to stone
const HOLD_SECONDS = 1.5;
const SPINNING = ['bell', 'column', 'chip']; // these turn all the way round; the rest sway

const state = {
  view: 'gate', // gate, hub, page or about
  scrolled: false, // the visitor scrolled down the About page on a phone
  open: false, // the visitor has entered
  holding: false,
  hold: 0, // 0 to 1 while the button is held
  built: calm ? FULLY_BUILT : 0,
  lift: 0, // how far the pyramid is raised
  blur: 0,
  flash: 0,
  tint: new THREE.Color(0.55, 0.8, 1),
};
const listeners = { enter() {}, hold() {}, frame() {} };

let time = 0;
let pulse = 9;

// ---------- pointer ----------
const mouse = { x: 0, y: 0, smoothX: 0, smoothY: 0, active: false };
const pointerNow = new THREE.Vector3();
const pointerBefore = new THREE.Vector3();
let trailIndex = 0;

// From a point on the screen (-1 to 1) to the upright plane the hologram stands in.
function toHologramPlane(x, y, out) {
  const direction = new THREE.Vector3(x, y, 0.5).unproject(camera).sub(camera.position).normalize();
  return out.copy(camera.position).addScaledVector(direction, -camera.position.z / direction.z);
}

function movePointer(clientX, clientY) {
  const box = canvas.getBoundingClientRect();
  mouse.x = ((clientX - box.left) / box.width) * 2 - 1;
  mouse.y = -(((clientY - box.top) / box.height) * 2 - 1);
  if (!mouse.active) toHologramPlane(mouse.x, mouse.y, pointerBefore);
  mouse.active = true;
}

function updateTrail(dt) {
  for (const spot of trail) spot.w *= Math.exp(-dt * 1.7); // old spots fade
  if (!mouse.active || calm) return;
  toHologramPlane(mouse.x, mouse.y, pointerNow);
  const distance = pointerNow.distanceTo(pointerBefore);
  if (distance <= 0.17) return;
  const i = trailIndex++ % TRAIL_LENGTH;
  trailPush[i].subVectors(pointerNow, pointerBefore).multiplyScalar(0.55 / Math.max(distance, 0.2));
  trail[i].set(pointerNow.x, pointerNow.y, pointerNow.z, Math.min(1.15, 0.35 + distance * 1.9));
  pointerBefore.copy(pointerNow);
}

// ---------- entering ----------
function enter(skipIntro) {
  if (state.open) return;
  state.open = true;
  state.holding = false;
  if (state.view === 'gate') state.view = 'hub';
  if (skipIntro || calm) {
    state.built = FULLY_BUILT;
    state.hold = 1;
    uniforms.uReveal.value = FULLY_BUILT;
    pointsUniforms.uBirth.value = 1;
  } else {
    state.flash = 0.5;
  }
  pulse = 0;
  listeners.enter();
}

function updateIntro(dt) {
  const { uReveal } = uniforms;
  const { uBirth } = pointsUniforms;
  if (state.open) {
    state.built = Math.min(FULLY_BUILT, state.built + dt * (5 + state.built * 1.15));
    uReveal.value = Math.min(FULLY_BUILT, uReveal.value + dt * 26);
    uBirth.value = Math.min(1, uBirth.value + dt * 0.62);
    return;
  }
  state.hold = clamp(state.hold + (state.holding ? dt / HOLD_SECONDS : -dt / 0.9));
  listeners.hold(state.hold);
  uReveal.value = damp(uReveal.value, 3.6 + state.hold * state.hold * 34, 6, dt);
  uBirth.value = damp(uBirth.value, state.hold * 0.5, 7, dt);
  if (state.hold >= 1) enter();
}

// ---------- one step of the animation ----------
function hologramAngle() {
  if (currentShape === 'palm') return Math.sin(time * 0.16) * 0.5;
  if (SPINNING.includes(currentShape)) return time * 0.25;
  return Math.sin(time * 0.34) * 0.5;
}

function update(dt) {
  if (!calm) time += dt;
  uniforms.uT.value = time + 20;
  updateIntro(dt);
  uniforms.uWave.value = state.built;

  const about = state.view === 'about';
  const behindPage = state.view === 'page' || (about && state.scrolled);

  // light
  state.flash = damp(state.flash, 0, 3.4, dt);
  state.blur = damp(state.blur, behindPage ? 1 : 0, 3.2, dt);
  gradePass.uniforms.flash.value = state.flash * 0.3;
  gradePass.uniforms.blur.value = state.blur * 0.96;
  const flicker = 0.93 + 0.07 * Math.sin(time * 7.3) * Math.sin(time * 3.1);
  const hologramLight = state.open ? (about ? 0.6 : 1) * flicker : state.hold * 0.5;
  uniforms.uHolo.value = damp(uniforms.uHolo.value, hologramLight, 3, dt);
  uniforms.uPyr.value = damp(uniforms.uPyr.value, state.open ? 1 : 0.25 + state.hold * 1.6, 4, dt);
  uniforms.uHall.value = damp(uniforms.uHall.value, behindPage ? 0.3 : about ? 0.5 : 1, 2.6, dt);
  uniforms.uLines.value = damp(uniforms.uLines.value, state.open ? 0.05 : 0.62, state.open ? 0.9 : 4, dt);
  uniforms.uTint.value.lerp(state.tint, calm ? 1 : 1 - Math.exp(-2.6 * dt));

  // pyramid: it moves up out of the way of the palm tree
  state.lift = damp(state.lift, about ? 5.5 : 0, 1.8, dt);
  pyramid.position.y = state.lift + Math.sin(time * 0.7) * 0.05;
  pyramid.rotation.y = time * 0.11 + 0.5;
  projectorCone.visible = state.lift < 2;

  // hologram
  pulse += dt * 3.4;
  pointsUniforms.uPulse.value = pulse;
  pointsUniforms.uGain.value = damp(pointsUniforms.uGain.value, behindPage ? 0.55 : about ? 0.95 : 1, 3, dt);
  pointsUniforms.uMix.value = Math.min(1, pointsUniforms.uMix.value + dt / 1.35);
  pointsUniforms.uRot.value = damp(pointsUniforms.uRot.value, hologramAngle(), 3, dt);

  // camera and pointer
  const follow = mouse.active && !calm;
  mouse.smoothX = damp(mouse.smoothX, follow ? mouse.x : 0, 2.4, dt);
  mouse.smoothY = damp(mouse.smoothY, follow ? mouse.y : 0, 2.4, dt);
  moveCamera(state.view, state.open ? 1.9 : 4, { x: mouse.smoothX, y: mouse.smoothY }, time, dt);
  updateTrail(dt);

  // point sizes follow the screen size
  const pixelsPerUnit = height * pixelRatio * camera.projectionMatrix.elements[5] * 0.5;
  pointsUniforms.uPx.value = pixelsPerUnit * 1.25;
  pointsUniforms.uThin.value = touch ? 1.25 : 1;
  dust.material.uniforms.uPx.value = pixelsPerUnit * 1.6;
}

// ---------- drawing ----------
const flipUpsideDown = new THREE.Matrix4().makeScale(1, -1, 1);

function drawReflection() {
  mirrorCamera.matrix.multiplyMatrices(flipUpsideDown, camera.matrixWorld);
  mirrorCamera.matrixWorldNeedsUpdate = true;
  mirrorCamera.projectionMatrix.copy(camera.projectionMatrix);
  mirrorCamera.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
  floor.visible = false;
  hallLines.visible = false;
  renderer.setRenderTarget(reflectionTarget);
  renderer.clear();
  renderer.render(scene, mirrorCamera);
  floor.visible = true;
  hallLines.visible = true;
}

function draw() {
  if (state.built > 0.5) drawReflection();
  renderer.setRenderTarget(mainTarget);
  renderer.clear();
  renderer.render(scene, camera);
  drawToScreen(state.blur);
}

// ---------- the loop ----------
let lastTime = 0;
let averageFrame = 0;
let skipFrame = false;

// If frames take too long, draw fewer pixels first, then fewer points.
function keepItSmooth(seconds) {
  if (++quality.frames <= 20) return;
  averageFrame = lerp(averageFrame, seconds > 0.2 ? 0.016 : seconds, 0.06);
  if (quality.frames > 80 && averageFrame > 0.0245 && quality.scale > 0.5) {
    quality.scale *= 0.8;
    averageFrame = 0.016;
    pointsGeometry.setDrawRange(0, Math.round(POINT_COUNT * Math.max(0.45, quality.scale)));
    resizeTargets();
  }
}

function loop(now) {
  requestAnimationFrame(loop);
  const seconds = (now - lastTime) / 1000;
  lastTime = now;
  if (document.hidden) return;
  update(clamp(seconds, 0.001, 0.05));
  // Behind a page the hall is blurred, so every other frame is enough.
  skipFrame = state.blur >= 0.97 && !skipFrame;
  if (!skipFrame) draw();
  listeners.frame();
  keepItSmooth(seconds);
}

morphTo('plane', true);
resizeTargets();
renderer.compile(scene, camera);
addEventListener('resize', () => {
  if (Math.abs(canvas.clientWidth - width) > 1 || Math.abs(canvas.clientHeight - height) > 1) resizeTargets();
});
canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  document.documentElement.classList.add('nogl');
});
requestAnimationFrame((now) => {
  lastTime = now;
  loop(now);
});

// ---------- what the page can do with the hall ----------
export const hall = {
  enter,
  movePointer,
  releasePointer() {
    mouse.active = false;
  },
  hold(on) {
    if (!state.open) state.holding = on;
  },
  // Sends a ring of light through the hologram.
  pulse() {
    pulse = 0;
  },
  setView(view, scrolled = false) {
    state.view = view;
    state.scrolled = scrolled;
  },
  // Changes the hologram and the colour of the light. tint is [red, green, blue], each 0 to 1.
  show(shape, tint) {
    state.tint.setRGB(...tint);
    if (shape !== currentShape) morphTo(shape);
  },
  // Builds shapes ahead of time so switching to them is instant.
  prepare(shapes) {
    shapes.forEach((shape, i) => setTimeout(() => getCloud(shape), 250 + i * 220));
  },
  // Plays the construction of the hall again.
  rebuild() {
    state.built = calm ? FULLY_BUILT : 0;
    uniforms.uReveal.value = calm ? FULLY_BUILT : 3.4;
    uniforms.uLines.value = 0.62;
    pointsUniforms.uBirth.value = calm ? 1 : 0;
    pulse = 0;
  },
  listen(functions) {
    Object.assign(listeners, functions);
  },
  // Where the hologram is on the screen, and how many pixels one metre takes there.
  hologramOnScreen() {
    const center = new THREE.Vector3(...HOLOGRAM_CENTER);
    const metre = (height * camera.projectionMatrix.elements[5]) / 2 / camera.position.distanceTo(center);
    center.project(camera);
    return { x: ((center.x + 1) / 2) * width, y: ((1 - center.y) / 2) * height, metre };
  },
  stats() {
    return {
      points: Math.min(POINT_COUNT, pointsGeometry.drawRange.count),
      columns: COLUMN_X.length * COLUMN_Z.length,
      fps: Math.round(1 / Math.max(averageFrame || 0.016, 0.004)),
      pixels: `${Math.round(width * pixelRatio)} × ${Math.round(height * pixelRatio)}`,
    };
  },
};
