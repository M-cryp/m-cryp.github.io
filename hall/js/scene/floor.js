// The wet floor. post.js gives it the reflection picture and the screen size.
import { commonGLSL, flatVertex } from './shaders/common.js';
import { floorFragment } from './shaders/floor.js';
import { withShared } from './uniforms.js';
import { addMesh } from './world.js';

const THREE = window.THREE;

export const floorUniforms = withShared({ tRef: { value: null }, uRes: { value: new THREE.Vector2() } });

export const floor = addMesh(
  new THREE.PlaneGeometry(60, 60),
  new THREE.ShaderMaterial({
    uniforms: floorUniforms,
    vertexShader: flatVertex,
    fragmentShader: commonGLSL + floorFragment,
    extensions: { derivatives: true },
  }),
);
floor.rotation.x = -Math.PI / 2;
floor.position.z = -16;
