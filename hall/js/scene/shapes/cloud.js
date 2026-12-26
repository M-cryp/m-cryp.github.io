// Turns a shape into a cloud of points spread evenly over its surface.
import { random } from '../../utils/math.js';
import { POINT_COUNT } from '../config.js';
import { SHAPES } from './shapes.js';

const THREE = window.THREE;

function sampleSurface(parts) {
  // 1. Collect every triangle, with a running total of the areas.
  const triangles = [];
  const totals = [];
  let total = 0;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  for (const [geometry, matrix, weight = 1, flat = 0] of parts) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    if (matrix) g.applyMatrix4(matrix);
    const { position, normal } = g.attributes;
    for (let i = 0; i < position.count; i += 3) {
      a.fromBufferAttribute(position, i);
      b.fromBufferAttribute(position, i + 1).sub(a);
      c.fromBufferAttribute(position, i + 2).sub(a);
      const area = b.cross(c).length() * weight;
      if (!(area > 0)) continue;
      total += area;
      totals.push(total);
      triangles.push([position.array, normal.array, i * 3, flat]);
    }
  }

  // 2. Drop each point on a random triangle. Bigger triangles get more points.
  const positions = new Float32Array(POINT_COUNT * 3);
  const normals = new Float32Array(POINT_COUNT * 3);
  for (let k = 0; k < POINT_COUNT; k++) {
    const target = random() * total;
    let low = 0;
    let high = totals.length - 1;
    while (low < high) {
      const middle = (low + high) >> 1; // binary search
      if (totals[middle] < target) low = middle + 1;
      else high = middle;
    }
    const [p, n, i, flat] = triangles[low];
    let u = random();
    let v = random();
    if (u + v > 1) {
      u = 1 - u;
      v = 1 - v;
    }
    const w = 1 - u - v;
    for (let j = 0; j < 3; j++) {
      positions[k * 3 + j] = p[i + j] * w + p[i + 3 + j] * u + p[i + 6 + j] * v;
      normals[k * 3 + j] = flat ? 0 : n[i + j] * w + n[i + 3 + j] * u + n[i + 6 + j] * v;
    }
  }
  return { positions, normals };
}

// Each cloud is built once and kept.
const cache = {};
export const getCloud = (name) => cache[name] || (cache[name] = sampleSurface(SHAPES[name]()));
