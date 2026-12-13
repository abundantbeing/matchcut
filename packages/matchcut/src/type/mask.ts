import type { Mask } from '../field/field.js';
import { createCanvas } from '../canvas.js';

type Ctx = {
  fillStyle: unknown;
  font: string;
  textAlign: string;
  textBaseline: string;
  fillText(t: string, x: number, y: number): void;
  measureText(t: string): { width: number };
  drawImage(img: unknown, x: number, y: number, w: number, h: number): void;
  getImageData(x: number, y: number, w: number, h: number): { data: ArrayLike<number> };
  clearRect(x: number, y: number, w: number, h: number): void;
  fillRect(x: number, y: number, w: number, h: number): void;
};

const context = (w: number, h: number): Ctx => createCanvas(w, h).getContext('2d') as unknown as Ctx;

export const maskFromImageData = (data: ArrayLike<number>, width: number, height: number, channel: 'alpha' | 'luma' = 'alpha'): Mask => {
  const alpha = new Float32Array(width * height);
  for (let i = 0; i < width * height; i += 1) {
    const a = data[i * 4 + 3] / 255;
    alpha[i] = channel === 'alpha' ? a : ((0.2126 * data[i * 4] + 0.7152 * data[i * 4 + 1] + 0.0722 * data[i * 4 + 2]) / 255) * a;
  }
  return { width, height, alpha };
};

export type TextMaskOptions = { font?: string; size?: number; weight?: number | string; padding?: number; lineHeight?: number; align?: 'left' | 'center'; rules?: number };

export const maskFromText = (text: string, opts: TextMaskOptions = {}): Mask => {
  const size = opts.size ?? 200;
  const pad = opts.padding ?? Math.round(size * 0.15);
  const font = `${opts.weight ?? 700} ${size}px ${opts.font ?? 'sans-serif'}`;
  const lines = text.split('\n');
  const lead = size * (opts.lineHeight ?? 1.3);
  const probe = context(8, 8);
  probe.font = font;
  const widths = lines.map((l) => probe.measureText(l).width);
  const inner = Math.max(...widths);
  const w = Math.ceil(inner + pad * 2);
  const h = Math.ceil(lead * lines.length + pad * 2);
  const ctx = context(w, h);
  ctx.clearRect(0, 0, w, h);
  ctx.font = font;
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  lines.forEach((l, k) => {
    const x = opts.align === 'center' ? pad + (inner - widths[k]) / 2 : pad;
    ctx.fillText(l, x, pad + lead * (k + 0.5));
    if (opts.rules && k > 0) ctx.fillRect(pad, pad + lead * k - opts.rules / 2, inner, opts.rules);
  });
  return maskFromImageData(ctx.getImageData(0, 0, w, h).data, w, h);
};

export const maskFromImage = (image: unknown, width: number, height: number, channel: 'alpha' | 'luma' = 'alpha'): Mask => {
  const ctx = context(width, height);
  ctx.drawImage(image, 0, 0, width, height);
  return maskFromImageData(ctx.getImageData(0, 0, width, height).data, width, height, channel);
};
