// The three.js renderer, drawing into <canvas id="gl">.
const THREE = window.THREE;

export const canvas = document.getElementById('gl');

// Throws if the device has no WebGL. loadHall() in index.js catches that.
export const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false,
  alpha: false,
  powerPreference: 'high-performance',
});
export const gl = renderer.getContext();

renderer.autoClear = false;
renderer.setClearColor(0x000000, 1);
