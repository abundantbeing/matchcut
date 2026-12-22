import { ign } from '../math/hash.js';

const bayerMatrix = (n: number): number[] => {
  if (n === 1) return [0];
  const half = bayerMatrix(n / 2);
  const h = n / 2;
  const out = new Array(n * n).fill(0);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < h; x += 1) {
      const v = half[y * h + x] * 4;
      out[y * n + x] = v;
      out[y * n + x + h] = v + 2;
      out[(y + h) * n + x] = v + 3;
      out[(y + h) * n + x + h] = v + 1;
    }
  }
  return out;
};

const matrices = new Map<number, Float32Array>();

export const bayer = (size: 2 | 4 | 8, x: number, y: number): number => {
  let m = matrices.get(size);
  if (!m) {
    const raw = bayerMatrix(size);
    m = Float32Array.from(raw, (v) => (v + 0.5) / (size * size));
    matrices.set(size, m);
  }
  return m[(y % size) * size + (x % size)];
};

export type Threshold = 'bayer2' | 'bayer4' | 'bayer8' | 'ign' | 'none';

export const threshold = (kind: Threshold, x: number, y: number, frame: number): number => {
  switch (kind) {
    case 'bayer2':
      return bayer(2, x, y);
    case 'bayer4':
      return bayer(4, x, y);
    case 'bayer8':
      return bayer(8, x, y);
    case 'ign':
      return ign(x, y, frame % 64);
    default:
      return 0.5;
  }
};
