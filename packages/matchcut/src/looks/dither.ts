import type { Field } from '../field/field.js';
import { threshold as thresholdAt, type Threshold } from './bayer.js';
import { colorOf, fillBackground, reusableCanvas, type Look } from './look.js';

export type DitherOptions = {
  pixel?: number;
  pattern?: Threshold | 'floyd' | 'atkinson';
  levels?: 2 | 3 | 4;
  spread?: number;
  gamma?: number;
  transparent?: boolean;
};

const DIFFUSION: Record<'floyd' | 'atkinson', readonly (readonly [number, number, number])[]> = {
  floyd: [
    [1, 0, 7 / 16],
    [-1, 1, 3 / 16],
    [0, 1, 5 / 16],
    [1, 1, 1 / 16],
  ],
  atkinson: [
    [1, 0, 1 / 8],
    [2, 0, 1 / 8],
    [-1, 1, 1 / 8],
    [0, 1, 1 / 8],
    [1, 1, 1 / 8],
    [0, 2, 1 / 8],
  ],
};

export const quantize = (field: Field, opts: DitherOptions = {}, frame = 0): Uint8Array => {
  const levels = opts.levels ?? 4;
  const pattern = opts.pattern ?? 'bayer8';
  const gamma = opts.gamma ?? 0.8;
  const spread = opts.spread ?? 1;
  const n = field.cols * field.rows;
  const out = new Uint8Array(n);
  const scaleTo = (l: number) => Math.pow(Math.max(0, Math.min(l, 1.6)) / 1.6, gamma) * levels;
  if (pattern === 'floyd' || pattern === 'atkinson') {
    const work = new Float32Array(n);
    for (let i = 0; i < n; i += 1) work[i] = scaleTo(field.lum[i]);
    const kernel = DIFFUSION[pattern];
    for (let y = 0; y < field.rows; y += 1) {
      for (let x = 0; x < field.cols; x += 1) {
        const i = y * field.cols + x;
        const q = Math.max(0, Math.min(levels, Math.round(work[i])));
        out[i] = q;
        const err = work[i] - q;
        for (const [dx, dy, w] of kernel) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx >= 0 && xx < field.cols && yy < field.rows) work[yy * field.cols + xx] += err * w;
        }
      }
    }
    return out;
  }
  for (let y = 0; y < field.rows; y += 1) {
    for (let x = 0; x < field.cols; x += 1) {
      const i = y * field.cols + x;
      const t = (thresholdAt(pattern, x, y, frame) - 0.5) * spread + 0.5;
      out[i] = Math.max(0, Math.min(levels, Math.floor(scaleTo(field.lum[i]) + t)));
    }
  }
  return out;
};

export const dither = (opts: DitherOptions = {}): Look => {
  const px = opts.pixel ?? 3;
  return {
    name: 'dither',
    geometry: () => ({ sampleW: px, sampleH: px }),
    paint: (ctx, field, palette, frame) => {
      fillBackground(ctx, field, palette, opts.transparent);
      const q = quantize(field, opts, frame);
      const levels = opts.levels ?? 4;
      const map = levels === 2 ? [0, 2, 3] : levels === 3 ? [0, 1, 2, 3] : [0, 0, 1, 2, 3];
      const canvas = reusableCanvas('dither', field.cols, field.rows);
      const g = canvas.getContext('2d') as OffscreenCanvasRenderingContext2D;
      const img = g.createImageData(field.cols, field.rows);
      for (let i = 0; i < q.length; i += 1) {
        if (q[i] === 0) continue;
        const c = colorOf(palette, field.mat[i], map[q[i]] ?? 3);
        const o = i * 4;
        img.data[o] = c[0];
        img.data[o + 1] = c[1];
        img.data[o + 2] = c[2];
        img.data[o + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(canvas as CanvasImageSource, 0, 0, field.cols * px, field.rows * px);
      ctx.imageSmoothingEnabled = true;
    },
  };
};

export const pixel = (opts: Omit<DitherOptions, 'pattern'> & { pixel?: number } = {}): Look => ({
  ...dither({ ...opts, pattern: 'none', pixel: opts.pixel ?? 8 }),
  name: 'pixel',
});
