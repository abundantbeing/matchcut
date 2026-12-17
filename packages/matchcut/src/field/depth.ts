import type { Field } from './field.js';

export type HazeOptions = { start?: number; density?: number; floor?: number };

export const haze = (f: Field, o: HazeOptions = {}): void => {
  const start = o.start ?? 0;
  const density = o.density ?? 0.08;
  const floor = o.floor ?? 0;
  for (let i = 0; i < f.lum.length; i += 1) {
    const z = f.z[i];
    if (!Number.isFinite(z)) continue;
    const k = Math.exp(-density * Math.max(0, z - start));
    f.lum[i] = f.lum[i] * k + floor * (1 - k);
  }
};

export type DefocusOptions = { focus: number; aperture?: number; max?: number; far?: number };

export const circleOfConfusion = (z: number, focus: number, aperture: number, max: number): number => {
  if (!Number.isFinite(z)) return 0;
  return Math.min(max, (aperture * Math.abs(z - focus)) / Math.max(z, 1e-3));
};

const blurPass = (src: Float32Array, dst: Float32Array, coc: Float32Array, mat: Uint8Array, cols: number, rows: number, horizontal: boolean): void => {
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const i = r * cols + c;
      const rad = Math.round(coc[i]);
      if (rad <= 0) {
        dst[i] = src[i];
        continue;
      }
      let s = 0;
      let n = 0;
      let best = 0;
      let bestMat = mat[i];
      for (let d = -rad; d <= rad; d += 1) {
        const cc = horizontal ? c + d : c;
        const rr = horizontal ? r : r + d;
        if (cc < 0 || rr < 0 || cc >= cols || rr >= rows) continue;
        const j = rr * cols + cc;
        s += src[j];
        n += 1;
        if (src[j] > best && mat[j] !== 0) {
          best = src[j];
          bestMat = mat[j];
        }
      }
      dst[i] = s / n;
      if (mat[i] === 0) mat[i] = bestMat;
    }
  }
};

export const defocus = (f: Field, o: DefocusOptions): void => {
  const aperture = o.aperture ?? 6;
  const max = o.max ?? 8;
  const coc = new Float32Array(f.lum.length);
  for (let i = 0; i < coc.length; i += 1) {
    const z = Number.isFinite(f.z[i]) ? f.z[i] : (o.far ?? Infinity);
    coc[i] = Number.isFinite(z) ? circleOfConfusion(z, o.focus, aperture, max) : max;
  }
  const spread = new Float32Array(coc.length);
  for (let r = 0; r < f.rows; r += 1) {
    for (let c = 0; c < f.cols; c += 1) {
      const i = r * f.cols + c;
      let m = coc[i];
      const reach = Math.round(max);
      for (let d = -reach; d <= reach; d += 1) {
        const cc = c + d;
        if (cc < 0 || cc >= f.cols) continue;
        const j = r * f.cols + cc;
        if (coc[j] >= Math.abs(d) && !(f.z[j] > f.z[i])) m = Math.max(m, coc[j] * 0.85);
      }
      spread[i] = m;
    }
  }
  const tmp = new Float32Array(f.lum.length);
  blurPass(f.lum, tmp, spread, f.mat, f.cols, f.rows, true);
  blurPass(tmp, f.lum, spread, f.mat, f.cols, f.rows, false);
};

export type GraduateOptions = { edge?: 'top' | 'bottom' | 'left' | 'right'; start?: number; amount?: number };

export const graduate = (f: Field, o: GraduateOptions = {}): void => {
  const edge = o.edge ?? 'bottom';
  const start = o.start ?? 0.55;
  const amount = o.amount ?? 0.7;
  for (let r = 0; r < f.rows; r += 1) {
    for (let c = 0; c < f.cols; c += 1) {
      const u = edge === 'bottom' ? (r + 0.5) / f.rows : edge === 'top' ? 1 - (r + 0.5) / f.rows : edge === 'right' ? (c + 0.5) / f.cols : 1 - (c + 0.5) / f.cols;
      const t = Math.max(0, (u - start) / Math.max(1e-6, 1 - start));
      f.lum[r * f.cols + c] *= 1 - amount * t * t * (3 - 2 * t);
    }
  }
};
