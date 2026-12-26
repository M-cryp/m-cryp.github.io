// Where the camera stands for each view. The engine glides from one to the next.
//   position, lookAt   in metres
//   fov                how wide it sees, in degrees
//   shift              moves the picture sideways or up without turning, to leave room for text
import { calm, damp } from '../utils/math.js';
import { camera } from './world.js';
import { height, width } from './post.js';

const THREE = window.THREE;

const isWide = () => width / height > 1.02;

function hubShift() {
  if (width <= 1020) return [0.36, 0.04];
  return [width / height > 1.5 ? -0.12 : -0.2, 0];
}

const VIEWS = {
  gate: {
    wide: () => ({ position: [0, 1.9, 13.2], lookAt: [0, 3.15, 0], fov: 36, shift: [0, 0] }),
    tall: () => ({ position: [0, 1.9, 14.6], lookAt: [0, 3.2, 0], fov: 50, shift: [0, 0.06] }),
  },
  hub: {
    wide: () => ({ position: [-0.5, 2.0, 12.2], lookAt: [0, 3.0, 0], fov: 37, shift: hubShift() }),
    tall: () => ({ position: [-0.25, 2.1, 12.4], lookAt: [0, 2.95, 0], fov: 50, shift: [0, 0.2] }),
  },
  page: {
    wide: () => ({ position: [2.6, 2.6, 7.4], lookAt: [0, 2.7, 0], fov: 40, shift: [-0.1, 0] }),
    tall: () => ({ position: [1.6, 2.5, 8.4], lookAt: [0, 2.7, 0], fov: 50, shift: [0, 0.35] }),
  },
  about: {
    wide: () => ({ position: [0.6, 2.2, 13.4], lookAt: [0, 3.75, 0], fov: 37, shift: [-0.44, 0.06] }),
    tall: () => ({ position: [0.3, 2.2, 14.6], lookAt: [0, 3.5, 0], fov: 50, shift: [0, 0.34] }),
  },
};

const now = { position: [0, 1.9, 13.2], lookAt: [0, 3.15, 0], fov: 36, shift: [0, 0] };
const glide = (from, to, speed, dt) => from.map((value, i) => damp(value, to[i], speed, dt));

export function moveCamera(view, speed, pointer, time, dt) {
  const goal = VIEWS[view][isWide() ? 'wide' : 'tall']();
  now.position = glide(now.position, goal.position, speed, dt);
  now.lookAt = glide(now.lookAt, goal.lookAt, speed, dt);
  now.shift = glide(now.shift, goal.shift, speed, dt);
  now.fov = damp(now.fov, goal.fov, speed, dt);

  // The camera leans with the pointer and breathes a little.
  const breathe = calm ? 0 : 1;
  camera.position.set(
    now.position[0] + pointer.x * 0.55 + Math.sin(time * 0.21) * 0.12 * breathe,
    Math.max(0.6, now.position[1] + pointer.y * 0.28 + Math.sin(time * 0.27) * 0.06 * breathe),
    now.position[2],
  );
  camera.lookAt(new THREE.Vector3(...now.lookAt));

  camera.fov = now.fov;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  camera.projectionMatrix.elements[8] = -now.shift[0];
  camera.projectionMatrix.elements[9] = -now.shift[1];
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  camera.updateMatrixWorld();
}
