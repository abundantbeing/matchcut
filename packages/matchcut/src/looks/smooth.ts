import { fillBackground, ramp, reusableCanvas, type Look } from './look.js';

export type SmoothOptions = { sample?: number; transparent?: boolean; over?: boolean };

export const smooth = (opts: SmoothOptions = {}): Look => {
  const s = opts.sample ?? 3;
  return {
    name: 'smooth',
    geometry: () => ({ sampleW: s, sampleH: s }),
    paint: (ctx, field, palette) => {
      if (!opts.over) fillBackground(ctx, field, palette, opts.transparent);
      const canvas = reusableCanvas('smooth', field.cols, field.rows);
      const g = canvas.getContext('2d') as OffscreenCanvasRenderingContext2D;
      const img = g.createImageData(field.cols, field.rows);
      for (let i = 0; i < field.lum.length; i += 1) {
        const l = field.lum[i];
        if (l <= 0.004) continue;
        const c = ramp(palette, field.mat[i], l);
        const o = i * 4;
        img.data[o] = c[0];
        img.data[o + 1] = c[1];
        img.data[o + 2] = c[2];
        img.data[o + 3] = Math.min(255, Math.round(255 * Math.min(1, l * 6)));
      }
      g.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(canvas as CanvasImageSource, 0, 0, field.cols * s, field.rows * s);
    },
  };
};
