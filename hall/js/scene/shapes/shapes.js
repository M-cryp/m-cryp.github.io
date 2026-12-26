// Every hologram. A shape is a function that returns a list of parts (see builders.js).
// To add one: write a new function here, then use its name as "shape" in js/data/projects.js.
import { lerp, random } from '../../utils/math.js';
import { COLUMN_PROFILE } from '../config.js';
import { block, cage, lathe, matrix, poly, rod, slab, tube, turn, v3 } from './builders.js';

const THREE = window.THREE;

export const SHAPES = {
  letter() {
    return turn(
      [
        ...cage(3.1, 1.95, 0.16, 0, 0, 0, 0.016, 4),
        block(3.1, 1.95, 0.16, 0, 0, 0, 0.32, 1),
        ...poly(
          [
            [-1.55, 0.97, 0.1],
            [0, -0.22, 0.16],
            [1.55, 0.97, 0.1],
          ],
          false,
          0.02,
          6,
        ),
        ...poly(
          [
            [-1.55, -0.97, 0.1],
            [-0.38, 0.1, 0.12],
          ],
          false,
          0.012,
          4,
        ),
        ...poly(
          [
            [1.55, -0.97, 0.1],
            [0.38, 0.1, 0.12],
          ],
          false,
          0.012,
          4,
        ),
        [new THREE.SphereGeometry(0.13, 18, 12), matrix(0, -0.24, 0.2), 2.6],
      ],
      matrix(0, 0.1, 0, -0.22, -0.3, 0.06),
    );
  },
  guide() {
    const L = [];
    for (const [x, y, z, k] of [
      [0.34, 0.16, -0.5, 0.16],
      [0.16, 0.08, -0.25, 0.2],
      [0, 0, 0, 0.3],
    ])
      L.push(...cage(2, 2.7, 0.03, x, y, z, 0.014, 4), block(2, 2.7, 0.03, x, y, z, k, 1));
    L.push(rod([-0.75, 1, 0.04], [0.35, 1, 0.04], 0.035, 5));
    for (let i = 0; i < 9; i++)
      L.push(
        rod(
          [-0.75, 0.66 - i * 0.21, 0.04],
          [i % 4 === 3 ? 0.1 : 0.72 - ((i * 37) % 5) * 0.07, 0.66 - i * 0.21, 0.04],
          0.012,
          6,
        ),
      );
    return turn(L, matrix(-0.1, 0.05, 0, -0.1, -0.38, 0));
  },
  capsule() {
    const half = (s) => {
      const p = [];
      for (let i = 0; i <= 12; i++) {
        const a = ((i / 12) * Math.PI) / 2;
        p.push([Math.cos(a) * 0.68, s * (0.72 + Math.sin(a) * 0.68)]);
      }
      return s > 0 ? [[0.68, 0], ...p] : [...p.reverse(), [0.68, 0]];
    };
    const L = [
      [lathe(half(1), 48), null, 1.5],
      [lathe(half(-1), 48), null, 0.55],
      [new THREE.TorusGeometry(0.7, 0.022, 6, 90), matrix(0, 0, 0, Math.PI / 2), 6, 1],
    ];
    for (let i = 0; i < 40; i++)
      L.push([
        new THREE.SphereGeometry(0.05, 6, 5),
        matrix((random() - 0.5) * 0.8, -0.15 - random() * 0.95, (random() - 0.5) * 0.8),
        2,
        1,
      ]);
    return turn(L, matrix(0, 0.05, 0, 0.2, 0, -0.8, 1.15));
  },
  cap() {
    const top = 0.45;
    const L = [
      [new THREE.BoxGeometry(2.5, 0.07, 2.5), matrix(0, top, 0, 0, Math.PI / 4), 0.8],
      ...turn(cage(2.5, 0.07, 2.5, 0, 0, 0, 0.014, 4), matrix(0, top, 0, 0, Math.PI / 4)),
      [
        lathe(
          [
            [0.86, -0.42],
            [0.9, -0.36],
            [0.88, 0.1],
            [0.8, 0.4],
          ],
          60,
        ),
        null,
        1.3,
      ],
      [new THREE.TorusGeometry(0.88, 0.016, 6, 90), matrix(0, -0.4, 0, Math.PI / 2), 5, 1],
      [new THREE.SphereGeometry(0.09, 14, 10), matrix(0, top + 0.07, 0), 3],
      [
        tube(
          [
            [0, top + 0.08, 0],
            [0.7, top + 0.1, 0.35],
            [1.35, top + 0.02, 0.7],
            [1.42, top - 0.5, 0.74],
            [1.42, top - 1, 0.74],
          ],
          0.02,
          40,
        ),
        null,
        5,
        1,
      ],
      [new THREE.ConeGeometry(0.12, 0.42, 14, 1, true), matrix(1.42, top - 1.15, 0.74), 3],
    ];
    return turn(L, matrix(0, 0, 0, 0.3, 0.1, -0.06, 1.08));
  },
  key() {
    const L = [
      [new THREE.TorusGeometry(0.62, 0.13, 16, 80), matrix(-1.05, 0, 0), 1.3],
      [new THREE.CylinderGeometry(0.1, 0.1, 2.1, 22, 1, true), matrix(0.6, 0, 0, 0, 0, Math.PI / 2), 1.4],
      [new THREE.TorusGeometry(0.15, 0.05, 10, 40), matrix(-0.36, 0, 0, 0, Math.PI / 2), 1.6],
    ];
    for (const [x, h] of [
      [1.5, 0.62],
      [1.2, 0.42],
      [0.92, 0.54],
    ])
      L.push(block(0.17, h, 0.12, x, -h / 2 - 0.05, 0, 1.6));
    L.push(
      ...poly(
        [
          [-1.5, -0.45, 0.02],
          [-1.72, -0.95, 0.05],
          [-1.28, -1.75, 0.06],
          [-0.75, -1.55, 0.05],
          [-1.05, -0.75, 0.03],
        ],
        true,
        0.018,
        4,
      ),
    );
    return turn(L, matrix(0.1, 0.3, 0, 0.1, -0.3, 0.38, 1.05));
  },
  chain() {
    const L = [];
    const x = [-1.65, -0.55, 0.55, 1.65];
    const y = (i) => Math.sin(i * 1.5) * 0.3;
    x.forEach((c, i) => {
      L.push(...cage(0.66, 0.66, 0.66, c, y(i), 0, 0.016, 4), block(0.4, 0.4, 0.4, c, y(i), 0, 1.1));
      if (i < 3) {
        const a = [c + 0.33, y(i), 0];
        const b = [x[i + 1] - 0.36, y(i + 1), 0];
        L.push(rod(a, b, 0.02, 5), [
          new THREE.ConeGeometry(0.08, 0.18, 12),
          new THREE.Matrix4().compose(
            v3(...b),
            new THREE.Quaternion().setFromUnitVectors(
              v3(0, 1, 0),
              v3(...b)
                .sub(v3(...a))
                .normalize(),
            ),
            v3(1, 1, 1),
          ),
          3,
        ]);
      }
    });
    L.push(rod([1.98, y(3), 0], [2.3, y(3), 0], 0.02, 5), rod([2.3, y(3) + 0.16, 0], [2.3, y(3) - 0.16, 0], 0.02, 5));
    return turn(L, matrix(-0.1, 0, 0, 0.16, 0.12, 0));
  },
  bars() {
    const L = [];
    [0.42, 0.7, 0.95, 1.2, 1.5, 1.78, 2.1, 2.42, 2.75].forEach((h, i) => {
      const x = (i - 4) * 0.4;
      L.push(block(0.27, h, 0.27, x, -1.3 + h / 2, 0, 0.85), ...cage(0.27, h, 0.27, x, -1.3 + h / 2, 0, 0.01, 4));
    });
    L.push(rod([-1.95, -1.32, 0], [1.95, -1.32, 0], 0.014, 5));
    return turn(L, matrix(0, 0, 0, 0.08, -0.2, 0));
  },
  office() {
    const L = [];
    const hub = [0, 0.95, 0];
    const sw = [
      [-1, 0.05, 0.25],
      [1, 0.05, -0.25],
    ];
    const leaf = [
      [-1.95, -1, 0.5],
      [-1.2, -1.15, 0.9],
      [-0.45, -1, 0.35],
      [0.3, -1.1, -0.6],
      [1.1, -1.15, 0.2],
      [1.95, -1, -0.35],
      [1.75, 0.75, -0.8],
    ];
    L.push(
      [new THREE.CylinderGeometry(0.42, 0.42, 0.22, 40), matrix(...hub), 1.3],
      [new THREE.TorusGeometry(0.44, 0.012, 5, 60), matrix(hub[0], hub[1] + 0.11, 0, Math.PI / 2), 5, 1],
    );
    sw.forEach((s) =>
      L.push(rod(hub, s, 0.016, 4), block(0.78, 0.16, 0.36, ...s, 1.2), ...cage(0.78, 0.16, 0.36, ...s, 0.01, 4)),
    );
    leaf.forEach((p, i) => {
      L.push(rod(sw[i < 3 ? 0 : 1], p, 0.012, 4));
      i === 2 || i === 6
        ? L.push(...cage(0.3, 0.56, 0.34, ...p, 0.012, 4), block(0.3, 0.56, 0.34, ...p, 0.8))
        : L.push(...cage(0.46, 0.32, 0.05, ...p, 0.012, 4), block(0.46, 0.32, 0.04, ...p, 0.9));
    });
    return turn(L, matrix(0, 0.1, 0, 0.16, 0, 0));
  },
  sites() {
    const L = [];
    const R = [
      [0, 1.05, 0],
      [-1.25, -0.35, 0.3],
      [1.25, -0.35, 0.3],
    ];
    const lan = [
      [0, 1.75, -0.55],
      [-1.85, -1.1, 0.6],
      [1.85, -1.1, 0.6],
    ];
    R.forEach((p, i) => {
      L.push(
        [new THREE.CylinderGeometry(0.36, 0.36, 0.2, 40), matrix(...p), 1.4],
        [new THREE.TorusGeometry(0.37, 0.012, 5, 60), matrix(p[0], p[1] + 0.1, p[2], Math.PI / 2), 5, 1],
        rod(p, R[(i + 1) % 3], 0.02, 5),
        rod(p, lan[i], 0.012, 4),
        ...cage(0.6, 0.34, 0.3, ...lan[i], 0.012, 4),
        block(0.6, 0.34, 0.3, ...lan[i], 0.7),
      );
      const q = R[(i + 1) % 3];
      for (let k = 1; k < 6; k++)
        L.push([
          new THREE.SphereGeometry(0.035, 8, 6),
          matrix(lerp(p[0], q[0], k / 6), lerp(p[1], q[1], k / 6), lerp(p[2], q[2], k / 6)),
          3,
          1,
        ]);
    });
    return turn(L, matrix(0, -0.05, 0, 0.2, 0, 0, 1.08));
  },
  boxes() {
    /* machines inside a machine */
    return turn(
      [
        ...cage(3, 2.3, 1.7, 0, 0, 0, 0.018, 4),
        ...cage(1.15, 1.5, 1, -0.68, -0.05, 0, 0.014, 4),
        ...cage(1.15, 1.5, 1, 0.68, -0.05, 0, 0.014, 4),
        block(0.8, 1.1, 0.7, -0.68, -0.05, 0, 0.8),
        block(0.8, 1.1, 0.7, 0.68, -0.05, 0, 0.8),
        ...[-0.68, 0.68].flatMap((x) => [
          rod([x - 0.3, 0.3, 0.37], [x - 0.12, 0.18, 0.37], 0.02, 5),
          rod([x - 0.12, 0.18, 0.37], [x - 0.3, 0.06, 0.37], 0.02, 5),
          rod([x - 0.05, 0.04, 0.37], [x + 0.22, 0.04, 0.37], 0.02, 5),
        ]),
        ...[-1.2, -0.9, -0.6].map((x) => [new THREE.SphereGeometry(0.04, 8, 6), matrix(x, 0.97, 0.86), 4, 1]),
      ],
      matrix(0, 0, 0, 0.22, -0.45, 0),
    );
  },
  chip() {
    const L = [
      block(1.9, 0.2, 1.9, 0, 0, 0, 0.8),
      ...cage(1.9, 0.2, 1.9, 0, 0, 0, 0.014, 4),
      ...cage(0.95, 0.06, 0.95, 0, 0.13, 0, 0.016, 5),
      block(0.8, 0.06, 0.8, 0, 0.13, 0, 1.1),
    ];
    for (let i = 0; i < 9; i++)
      for (const s of [-1, 1]) {
        const t = (i - 4) * 0.2;
        for (const f of [(a, b, c) => [a, b, c], (a, b, c) => [c, b, a]])
          L.push(
            ...poly(
              [f(t, 0, s * 0.95), f(t, 0, s * 1.2), f(t, -0.22, s * 1.28), f(t, -0.22, s * 1.42)],
              false,
              0.022,
              3,
            ),
          );
      }
    return turn(L, matrix(0, 0, 0, 0.72, 0.5, 0, 1.12));
  },
  shop() {
    const a = 0.2;
    const b = 0.58;
    const c = slab(
      [
        [-a, -b],
        [a, -b],
        [a, -a],
        [b, -a],
        [b, a],
        [a, a],
        [a, b],
        [-a, b],
        [-a, a],
        [-b, a],
        [-b, -a],
        [-a, -a],
      ],
      0.22,
    );
    c.translate(0, -0.18, -0.02);
    return turn(
      [
        ...cage(3.2, 2.2, 0.08, 0, 0, 0, 0.016, 4),
        block(3.2, 2.2, 0.04, 0, 0, -0.02, 0.22, 1),
        rod([-1.6, 0.74, 0.05], [1.6, 0.74, 0.05], 0.014, 5),
        ...[-1.4, -1.22, -1.04].map((x) => [new THREE.SphereGeometry(0.045, 10, 8), matrix(x, 0.92, 0.05), 4, 1]),
        rod([-0.7, 0.92, 0.05], [1.3, 0.92, 0.05], 0.03, 2.6),
        [c, null, 1.6],
      ],
      matrix(0, 0, 0, -0.06, -0.34, 0),
    );
  },
  phones() {
    const L = [];
    const arc = [];
    for (let i = 0; i <= 30; i++) {
      const a = Math.PI * (1 - i / 30);
      arc.push([Math.cos(a) * 1.2, 0.1 + Math.sin(a) * 1.22, 0]);
    }
    L.push(
      [tube(arc, 0.085, 70), null, 1.4],
      [
        tube(
          arc.slice(6, 25).map((p) => [p[0] * 0.9, p[1] * 0.92 + 0.02, 0]),
          0.11,
          50,
        ),
        null,
        0.8,
      ],
    );
    for (const s of [-1, 1])
      L.push(
        [new THREE.CylinderGeometry(0.52, 0.46, 0.3, 44), matrix(s * 1.24, -0.38, 0, 0, 0, Math.PI / 2), 1.1],
        [new THREE.TorusGeometry(0.4, 0.13, 14, 50), matrix(s * 1.02, -0.38, 0, 0, Math.PI / 2), 0.9],
        [new THREE.TorusGeometry(0.3, 0.012, 5, 50), matrix(s * 1.41, -0.38, 0, 0, Math.PI / 2), 6, 1],
        rod([s * 1.2, 0.1, 0], [s * 1.24, -0.1, 0], 0.06, 2, 0),
      );
    return turn(L, matrix(0, 0, 0, 0.1, -0.5, 0.05, 1.1));
  },
  squares() {
    const L = [];
    for (let i = 0; i < 13; i++)
      for (let j = 0; j < 7; j++) {
        const v = Math.max(0, Math.sin(i * 1.7 + j * 2.9) * 0.5 + Math.sin(i * 0.6 - j) * 0.5);
        const h = 0.05 + v * v * 0.85;
        L.push(block(0.2, h, 0.2, (i - 6) * 0.26, h / 2, (j - 3) * 0.26, 0.35 + v * 1.5));
      }
    return turn(L, matrix(0, -0.35, 0, 0.62, -0.5, 0, 1.08));
  },
  prompt() {
    const L = [
      [
        tube(
          [
            [-1.3, 0.8, 0],
            [-0.35, 0, 0],
            [-1.3, -0.8, 0],
          ].flatMap((p, i, a) => (i ? [a[i - 1].map((v, k) => lerp(v, p[k], 0.97)), p] : [p])),
          0.15,
          80,
        ),
        null,
        1,
      ],
      [new THREE.CylinderGeometry(0.13, 0.13, 1.35, 24), matrix(0.75, -0.82, 0, 0, 0, Math.PI / 2), 1.2],
      ...cage(3.7, 2.7, 0.3, 0, 0, 0, 0.014, 4),
      rod([-1.85, 1.02, 0.15], [1.85, 1.02, 0.15], 0.012, 4),
    ];
    return turn(L, matrix(0, 0, 0, 0.04, -0.32, 0, 0.92));
  },
  column() {
    return [
      [
        lathe(
          COLUMN_PROFILE.map(([r, y]) => [r * 0.42, y * 0.42 - 1.75]),
          60,
        ),
        null,
        1,
      ],
      ...[1.1, 2.76, 4.42, 6.1].map((y) => [
        new THREE.TorusGeometry(0.4, 0.012, 5, 60),
        matrix(0, y * 0.42 - 1.75, 0, Math.PI / 2),
        5,
        1,
      ]),
      ...Array.from({ length: 130 }, () => {
        const a = random() * 6.28;
        const y = 1.2 + random() * 4.8;
        return [
          new THREE.SphereGeometry(0.018, 5, 4),
          matrix(Math.cos(a) * 0.4, y * 0.42 - 1.75, Math.sin(a) * 0.4),
          7,
          1,
        ];
      }),
    ];
  },
  plane() {
    /* nose toward +x, then banked */
    const W = new THREE.Matrix4().multiply(matrix(0, 0.12, 0, 0.78, -0.7, 0.3, 1.14));
    const on = (m) => W.clone().multiply(m);
    const L = [];
    L.push([
      lathe(
        [
          [0, -1.75],
          [0.05, -1.7],
          [0.1, -1.45],
          [0.19, -1],
          [0.21, -0.4],
          [0.21, 0.9],
          [0.18, 1.3],
          [0.11, 1.55],
          [0, 1.66],
        ],
        40,
      ),
      on(matrix(0, 0, 0, 0, 0, -Math.PI / 2)),
      1.5,
    ]);
    const wing = slab(
      [
        [0.42, 0],
        [-0.3, 0],
        [-0.78, 1.62],
        [-0.52, 1.62],
      ],
      0.035,
    );
    const tail = slab(
      [
        [0.2, 0],
        [-0.2, 0],
        [-0.42, 0.62],
        [-0.26, 0.62],
      ],
      0.025,
    );
    for (const s of [1, -1]) {
      L.push(
        [wing, on(matrix(0.12, -0.05, s * 0.16, (s * Math.PI) / 2 - s * 0.1, 0, 0)), 1.25],
        [tail, on(matrix(-1.36, 0.05, s * 0.05, (s * Math.PI) / 2 - s * 0.1, 0, 0)), 1.5],
      );
      L.push([
        new THREE.CylinderGeometry(0.095, 0.075, 0.42, 20, 1, true),
        on(matrix(0.18, -0.2, s * 0.68, 0, 0, Math.PI / 2)),
        1.8,
      ]);
      const row = [];
      for (let i = 0; i < 17; i++)
        row.push([new THREE.SphereGeometry(0.02, 6, 5), on(matrix(-0.86 + i * 0.13, 0.075, s * 0.198)), 9, 1]);
      L.push(...row);
    }
    L.push([
      slab(
        [
          [0.3, 0],
          [-0.22, 0],
          [-0.52, 0.68],
          [-0.3, 0.68],
        ],
        0.025,
      ),
      on(matrix(-1.38, 0.12, -0.012)),
      1.6,
    ]);
    /* the route it flies */
    const arc = [];
    for (let i = 0; i <= 40; i++) {
      const a = -2.5 + (i / 40) * 3.6;
      arc.push([Math.cos(a) * 1.95, -0.95 + Math.sin(a) * 0.16, Math.sin(a) * 1.55]);
    }
    L.push([tube(arc, 0.008, 90), null, 5, 1]);
    for (const i of [0, 40]) L.push([new THREE.SphereGeometry(0.07, 14, 10), matrix(...arc[i]), 2.4]);
    return L;
  },
  bell() {
    return [
      [
        lathe(
          [
            [1.28, -0.52],
            [1.3, -0.42],
            [1.24, -0.38],
            [1.2, -0.2],
            [1.1, 0.12],
            [0.9, 0.44],
            [0.62, 0.68],
            [0.3, 0.8],
            [0.12, 0.83],
          ],
          72,
        ),
        null,
        1,
      ],
      [
        lathe(
          [
            [1.5, -1.0],
            [1.52, -0.93],
            [1.5, -0.84],
            [1.34, -0.8],
            [1.1, -0.78],
            [0, -0.78],
          ],
          72,
        ),
        null,
        0.75,
      ],
      [new THREE.CylinderGeometry(0.1, 0.1, 0.3, 20, 1, true), matrix(0, 0.93, 0), 1.6],
      [new THREE.SphereGeometry(0.17, 24, 16), matrix(0, 1.1, 0, 0, 0, 0, [1, 0.55, 1]), 2.4],
      [new THREE.CylinderGeometry(0.16, 0.22, 0.28, 24, 1, true), matrix(0, -0.66, 0), 1.3],
      [new THREE.TorusGeometry(1.29, 0.014, 6, 110), matrix(0, -0.46, 0, Math.PI / 2), 6, 1],
    ];
  },
  tree() {
    /* a balanced search tree, 15 keys */
    const L = [];
    const pos = (i) => {
      const d = Math.floor(Math.log2(i + 1));
      const n = 1 << d;
      const k = i + 1 - n;
      const x = ((k + 0.5) / n - 0.5) * 3.5;
      return [x, 1.3 - d * 0.82, 0.42 * Math.cos(x * 1.1) - 0.3];
    };
    for (let i = 0; i < 15; i++) {
      const p = pos(i);
      const r = [0.2, 0.16, 0.135, 0.11][Math.floor(Math.log2(i + 1))];
      L.push([new THREE.SphereGeometry(r, 26, 18), matrix(...p), 1.5]);
      if (i) {
        const q = pos((i - 1) >> 1);
        L.push([
          tube([q, [lerp(q[0], p[0], 0.5), lerp(q[1], p[1], 0.42), lerp(q[2], p[2], 0.5)], p], 0.014, 20),
          null,
          3.4,
          1,
        ]);
      }
      L.push([new THREE.TorusGeometry(r * 1.55, 0.006, 5, 44), matrix(...p), 5, 1]);
    }
    return L;
  },
  lock() {
    const w = 1.05;
    const h = 0.8;
    const r = 0.26;
    const s = new THREE.Shape();
    s.moveTo(-w + r, -h);
    s.lineTo(w - r, -h);
    s.quadraticCurveTo(w, -h, w, -h + r);
    s.lineTo(w, h - r);
    s.quadraticCurveTo(w, h, w - r, h);
    s.lineTo(-w + r, h);
    s.quadraticCurveTo(-w, h, -w, h - r);
    s.lineTo(-w, -h + r);
    s.quadraticCurveTo(-w, -h, -w + r, -h);
    const k = new THREE.Path();
    k.absarc(0, 0.12, 0.19, -0.95, Math.PI + 0.95, false);
    k.lineTo(-0.15, -0.42);
    k.lineTo(0.15, -0.42);
    s.holes.push(k);
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.5,
      bevelEnabled: true,
      bevelSize: 0.05,
      bevelThickness: 0.05,
      bevelSegments: 2,
      curveSegments: 18,
    });
    g.translate(0, 0, -0.25);
    const hook = [];
    for (let i = 0; i <= 24; i++) {
      const a = Math.PI * (1 - i / 24);
      hook.push([Math.cos(a) * 0.68, 0.72 + Math.sin(a) * 0.68, 0]);
    }
    const edge = k.getPoints(40).map((p) => [p.x, p.y, 0.31]);
    return [
      [g, matrix(0, -0.42, 0), 0.85],
      [tube([[-0.68, 0.25, 0], ...hook, [0.68, 0.25, 0]], 0.125, 70), null, 1.25],
      [tube([...edge, edge[0]], 0.012, 80), matrix(0, -0.42, 0), 12, 1],
    ];
  },
  palm() {
    /* taller than the rest: it stands on the steps */
    const L = [];
    const q = (t) => [Math.sin(t * 1.9) * 0.52 - 0.18 * t, -2.2 + t * 5.25, Math.sin(t * 2.4) * 0.16];
    const tr = [];
    for (let i = 0; i <= 20; i++) tr.push(q(i / 20));
    const end = tr[20];
    L.push([tube(tr, 0.13, 60), null, 0.9]);
    for (let i = 0; i < 26; i++) {
      const p = q(i / 26);
      L.push([
        new THREE.TorusGeometry(0.165 - i * 0.0016, 0.02, 5, 26),
        matrix(p[0], p[1], p[2], Math.PI / 2 + 0.12),
        2.2,
      ]);
    }
    for (let f = 0; f < 19; f++) {
      const a = (f / 19) * 6.283 * 3.02 + f * 0.13;
      const lift = 1.15 - (f / 19) * 1.55;
      const len = 2.05 + random() * 0.5;
      const rib = [];
      const at = (s) => {
        const o = s * len;
        return v3(
          end[0] + Math.cos(a) * o * (1 - 0.18 * s),
          end[1] + lift * o * 0.72 - (1.05 + (1 - lift) * 0.15) * o * o * 0.34,
          end[2] + Math.sin(a) * o * (1 - 0.18 * s),
        );
      };
      for (let i = 0; i <= 10; i++) rib.push(at(i / 10).toArray());
      L.push([tube(rib, 0.012, 26), null, 2.6, 1]);
      const side = v3(-Math.sin(a), 0, Math.cos(a));
      const pts = [];
      for (let i = 2; i < 34; i++) {
        const s = i / 34;
        const b = at(s);
        const t = at(Math.min(1, s + 0.03))
          .sub(b)
          .normalize();
        const l = 0.62 * Math.sin(Math.PI * Math.min(1, s * 0.86 + 0.16)) + 0.06;
        for (const d of [-1, 1]) {
          const e = b
            .clone()
            .addScaledVector(side, d * l * 0.8)
            .addScaledVector(t, l * 0.62);
          e.y -= l * 0.34;
          const wv = t.clone().multiplyScalar(0.017);
          pts.push(...b.clone().add(wv).toArray(), ...b.clone().sub(wv).toArray(), ...e.toArray());
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      g.setAttribute(
        'normal',
        new THREE.Float32BufferAttribute(
          pts.map(() => 0),
          3,
        ),
      );
      L.push([g, null, 1.5, 1]);
    }
    for (let i = 0; i < 26; i++) {
      const a = random() * 6.28;
      const r = 0.12 + random() * 0.3;
      L.push([
        new THREE.SphereGeometry(0.055, 8, 6),
        matrix(end[0] + Math.cos(a) * r, end[1] - 0.12 - random() * 0.5, end[2] + Math.sin(a) * r),
        1.6,
      ]);
    }
    return L;
  },
};
