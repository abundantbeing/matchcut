import { colorOf, fillBackground, groupByColor, levelOf, type Look } from './look.js';

export type HalftoneOptions = { cell?: number; max?: number; stagger?: boolean; shape?: 'dot' | 'square' | 'diamond'; transparent?: boolean };

export const halftone = (opts: HalftoneOptions = {}): Look => {
  const cell = opts.cell ?? 10;
  const max = opts.max ?? 0.62;
  return {
    name: 'halftone',
    geometry: () => ({ sampleW: cell, sampleH: cell }),
    paint: (ctx, field, palette) => {
      fillBackground(ctx, field, palette, opts.transparent);
      const groups = groupByColor<[number, number, number]>();
      for (let row = 0; row < field.rows; row += 1) {
        for (let col = 0; col < field.cols; col += 1) {
          const i = row * field.cols + col;
          const l = field.lum[i];
          if (l < 0.03) continue;
          const r = cell * max * Math.sqrt(Math.min(l, 1.5) / 1.5) * 1.18;
          const x = (col + 0.5 + (opts.stagger !== false && row % 2 ? 0.5 : 0)) * cell;
          const y = (row + 0.5) * cell;
          groups.add(colorOf(palette, field.mat[i], levelOf(l)), [x, y, r]);
        }
      }
      const shape = opts.shape ?? 'dot';
      groups.each((color, dots) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        for (const [x, y, r] of dots) {
          if (shape === 'square') ctx.rect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76);
          else if (shape === 'diamond') {
            ctx.moveTo(x, y - r * 1.2);
            ctx.lineTo(x + r * 1.2, y);
            ctx.lineTo(x, y + r * 1.2);
            ctx.lineTo(x - r * 1.2, y);
            ctx.closePath();
          } else {
            ctx.moveTo(x + r, y);
            ctx.arc(x, y, r, 0, Math.PI * 2);
          }
        }
        ctx.fill();
      });
    },
  };
};
