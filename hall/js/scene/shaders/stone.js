// Stone. One shader draws the columns, the beams, the steps and the pyramid;
// the defines COLUMN, STEPS and PYRAMID switch the extra detail on.
import { PYRAMID_TIP } from '../config.js';

export const stoneVertex = /* glsl */ `
varying vec3 vP, vN, vL, vO;
void main() {
  vec4 p = vec4(position, 1.0);
  vO = normal;
#ifdef USE_INSTANCING
  vO = instanceMatrix[3].xyz;
  p = instanceMatrix * p;
#endif
  vL = position;
  p = modelMatrix * p;
  vP = p.xyz;
  vN = mat3(modelMatrix) * normal;
  gl_Position = projectionMatrix * viewMatrix * p;
}
`;

export const stoneFragment = /* glsl */ `
varying vec3 vP, vN, vL, vO;
void main() {
  vec3 n = normalize(vN), p = vP;
  float glow = 0.0;
  vec3 em = vec3(0.0);
  float g = noise(p * 3.1) * 0.6 + noise(p * 11.0) * 0.4, alb = 0.13 + 0.30 * g * g * 1.3;
  vec3 lampAt = vec3(sign(p.x) * 2.4, 0.1, p.z), to = vec3(0.0, 1.0, 0.0);
#ifdef COLUMN
  float side = -sign(vO.x);
  lampAt = vO + vec3(side * 1.75, 0.12, 0.0);

  /* racks: rows of slots cut around the shaft, a few with a lit lamp */
  float a = atan(vL.x, vL.z) / 6.28318 + 0.5, y = vL.y;
  float shaft = smoothstep(1.02, 1.1, y) * smoothstep(6.2, 6.1, y);
  float band = step(0.16, fract((y - 1.08) / 1.68));
  vec2 c = vec2(a * 26.0, (y - 1.08) / 0.14), id = floor(c), f = fract(c) - 0.5;
  float w = clamp(fwidth(c.y) * 1.4, 0.0, 1.0);
  vec2 b = abs(f) - vec2(0.43, 0.24);
  float sd = max(b.x, b.y);
  float slot = smoothstep(0.05, -0.05, sd) * (1.0 - w) * shaft * band;
  float lip = smoothstep(0.09, 0.0, abs(sd + 0.01)) * step(0.0, -f.y) * (1.0 - w) * shaft * band;
  alb *= 1.0 - 0.55 * slot;
  alb += 0.05 * lip;
  float h = hash(id + floor(vO.xz * 3.7)), on = step(0.86, h);
  float beat = 0.35 + 0.65 * step(0.45, fract(h * 37.0 + uT * (0.12 + h * 0.5)));
  float dot_ = smoothstep(0.10, 0.03, length((f - vec2(0.3, 0.0)) * vec2(1.7, 1.0)) * 0.62);
  vec3 lampCol = mix(uTint, vec3(1.0, 0.62, 0.28), step(0.965, h));
  em += lampCol * on * beat * dot_ * shaft * band * (1.0 - w * 0.7) * 2.6;
  float ring = smoothstep(0.05, 0.0, abs(fract((y - 1.08) / 1.68) - 0.08) - 0.012) * shaft;
  alb *= 1.0 - 0.35 * ring;

  /* papyrus ribs under the capital */
  float rib = smoothstep(6.35, 6.7, y) * smoothstep(8.1, 7.9, y);
  alb *= 1.0 - 0.45 * rib * smoothstep(0.25, 0.5, abs(fract(a * 24.0) - 0.5));
#endif
#ifdef PYRAMID

  /* underside: a lamp matrix that feeds the tip */
  float up = clamp((p.y - ${PYRAMID_TIP.toFixed(1)}) / 2.7, 0.0, 1.0);
  vec2 m = vec2(dot(vL, normalize(cross(vO, vec3(0.0, 1.0, 0.0)))), vL.y * 1.2);
  vec2 k = fract(m * 7.5) - 0.5;
  float aa = clamp(fwidth(m.x * 7.5), 0.0, 1.0);
  float d = smoothstep(0.26, 0.12, length(k)) * (1.0 - aa) + aa * 0.12;
  float run = pow(0.5 + 0.5 * sin(up * 13.0 + uT * 3.2), 6.0);
  em += (uTint * 0.75 + 0.25) * d * (uPyr * (0.35 + 1.5 * run) * (1.15 - up) + uHolo * 0.12);
  alb *= 0.62;
#endif
  vec3 col = light(p, n, lampAt, to) * alb;
#ifdef COLUMN
  float r = length(p - lampAt);
  col += vec3(1.0, 0.5, 0.18) * 0.05 * exp(-r * 1.1);
#endif
#ifdef STEPS
  float rr = length(p.xz), ed = smoothstep(0.05, 0.0, abs(rr - 1.46)) * step(0.4, p.y);
  em += (uTint * 0.7 + 0.3) * ed * uHolo * 2.2;
#endif
  col = fog(col * uHall + em * mix(0.35, 1.0, uHall), p);
  gl_FragColor = wake(col, p);
}
`;
