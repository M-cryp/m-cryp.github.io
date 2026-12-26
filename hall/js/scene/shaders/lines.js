// The thin lines the hall is drawn with before it turns to stone.
export const lineVertex = /* glsl */ `
attribute float aS;
varying vec3 vP;
varying float vS;
void main() {
  vS = aS;
  vec4 p = modelMatrix * vec4(position, 1.0);
  vP = p.xyz;
  gl_Position = projectionMatrix * viewMatrix * p;
}
`;

export const lineFragment = /* glsl */ `
varying vec3 vP;
varying float vS;
void main() {
  float d = length(vP.xz) + vS * 0.9, a = smoothstep(uReveal, uReveal - 1.6, d),
      front = smoothstep(uReveal - 3.0, uReveal, d) * a;
#ifdef OWN
  a = 1.0;
  front = 0.0;
#endif
  float far = exp(-max(length(vP - cameraPosition) - 8.0, 0.0) * 0.045);
  gl_FragColor = vec4(vec3(0.62, 0.74, 1.0) * (0.55 + 1.5 * front) * a * far * uLines * (0.75 + 0.25 *
      sin(vS * 40.0 + uT * 2.0)), 1.0);
}
`;
