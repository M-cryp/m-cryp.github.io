// Moonbeams, the projector cone and floating dust.
import { ROOF_HEIGHT } from '../config.js';

export const beamFragment = (left, halfWidth) => /* glsl */ `
varying vec3 vP;
varying vec2 vUv;
uniform float uI;
void main() {
  float x = (vP.x - (${ROOF_HEIGHT.toFixed(1)} - vP.y) * 0.6 - (${left.toFixed(3)})) / ${halfWidth.toFixed(3)};
  float e = smoothstep(1.0, 0.35, abs(x)), s = 0.45 + 0.55 * noise(vec3(x * 4.0 + uI * 7.0, uT * 0.05, uI *
      3.0)), d = 0.7 + 0.3 * noise(vec3(vP.xy * 0.7, uT * 0.12 + uI));
  gl_FragColor = vec4(vec3(0.30, 0.44, 0.82) * e * s * d * 0.10 * smoothstep(-0.5, 3.0, vP.y) *
      smoothstep(${ROOF_HEIGHT.toFixed(1)}, ${(ROOF_HEIGHT - 2.6).toFixed(1)}, vP.y) * mix(0.34, 1.0, smoothstep(2.0, 24.0, uWave)) * mix(0.35, 1.0, uHall), 1.0);
}
`;

export const coneFragment = /* glsl */ `
varying vec3 vP;
varying vec2 vUv;
void main() {
  vec3 v = normalize(cameraPosition - vP), n = normalize(vec3(vP.x, 0.6, vP.z));
  float f = pow(abs(dot(n, v)), 1.5);
  float ln = 0.7 + 0.3 * sin(vP.y * 26.0 - uT * 5.0);
  gl_FragColor = vec4((uTint * 0.7 + 0.3) * f * ln * 0.085 * uHolo * (0.35 + 1.2 * smoothstep(3.6, 5.1,
      vP.y)), 1.0);
}
`;

export const dustVertex = /* glsl */ `
attribute float aS;
uniform float uPx;
varying float vA;
void main() {
  vec3 p = position;
  p += vec3(sin(uT * 0.13 + aS * 40.0), sin(uT * 0.17 + aS * 70.0) * 0.6, cos(uT * 0.11 + aS * 20.0)) * 0.7;
  vA = (0.10 + 1.4 * moonlight(p)) * (0.4 + 0.6 * aS) * mix(0.3, 1.0, uHall);
  vec4 m = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * m;
  gl_PointSize = clamp(uPx * (0.010 + 0.016 * aS) / -m.z, 1.0, 9.0);
}
`;

export const dustFragment = /* glsl */ `
precision highp float;
varying float vA;
void main() {
  float r = length(gl_PointCoord - 0.5);
  gl_FragColor = vec4(vec3(0.6, 0.75, 1.0) * smoothstep(0.5, 0.1, r) * vA * 0.5, 1.0);
}
`;
