// The bright door at the far end, and the night sky.
export const doorFragment = /* glsl */ `
varying vec3 vP;
varying vec2 vUv;
void main() {
  float y = vP.y, hw = 1.75 - y * 0.045, door = smoothstep(0.12, -0.12, abs(vP.x) - hw) * smoothstep(6.9,
      6.7, y);
  vec3 c = vec3(0.012, 0.018, 0.034) * (0.6 + 0.5 * noise(vP * 0.8));
  c = mix(c, mix(vec3(0.085, 0.16, 0.36), vec3(0.02, 0.04, 0.11), smoothstep(0.0, 6.5, y)), door);
  c += vec3(0.06, 0.10, 0.21) * exp(-abs(vP.x) * 0.42) * exp(-y * 0.11) * (1.0 - door);
  c *= mix(0.5, 1.0, uHall);
  gl_FragColor = wake(c, vP * vec3(1.0, 1.0, 1.0));
}
`;

export const skyFragment = /* glsl */ `
varying vec3 vP;
varying vec2 vUv;
void main() {
  vec3 d = normalize(vP);
  float w = smoothstep(8.0, 34.0, uWave);
  vec3 c = mix(vec3(0.006, 0.009, 0.018), vec3(0.022, 0.040, 0.092), smoothstep(0.0, 0.9, d.y)) * mix(0.55,
      1.0, w);
  vec2 q = d.xz / (d.y + 0.25) * 42.0;
  vec2 i = floor(q);
  float h = hash(i);
  c += vec3(0.75, 0.85, 1.0) * step(0.965, h) * smoothstep(0.28, 0.0, length(fract(q) - 0.5)) * (0.5 + 0.5 *
      sin(uT * 1.5 + h * 90.0)) * step(0.05, d.y) * w * 0.8;
  gl_FragColor = vec4(c * mix(0.5, 1.0, uHall), 1.0);
}
`;
