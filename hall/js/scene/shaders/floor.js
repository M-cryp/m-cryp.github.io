// Wet stone tiles. tRef holds the hall drawn upside down, which gives the reflection.
export const floorFragment = /* glsl */ `
varying vec3 vP;
uniform sampler2D tRef;
uniform vec2 uRes;
void main() {
  vec3 p = vP;
  vec2 g = p.xz / 1.5;
  g.x += 0.5 * step(0.5, fract(floor(g.y) * 0.5));
  vec2 f = abs(fract(g) - 0.5), w = fwidth(g) * 1.2;
  float gap = max(smoothstep(0.488 - w.x, 0.5, f.x), smoothstep(0.488 - w.y, 0.5, f.y)) * 0.8;
  float tone = hash(floor(g)), wet = smoothstep(0.28, 0.62, noise(vec3(p.xz * 0.42, 3.0)) + 0.18 * tone);
  float t = uT * 0.55;
  vec2 rp = vec2(noise(vec3(p.xz * 2.6, t)) - 0.5, noise(vec3(p.zx * 2.6, t + 9.0)) - 0.5);
  float rr = length(p.xz);
  rp += normalize(p.xz + 1e-4) * sin(rr * 5.0 - uT * 1.8) * 0.16 * exp(-rr * 0.28) * uHolo;
  vec2 uv = gl_FragCoord.xy / uRes + rp * vec2(0.018, 0.05) * (0.35 + wet);
  vec3 r = texture2D(tRef, uv).rgb * 0.55 + texture2D(tRef, uv + vec2(0.0, 0.006)).rgb * 0.25 +
      texture2D(tRef, uv - vec2(0.0, 0.009)).rgb * 0.2;
  vec3 v = normalize(cameraPosition - p);
  float fr = pow(1.0 - clamp(v.y, 0.0, 1.0), 2.6);
  float gx = sign(p.x) * (4.2 + 4.2 * clamp(floor((abs(p.x) - 2.1) / 4.2), 0.0, 2.0)), gz = 2.25 + 4.5 *
      floor((p.z - 2.25) / 4.5 + 0.5);
  vec3 lamp = vec3(gx - sign(gx) * 1.75, 0.12, gz);
  vec3 c = light(p, vec3(0.0, 1.0, 0.0), lamp, vec3(0.0, 1.0, 0.0)) * (0.10 + 0.10 * tone + 0.07 *
      noise(vec3(p.xz * 9.0, 1.0))) * (1.0 - 0.6 * gap);
  c += vec3(1.0, 0.55, 0.22) * 0.035 * exp(-length(p - lamp) * 1.3);
  c += r * mix(0.16, 0.86, fr) * mix(0.42, 1.0, wet) * (1.0 - gap * 0.55);
  gl_FragColor = wake(fog(c * uHall, p), p);
}
`;
