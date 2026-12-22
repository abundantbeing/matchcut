import { frac } from './ease.js';

export const hash = (a: number, b = 0, c = 0): number => {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c | 0, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};

export const rng = (seed: number) => {
  let s = (seed | 0) || 1;
  return (): number => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const fade = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (t: number, a: number, b: number): number => a + (b - a) * t;

export const noise2 = (x: number, y: number, seed = 0): number => {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const u = fade(x - xi);
  const v = fade(y - yi);
  const n = (i: number, j: number) => hash(xi + i, yi + j, seed);
  return lerp(v, lerp(u, n(0, 0), n(1, 0)), lerp(u, n(0, 1), n(1, 1)));
};

export const noise3 = (x: number, y: number, z: number, seed = 0): number => {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const zi = Math.floor(z);
  const u = fade(x - xi);
  const v = fade(y - yi);
  const w = fade(z - zi);
  const n = (i: number, j: number, k: number) => hash(xi + i, yi + j, (zi + k) * 7919 + seed);
  const a = lerp(u, n(0, 0, 0), n(1, 0, 0));
  const b = lerp(u, n(0, 1, 0), n(1, 1, 0));
  const c = lerp(u, n(0, 0, 1), n(1, 0, 1));
  const d = lerp(u, n(0, 1, 1), n(1, 1, 1));
  return lerp(w, lerp(v, a, b), lerp(v, c, d));
};

export const fbm3 = (x: number, y: number, z: number, octaves = 4, seed = 0): number => {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let f = 1;
  for (let o = 0; o < octaves; o += 1) {
    sum += amp * noise3(x * f, y * f, z * f, seed + o * 31);
    norm += amp;
    amp *= 0.5;
    f *= 2.03;
  }
  return sum / norm;
};

export const ign = (x: number, y: number, frame = 0): number =>
  frac(52.9829189 * frac(0.06711056 * (x + 5.588238 * frame) + 0.00583715 * (y + 5.588238 * frame)));
