// Full-screen passes that run after the hall is drawn: glow, soft focus and colour.
export const screenVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

// Halves the picture. th keeps only what is brighter than the threshold.
export const shrinkFragment = /* glsl */ `
uniform sampler2D t;
uniform vec2 px;
uniform float th;
void main() {
  vec3 c = texture2D(t, vUv).rgb * 4.0 + texture2D(t, vUv + px).rgb + texture2D(t, vUv - px).rgb +
      texture2D(t, vUv + vec2(px.x, -px.y)).rgb + texture2D(t, vUv - vec2(px.x, -px.y)).rgb;
  c /= 8.0;
  float l = max(c.r, max(c.g, c.b));
  c *= th > 0.0 ? max(l - th, 0.0) / max(l, 1e-4) : 1.0;
  gl_FragColor = vec4(min(c, vec3(6.0)), 1.0);
}
`;

// Blends a small blurred picture back into the bigger one.
export const growFragment = /* glsl */ `
uniform sampler2D t, t2;
uniform vec2 px;
uniform float k;
void main() {
  vec3 c = vec3(0.0);
  c += texture2D(t, vUv + vec2(-2.0, 0.0) * px).rgb + texture2D(t, vUv + vec2(2.0, 0.0) * px).rgb +
      texture2D(t, vUv + vec2(0.0, 2.0) * px).rgb + texture2D(t, vUv + vec2(0.0, -2.0) * px).rgb;
  c += 2.0 * (texture2D(t, vUv + vec2(-1.0, 1.0) * px).rgb + texture2D(t, vUv + vec2(1.0, 1.0) * px).rgb +
      texture2D(t, vUv + vec2(1.0, -1.0) * px).rgb + texture2D(t, vUv - px).rgb);
  gl_FragColor = vec4(mix(texture2D(t2, vUv).rgb, c / 12.0, k), 1.0);
}
`;

// Adds the glow, darkens the corners, maps the light to screen colours and adds fine grain.
export const gradeFragment = /* glsl */ `
uniform sampler2D t, b;
uniform float uT, blur, flash;
uniform vec2 asp;
float h(vec2 p) {
  p = fract(p * vec2(443.897, 441.423));
  p += dot(p, p + 19.19);
  return fract(p.x * p.y);
}

void main() {
  vec3 s = texture2D(t, vUv).rgb, g = texture2D(b, vUv).rgb;
  vec3 c = mix(s + g * 1.15, g * 1.05, blur);
  c += flash * vec3(0.75, 0.88, 1.0);
  vec2 q = (vUv - 0.5) * asp;
  c *= 1.0 - 0.55 * smoothstep(0.35, 1.15, length(q));
  c *= 1.3;
  c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14);
  c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
  c += (h(vUv * 917.0 + fract(uT)) - 0.5) * 0.022;
  gl_FragColor = vec4(c, 1.0);
}
`;
