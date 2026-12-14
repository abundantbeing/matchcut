import type { Palette } from '../brand/brand.js';
import { MAT, type Field, type Label } from '../field/field.js';
import { hash } from '../math/hash.js';
import { css } from '../math/color.js';
import { colorOf, reusableCanvas, type Ctx2D } from '../looks/look.js';

export type PostOptions = {
  bloom?: number;
  bloomRadius?: number;
  vignette?: number;
  grain?: number;
  scanlines?: number;
  flash?: number;
};

export const bloom = (ctx: Ctx2D, width: number, height: number, strength = 0.8, radius = 14): void => {
  if (strength <= 0) return;
  const copy = reusableCanvas('bloom', width, height);
  const g = copy.getContext('2d') as OffscreenCanvasRenderingContext2D;
  g.clearRect(0, 0, width, height);
  g.drawImage(ctx.canvas as CanvasImageSource, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const [r, a] of [
    [radius, 0.55],
    [radius * 3.2, 0.4],
  ] as const) {
    ctx.filter = `blur(${r}px) brightness(1.15)`;
    ctx.globalAlpha = Math.min(1, a * strength);
    ctx.drawImage(copy as CanvasImageSource, 0, 0);
  }
  ctx.restore();
  ctx.filter = 'none';
};

export const vignette = (ctx: Ctx2D, width: number, height: number, amount = 0.5): void => {
  if (amount <= 0) return;
  const g = ctx.createRadialGradient(width / 2, height / 2, height * 0.35, width / 2, height / 2, Math.hypot(width, height) * 0.6);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${Math.min(1, amount)})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
};

export const grain = (ctx: Ctx2D, width: number, height: number, frame: number, amount = 0.06): void => {
  if (amount <= 0) return;
  const size = 256;
  const tile = reusableCanvas('grain', size, size);
  const g = tile.getContext('2d') as OffscreenCanvasRenderingContext2D;
  const img = g.createImageData(size, size);
  for (let i = 0; i < size * size; i += 1) {
    const v = hash(i, frame, 17) * 255;
    img.data[i * 4] = v;
    img.data[i * 4 + 1] = v;
    img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  ctx.save();
  ctx.globalAlpha = amount;
  ctx.globalCompositeOperation = 'overlay';
  for (let y = 0; y < height; y += size) for (let x = 0; x < width; x += size) ctx.drawImage(tile as CanvasImageSource, x, y);
  ctx.restore();
};

export const scanlines = (ctx: Ctx2D, width: number, height: number, amount = 0.12, gap = 3): void => {
  if (amount <= 0) return;
  ctx.save();
  ctx.fillStyle = `rgba(0,0,0,${amount})`;
  for (let y = 0; y < height; y += gap) ctx.fillRect(0, y, width, 1);
  ctx.restore();
};

export const flash = (ctx: Ctx2D, width: number, height: number, amount: number, color = '#ffffff'): void => {
  if (amount <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, amount);
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
};

export type LabelFonts = { mono: string; display: string };

export const fontOf = (l: Label, fonts: LabelFonts | string): string => {
  const family = typeof fonts === 'string' ? fonts : l.font === 'display' ? fonts.display : fonts.mono;
  return `${l.weight} ${l.size}px "${family}"`;
};

export const measureLabel = (ctx: Ctx2D, l: Label, fonts: LabelFonts | string): number => {
  ctx.save();
  ctx.font = fontOf(l, fonts);
  const w = ctx.measureText(l.text).width;
  ctx.restore();
  return w;
};

const drawRevealed = (ctx: Ctx2D, l: Label, palette: Palette): void => {
  const words = l.text.split(' ');
  const space = ctx.measureText(' ').width;
  const widths = words.map((w) => ctx.measureText(w).width);
  const total = widths.reduce((s, w) => s + w, 0) + space * (words.length - 1);
  let x = l.align === 'center' ? l.x - total / 2 : l.align === 'right' ? l.x - total : l.x;
  const top = l.y - l.size * 0.62;
  const box = l.size * 1.24;
  const base = l.alpha;
  ctx.textAlign = 'left';
  words.forEach((w, k) => {
    const p = Math.max(0, Math.min(1, l.reveal?.[k] ?? 1));
    if (p > 0) {
      ctx.save();
      ctx.beginPath();
      if (l.entrance === 'wipe') ctx.rect(x - l.size * 0.1, top + box * (1 - p), widths[k] + l.size * 0.2, box * p);
      else ctx.rect(x - l.size * 0.1, top - l.size * 0.1, widths[k] + l.size * 0.2, box + l.size * 0.2);
      ctx.clip();
      const dy = l.entrance === 'rise' ? (1 - p) * box : l.entrance === 'fade' ? (1 - p) * l.size * 0.08 : 0;
      ctx.globalAlpha = l.entrance === 'fade' ? base * p : base;
      if (l.accents?.includes(k)) ctx.fillStyle = css(colorOf(palette, l.accentMat ?? MAT.accent, 2));
      ctx.fillText(w, x, l.y + dy);
      ctx.restore();
    }
    x += widths[k] + space;
  });
};

export const drawLabels = (ctx: Ctx2D, field: Field, palette: Palette, fonts: LabelFonts | string): void => {
  for (const l of field.labels) {
    ctx.save();
    ctx.globalAlpha = l.alpha;
    ctx.font = fontOf(l, fonts);
    ctx.textAlign = l.align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = css(colorOf(palette, l.mat, 2));
    if (l.reveal || l.accents) drawRevealed(ctx, l, palette);
    else ctx.fillText(l.text, l.x, l.y);
    ctx.restore();
  }
};

export const applyPost = (ctx: Ctx2D, width: number, height: number, frame: number, opts: PostOptions, palette: Palette): void => {
  bloom(ctx, width, height, opts.bloom ?? 0.8, opts.bloomRadius ?? 12);
  if (opts.flash) flash(ctx, width, height, opts.flash, css(palette.ink));
  scanlines(ctx, width, height, opts.scanlines ?? 0);
  vignette(ctx, width, height, opts.vignette ?? 0.45);
  grain(ctx, width, height, frame, opts.grain ?? 0.04);
};
