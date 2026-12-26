// Values shared by every shader. Change one here and the whole hall sees it.
const THREE = window.THREE;

export const uniforms = {
  uT: { value: 0 },
  uWave: { value: 0 },
  uReveal: { value: 3.4 },
  uHolo: { value: 0 },
  uHall: { value: 1 },
  uTint: { value: new THREE.Color(0.55, 0.8, 1) },
  uLines: { value: 1 },
  uPyr: { value: 0 },
};

// The shared uniforms plus some that belong to one material.
export const withShared = (extra) => Object.assign({}, uniforms, extra);
