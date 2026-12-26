// Small helpers used everywhere.
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches; // the visitor asked for less motion
export const touch = matchMedia('(pointer:coarse)').matches; // phone or tablet

export const clamp = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x));
export const lerp = (a, b, t) => a + (b - a) * t;

// Moves a towards b smoothly, at the same speed on fast and slow screens.
export const damp = (a, b, rate, dt) => lerp(a, b, calm ? 1 : 1 - Math.exp(-rate * dt));

// Random numbers that come out the same on every visit, so the hall always looks the same.
let seed = 7;
export const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
