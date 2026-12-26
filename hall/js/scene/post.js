// What happens after the hall is drawn: a glow around bright things, soft focus behind pages, and colour.
import { lerp, touch } from '../utils/math.js';
import { quality } from './config.js';
import { screenVertex, shrinkFragment, growFragment, gradeFragment } from './shaders/post.js';
import { floorUniforms } from './floor.js';
import { canvas, gl, renderer } from './renderer.js';
import { uniforms } from './uniforms.js';

const THREE = window.THREE;

const LEVELS = 6; // the glow is built from pictures of 1/2, 1/4, 1/8 ... of the screen

const colorType = renderer.extensions.get('EXT_color_buffer_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
const targetOptions = {
  type: colorType,
  format: THREE.RGBAFormat,
  minFilter: THREE.LinearFilter,
  magFilter: THREE.LinearFilter,
  depthBuffer: false,
  stencilBuffer: false,
};
const withDepth = { ...targetOptions, depthBuffer: true };

// ---------- one rectangle that fills the screen ----------
const quadScene = new THREE.Scene();
const quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
quad.frustumCulled = false;
quadScene.add(quad);

const makePass = (fragmentShader, passUniforms) =>
  new THREE.ShaderMaterial({
    uniforms: passUniforms,
    vertexShader: screenVertex,
    fragmentShader: 'precision highp float;\nvarying vec2 vUv;\n' + fragmentShader,
    depthTest: false,
    depthWrite: false,
  });

function drawPass(material, target) {
  quad.material = material;
  renderer.setRenderTarget(target);
  renderer.render(quadScene, quadCamera);
}

const shrinkPass = makePass(shrinkFragment, {
  t: { value: null },
  px: { value: new THREE.Vector2() },
  th: { value: 0 },
});
const growPass = makePass(growFragment, {
  t: { value: null },
  t2: { value: null },
  px: { value: new THREE.Vector2() },
  k: { value: 0.62 },
});
export const gradePass = makePass(gradeFragment, {
  t: { value: null },
  b: { value: null },
  uT: uniforms.uT,
  blur: { value: 0 },
  flash: { value: 0 },
  asp: { value: new THREE.Vector2(1, 1) },
});

// ---------- pictures the passes draw into ----------
export let width = 1;
export let height = 1;
export let pixelRatio = 1;
export let mainTarget;
export let reflectionTarget;
let smaller = [];
let bigger = [];

function makeMainTarget(w, h) {
  const canSmoothEdges = renderer.capabilities.isWebGL2 && THREE.WebGLMultisampleRenderTarget && quality.scale > 0.7;
  if (canSmoothEdges) {
    const target = new THREE.WebGLMultisampleRenderTarget(w, h, withDepth);
    target.samples = 4;
    renderer.setRenderTarget(target);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) return target;
    target.dispose();
  }
  return new THREE.WebGLRenderTarget(w, h, withDepth);
}

// Runs at the start, when the window changes size, and when the quality drops.
export function resizeTargets() {
  width = canvas.clientWidth || innerWidth;
  height = canvas.clientHeight || innerHeight;
  pixelRatio = Math.min(devicePixelRatio || 1, touch ? 1.6 : 1.75) * quality.scale;
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(width, height, false);

  const w = Math.max(2, Math.round(width * pixelRatio));
  const h = Math.max(2, Math.round(height * pixelRatio));
  for (const target of [mainTarget, reflectionTarget, ...smaller, ...bigger]) target?.dispose();
  mainTarget = makeMainTarget(w, h);
  reflectionTarget = new THREE.WebGLRenderTarget(w >> 1, h >> 1, withDepth);

  smaller = [];
  bigger = [];
  let levelWidth = w;
  let levelHeight = h;
  for (let i = 0; i < LEVELS; i++) {
    levelWidth = Math.max(2, levelWidth >> 1);
    levelHeight = Math.max(2, levelHeight >> 1);
    smaller.push(new THREE.WebGLRenderTarget(levelWidth, levelHeight, targetOptions));
    if (i < LEVELS - 1) bigger.push(new THREE.WebGLRenderTarget(levelWidth, levelHeight, targetOptions));
  }

  floorUniforms.tRef.value = reflectionTarget.texture;
  floorUniforms.uRes.value.set(w, h);
  gradePass.uniforms.asp.value.set(Math.max(1, (width / height) * 0.8), Math.max(1, (height / width) * 0.62));
  quality.frames = 0;
}

// blur is 0 in the hall and 1 behind a page.
export function drawToScreen(blur) {
  let source = mainTarget;
  smaller.forEach((target, i) => {
    shrinkPass.uniforms.t.value = source.texture;
    shrinkPass.uniforms.px.value.set(1 / source.width, 1 / source.height);
    shrinkPass.uniforms.th.value = i ? 0 : lerp(0.55, 0, blur);
    drawPass(shrinkPass, target);
    source = target;
  });
  for (let i = bigger.length - 1; i >= 0; i--) {
    growPass.uniforms.t.value = source.texture;
    growPass.uniforms.t2.value = smaller[i].texture;
    growPass.uniforms.px.value.set(1 / source.width, 1 / source.height);
    growPass.uniforms.k.value = lerp(0.64, 0.985, blur);
    drawPass(growPass, bigger[i]);
    source = bigger[i];
  }
  gradePass.uniforms.t.value = mainTarget.texture;
  gradePass.uniforms.b.value = source.texture;
  drawPass(gradePass, null);
}
