// Shader code shared by every surface in the hall.
//
// Uniforms, the values JavaScript sends to the graphics card (see ../uniforms.js):
//   uT      time in seconds          uTint   colour of the current project
//   uHolo   hologram brightness      uHall   brightness of the whole hall
//   uReveal how far the drawn lines have grown      uWave  how far the stone has grown
//   uLines  brightness of the lines  uPyr    brightness of the pyramid lamps
import { ROOF_HEIGHT } from '../config.js';

export const noiseAndMoonGLSL = /* glsl */ `
precision highp float;
uniform float uT, uWave, uHolo, uHall, uReveal, uLines, uPyr;
uniform vec3 uTint;
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float hash3(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i +
      vec3(1, 1, 0)), f.x), f.y), mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x),
      mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}

const vec3 MOON = vec3(-0.507, 0.845, 0.169);

/* moonlight that gets through the open strip above the aisle, cut by the cross beams */
float moonlight(vec3 p) {
  float k = (${ROOF_HEIGHT.toFixed(1)} - p.y) / MOON.y;
  vec2 q = p.xz + MOON.xz * k;
  float s = 0.12 + k * 0.03;
  float open = smoothstep(3.25 + s, 3.25 - s, abs(q.x));
  float bar = abs(fract(q.y / 2.25) - 0.5) * 2.25;
  return open * smoothstep(0.36 - s, 0.36 + s, 1.125 - bar);
}

vec3 fog(vec3 c, vec3 p) {
  float d = length(p - cameraPosition);
  vec3 f = vec3(0.010, 0.017, 0.036) * (0.8 + 0.7 * smoothstep(0.0, 9.0, p.y)) + uTint * uHolo * 0.012 *
      exp(-length(p.xz) * 0.12);
  return mix(f * uHall, c, exp(-max(d - 7.0, 0.0) * 0.052));
}
`;

export const surfaceGLSL = /* glsl */ `
/* the front that turns drawn lines into stone */
vec4 wake(vec3 c, vec3 p) {
  float d = length(p * vec3(1.0, 0.8, 1.0)) + noise(p * 1.4) * 1.6;
  if (d > uWave) discard;
  float e = smoothstep(uWave - 1.5, uWave, d) * step(uWave, 58.0);
  return vec4(c + (uTint * 0.7 + 0.5) * e * e * 2.4, 1.0);
}

vec3 light(vec3 p, vec3 n, vec3 lampAt, vec3 lampTo) {
  vec3 c = vec3(0.007, 0.011, 0.024) * (0.65 + 0.35 * n.y);
  c += vec3(0.34, 0.50, 0.95) * 0.42 * moonlight(p) * max(dot(n, MOON), 0.0);
  vec3 h = vec3(0.0, 2.75, 0.0) - p;
  float d2 = dot(h, h);
  c += uTint * uHolo * 1.75 * max(dot(n, h) / sqrt(d2) * 0.86 + 0.14, 0.0) / (1.0 + d2 * 0.2);
  vec3 l = lampAt - p;
  float r = length(l);
  c += vec3(1.0, 0.50, 0.18) * 1.75 * max(dot(n, l / r) * 0.8 + 0.2, 0.0) * exp(-r * 0.78) * smoothstep(0.0,
      0.5, dot(lampTo, -l) + 0.5);
  return c;
}
`;

export const commonGLSL = noiseAndMoonGLSL + surfaceGLSL;

// The plain vertex shader for anything that does not move by itself.
export const flatVertex = /* glsl */ `
varying vec3 vP;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec4 p = modelMatrix * vec4(position, 1.0);
  vP = p.xyz;
  gl_Position = projectionMatrix * viewMatrix * p;
}
`;
