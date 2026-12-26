// The hologram. Every point knows two places: where it was (position) and where it is going (aB).
// uMix moves it from one to the other. aR holds four random numbers per point.
import { HOLOGRAM_CENTER, PYRAMID_TIP, TRAIL_LENGTH } from '../config.js';

const center = HOLOGRAM_CENTER.map((n) => n.toFixed(2)).join(', ');

export const pointsVertex = /* glsl */ `
precision highp float;
attribute vec3 aNA, aB, aNB;
attribute vec4 aR;
uniform float uT, uMix, uBirth, uRot, uPx, uPulse, uGain, uThin;
uniform vec4 uTrail[${TRAIL_LENGTH}];
uniform vec3 uPush[${TRAIL_LENGTH}];
varying float vB, vW;
void main() {
  float m = smoothstep(0.0, 1.0, clamp(uMix * 1.7 - aR.x * 0.7, 0.0, 1.0)), f = sin(m * 3.14159);
  vec3 p = mix(position, aB, m), n = mix(aNA, aNB, m);
  vec3 sw = vec3(sin(p.y * 2.1 + uT * 1.1 + aR.w * 6.28), cos(p.z * 2.3 + uT * 0.9 + aR.y * 6.28), sin(p.x *
      2.0 + uT * 1.3 + aR.z * 6.28));
  p += f * (sw * 0.62 + vec3(0.0, (aR.y - 0.45) * 1.7, 0.0));
  float tw = f * (aR.z * 2.6 + 0.5);
  p += n * 0.012 * sin(uT * 2.2 + aR.w * 50.0) + sw * 0.007;
  float loose = step(0.972, aR.y), lf = fract(uT * 0.07 + aR.w);
  p += loose * (sw * 0.35 * lf + vec3(0.0, lf * 1.5, 0.0));
  float a = uRot + tw, c = cos(a), s = sin(a);
  p.xz = mat2(c, -s, s, c) * p.xz;
  n.xz = mat2(c, -s, s, c) * n.xz;
  p += vec3(${center});
  float b = clamp(uBirth * 2.0 - aR.x, 0.0, 1.0), be = b * b * (3.0 - 2.0 * b);
  vec3 src = vec3(0.0, ${PYRAMID_TIP.toFixed(2)}, 0.0) + (aR.yzw - 0.5) * vec3(0.2, 0.1, 0.2);
  vec3 fall = vec3((aR.y - 0.5) * 1.7 * (1.0 - b), 0.0, (aR.z - 0.5) * 1.7 * (1.0 - b)) * sin(be * 3.14159);
  p = mix(src, p, be) + fall;
  float hot = 0.0;
  for (int i = 0; i < ${TRAIL_LENGTH}; i++) {
    vec3 d = p - uTrail[i].xyz;
    float q = dot(d, d), k = uTrail[i].w * exp(-q * 2.6);
    hot += k;
    p += k * (uPush[i] * (0.5 + aR.z) + normalize(d + 1e-3) * 0.34 * (0.3 + aR.y) + (aR.yzw - 0.5) * 0.34);
  }
  float sh = length(p - vec3(${center}));
  hot += 1.6 * exp(-pow((sh - uPulse) * 4.0, 2.0));
  p += normalize(p - vec3(0.0, 2.75, 0.0) + 1e-3) * 0.1 * exp(-pow((sh - uPulse) * 4.0, 2.0));
  vec4 v = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * v;
  float nl = length(n);
  vec3 e = normalize(cameraPosition - p);
  float rim = nl > 0.2 ? 0.13 + 1.15 * pow(1.0 - abs(dot(n / max(nl, 1e-3), e)), 1.7) : 0.85;
  vB = mix(rim, 0.62, f) * (0.72 + 0.28 * sin(p.y * 34.0 - uT * 3.0)) * (1.0 + min(hot, 2.0) * 0.55) *
      uGain * smoothstep(0.0, 0.12, uBirth * 2.0 - aR.x);
  vB *= loose > 0.5 ? 1.0 - lf : 1.0;
  vW = clamp(hot * 0.5, 0.0, 1.0);
  float px = uPx * (0.0085 + 0.0125 * aR.z * aR.z) * uThin / -v.z;
  gl_PointSize = clamp(px, 1.0, 14.0);
  vB *= min(px, 1.0) * min(px, 1.0);
}
`;

export const pointsFragment = /* glsl */ `
precision highp float;
uniform vec3 uTint;
varying float vB, vW;
void main() {
  float r = length(gl_PointCoord - 0.5);
  if (r > 0.5) discard;
  vec3 c = mix(uTint, vec3(1.0), 0.22 + 0.6 * vW);
  gl_FragColor = vec4(c * vB * smoothstep(0.5, 0.16, r) * 0.62, 1.0);
}
`;
