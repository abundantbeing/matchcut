import { colorOf, fillBackground, groupByColor, levelOf, type Look } from './look.js';

export type LinesOptions = { gap?: number; step?: number; weight?: number; lift?: number; transparent?: boolean };

export const lines = (opts: LinesOptions = {}): Look => {
  const gap = opts.gap ?? 7;
  const step = opts.step ?? 3;
  const weight = opts.weight ?? 0.85;
  const lift = opts.lift ?? 0;
  return {
    name: 'lines',
    geometry: () => ({ sampleW: step, sampleH: gap }),
    paint: (ctx, field, palette) => {
      fillBackground(ctx, field, palette, opts.transparent);
      const groups = groupByColor<[number, number, number]>();
      for (let row = 0; row < field.rows; row += 1) {
        for (let col = 0; col < field.cols; col += 1) {
          const i = row * field.cols + col;
          const l = field.lum[i];
          if (l < 0.04) continue;
          const t = Math.max(0.6, gap * weight * Math.min(l, 1.4) / 1.4);
          const y = (row + 0.5) * gap - lift * Math.min(l, 1.5) * gap;
          groups.add(colorOf(palette, field.mat[i], levelOf(l)), [col * step, y - t / 2, t]);
        }
      }
      groups.each((color, segs) => {
        ctx.fillStyle = color;
        for (const [x, y, t] of segs) ctx.fillRect(x, y, step + 0.6, t);
      });
    },
  };
};
