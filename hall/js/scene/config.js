// Sizes and counts for the whole scene. Start here if you want to change the hall.
import { touch } from '../utils/math.js';

// Where the columns stand: every x is combined with every z. 1 unit is about 1 metre.
export const COLUMN_X = [-12.6, -8.4, -4.2, 4.2, 8.4, 12.6];
export const COLUMN_Z = [6.75, 2.25, -2.25, -6.75, -11.25, -15.75, -20.25, -24.75, -29.25];

// Outline of one column from the floor up, as [radius, height]. It is spun around to make the column.
export const COLUMN_PROFILE = [
  [1.25, 0],
  [1.25, 0.22],
  [1.12, 0.3],
  [0.84, 0.36],
  [0.92, 0.7],
  [0.96, 1.2],
  [0.94, 3],
  [0.88, 5],
  [0.82, 6.2],
  [0.86, 6.3],
  [0.8, 6.42],
  [0.84, 6.9],
  [1.0, 7.4],
  [1.34, 7.85],
  [1.62, 8.05],
  [1.62, 8.14],
  [1.0, 8.16],
  [1.0, 8.5],
];
export const ROOF_HEIGHT = 9.3;

// The pyramid that hangs over the steps and projects the hologram.
export const PYRAMID_TIP = 5.1;
export const PYRAMID_RADIUS = 2.55;
export const PYRAMID_HEIGHT = 2.7;

// The hologram.
export const HOLOGRAM_CENTER = [0, 2.75, 0];
export const POINT_COUNT = touch ? 34000 : 78000; // fewer points on phones
export const TRAIL_LENGTH = 9; // how many past pointer positions push the points

// Lowered while running if the device cannot keep up (see engine.js).
export const quality = { scale: 1, frames: 0 };
