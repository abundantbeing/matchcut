import type { Field } from '../field/field.js';
import { GLYPH_ADVANCE, GLYPH_SUB_X, GLYPH_SUB_Y, GLYPH_TABLE } from './glyphs.js';
import { bayer } from './bayer.js';
import { colorOf, fillBackground, groupByColor, levelOf, type Look } from './look.js';

export type AsciiOptions = {
  cell?: number;
  font?: string;
  contrast?: number;
  dither?: number;
  edge?: number;
  floor?: number;
  ramp?: string;
  transparent?: boolean;
  onTwos?: boolean;
};

export const ASCII_EDGE_OFF = 2;

type Prepared = { chars: string[]; shapes: Float32Array; norms: Float32Array };

let prepared: Prepared | null = null;

const prepare = (): Prepared => {
  if (prepared) return prepared;
  const n = GLYPH_TABLE.length;
  const per = GLYPH_SUB_X * GLYPH_SUB_Y;
  const shapes = new Float32Array(n * per);
  const norms = new Float32Array(n);
  GLYPH_TABLE.forEach(([, shape], g) => {
    const mx = Math.max(...shape, 1e-6);
    let norm = 0;
    for (let k = 0; k < per; k += 1) {
      shapes[g * per + k] = shape[k] / mx;
      norm += shape[k];
    }
    norms[g] = norm / per;
  });
  prepared = { chars: GLYPH_TABLE.map(([c]) => c), shapes, norms };
  return prepared;
};

export type AsciiCell = { col: number; row: number; ch: string; mat: number; level: number };

export const resolveAscii = (field: Field, opts: AsciiOptions = {}, frame = 0): AsciiCell[] => {
  const { chars, shapes } = prepare();
  const per = GLYPH_SUB_X * GLYPH_SUB_Y;
  const contrastK = opts.contrast ?? 1.7;
  const ditherK = opts.dither ?? 0.16;
  const edgeK = opts.edge ?? ASCII_EDGE_OFF;
  const floor = opts.floor ?? 0.045;
  const rampChars = opts.ramp ?? ' .:-=+*#%@';
  const cellCols = Math.floor(field.cols / GLYPH_SUB_X);
  const cellRows = Math.floor(field.rows / GLYPH_SUB_Y);
  const out: AsciiCell[] = [];
  const v = new Float32Array(per);
  const matLum = new Float32Array(8);
  for (let row = 0; row < cellRows; row += 1) {
    for (let col = 0; col < cellCols; col += 1) {
      let mx = 0;
      let mn = Infinity;
      let sum = 0;
      matLum.fill(0);
      for (let sy = 0; sy < GLYPH_SUB_Y; sy += 1) {
        for (let sx = 0; sx < GLYPH_SUB_X; sx += 1) {
          const i = (row * GLYPH_SUB_Y + sy) * field.cols + col * GLYPH_SUB_X + sx;
          const l = Math.min(field.lum[i], 2.5);
          v[sy * GLYPH_SUB_X + sx] = l;
          matLum[field.mat[i] & 7] += l;
          sum += l;
          if (l > mx) mx = l;
          if (l < mn) mn = l;
        }
      }
      if (mx < floor) continue;
      const mean = sum / per;
      let mat = 0;
      for (let m = 1; m < 8; m += 1) if (matLum[m] > matLum[mat]) mat = m;
      const threshold = (bayer(4, col, row + (opts.onTwos ? 0 : frame % 2)) - 0.5) * ditherK;
      let ch: string;
      if (mx - mn > edgeK * mx && mx > floor * 2) {
        let best = 0;
        let bestErr = Infinity;
        for (let k = 0; k < per; k += 1) v[k] = Math.max(0, Math.min(1, ((v[k] - mean) * contrastK + mean) / mx));
        for (let g = 0; g < chars.length; g += 1) {
          let err = 0;
          for (let k = 0; k < per; k += 1) {
            const d = shapes[g * per + k] - v[k];
            err += d * d;
          }
          if (err < bestErr) {
            bestErr = err;
            best = g;
          }
        }
        ch = chars[best];
      } else {
        const t = Math.max(0, Math.min(0.999, Math.sqrt(Math.min(mean, 1.2) / 1.2) + threshold));
        ch = rampChars[Math.floor(t * rampChars.length)];
        if (ch === ' ') continue;
      }
      out.push({ col, row, ch, mat, level: levelOf(mx * 0.6 + mean * 0.4) });
    }
  }
  return out;
};

export const ascii = (opts: AsciiOptions = {}): Look => {
  const cell = opts.cell ?? 16;
  const cellW = cell * GLYPH_ADVANCE;
  return {
    name: 'ascii',
    geometry: () => ({ sampleW: cellW / GLYPH_SUB_X, sampleH: cell / GLYPH_SUB_Y }),
    paint: (ctx, field, palette, frame) => {
      fillBackground(ctx, field, palette, opts.transparent);
      const cells = resolveAscii(field, opts, frame);
      const groups = groupByColor<AsciiCell>();
      for (const c of cells) groups.add(colorOf(palette, c.mat, c.level), c);
      ctx.font = `${cell}px ${opts.font ?? '"Space Mono", ui-monospace, monospace'}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      groups.each((color, items) => {
        ctx.fillStyle = color;
        for (const c of items) ctx.fillText(c.ch, (c.col + 0.5) * cellW, (c.row + 0.5) * cell);
      });
    },
  };
};
