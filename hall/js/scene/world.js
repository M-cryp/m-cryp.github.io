// The scene, the camera, and a second camera that sees the hall upside down for the floor's reflection.
const THREE = window.THREE;

export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 120);
export const mirrorCamera = new THREE.PerspectiveCamera();
mirrorCamera.matrixAutoUpdate = false;

export function addMesh(geometry, material, parent = scene) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  parent.add(mesh);
  return mesh;
}
