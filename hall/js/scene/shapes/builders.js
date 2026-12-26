// Building blocks for the holograms. Each part is [geometry, matrix, weight, flat]:
//   matrix  where it goes, or null
//   weight  how many points it gets compared with the other parts
//   flat    1 for thin lines that should glow evenly, 0 for solid surfaces
const THREE = window.THREE;

export const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

// A position, a rotation in radians, and a scale (one number or three).
export const matrix = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) =>
  new THREE.Matrix4().compose(
    v3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    Array.isArray(s) ? v3(...s) : v3(s, s, s),
  );

// An outline spun around the middle, like a potter's wheel.
export const lathe = (pts, n = 48) =>
  new THREE.LatheGeometry(
    pts.map((p) => new THREE.Vector2(...p)),
    n,
  );

// A round pipe through a list of points.
export const tube = (pts, r, n = 40) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => v3(...p))), n, r, 8);

// A flat outline with some thickness.
export const slab = (pts, d) => {
  const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(...p)));
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
};

// A thin straight stick from a to b.
export const rod = (a, b, r = 0.014, w = 3.4, flat = 1) => {
  const A = v3(...a);
  const B = v3(...b);
  const d = B.clone().sub(A);
  const L = d.length();
  return [
    new THREE.CylinderGeometry(r, r, L, 7, 1, true),
    new THREE.Matrix4().compose(
      A.add(B).multiplyScalar(0.5),
      new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), d.normalize()),
      v3(1, 1, 1),
    ),
    w,
    flat,
  ];
};

// Sticks along a list of points. close joins the last one to the first.
export const poly = (p, close, ...o) =>
  p.slice(0, close ? undefined : -1).map((a, i) => rod(a, p[(i + 1) % p.length], ...o));

// The twelve edges of a box.
export const cage = (w, h, d, x = 0, y = 0, z = 0, ...o) => {
  const L = [];
  const f = (i, j, k) => [x + (i * w) / 2, y + (j * h) / 2, z + (k * d) / 2];
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      L.push(
        rod(f(-1, a, b), f(1, a, b), ...o),
        rod(f(a, -1, b), f(a, 1, b), ...o),
        rod(f(a, b, -1), f(a, b, 1), ...o),
      );
  return L;
};

// A solid box.
export const block = (w, h, d, x = 0, y = 0, z = 0, weight = 0.5, flat = 0) => [
  new THREE.BoxGeometry(w, h, d),
  matrix(x, y, z),
  weight,
  flat,
];

// Moves or rotates a whole list of parts together.
export const turn = (L, m) => L.map(([g, q, w, f]) => [g, q ? m.clone().multiply(q) : m, w, f]);
