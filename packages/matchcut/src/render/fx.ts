import type { AnyCanvas } from '../canvas.js';
import { reusableCanvas, type Ctx2D } from '../looks/look.js';
import { hash } from '../math/hash.js';

const ctx2d = (c: AnyCanvas): Ctx2D => c.getContext('2d') as Ctx2D;

export const drawScaled = (ctx: Ctx2D, img: CanvasImageSource, W: number, H: number, s: number, px: number, py: number, dx = 0, dy = 0): void => {
  ctx.drawImage(img, px - px * s + dx, py - py * s + dy, W * s, H * s);
};

export const zoomBlur = (ctx: Ctx2D, img: CanvasImageSource, W: number, H: number, px: number, py: number, scale: number, amount: number, steps = 10): void => {
  if (amount <= 0.002) {
    drawScaled(ctx, img, W, H, scale, px, py);
    return;
  }
  ctx.save();
  for (let i = 0; i < steps; i += 1) {
    ctx.globalAlpha = 1 / (i + 1);
    drawScaled(ctx, img, W, H, scale * (1 + (amount * i) / (steps - 1)), px, py);
  }
  ctx.restore();
};

export const smear = (ctx: Ctx2D, img: CanvasImageSource, x: number, y: number, dx: number, dy: number, steps = 10): void => {
  if (Math.hypot(dx, dy) < 1) {
    ctx.drawImage(img, x, y);
    return;
  }
  ctx.save();
  for (let i = 0; i < steps; i += 1) {
    ctx.globalAlpha = 1 / (i + 1);
    const k = i / (steps - 1) - 0.5;
    ctx.drawImage(img, x + dx * k, y + dy * k);
  }
  ctx.restore();
};

export const smearTiled = (ctx: Ctx2D, img: CanvasImageSource, x: number, y: number, dx: number, dy: number, steps = 10): void => {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const wrap = (v: number, n: number): number => ((v % n) + n) % n;
  const tiles = reusableCanvas('fx-smear-tiles', W, H);
  const g = tiles.getContext('2d') as Ctx2D;
  g.clearRect(0, 0, W, H);
  const ox = wrap(x, W);
  const oy = wrap(y, H);
  for (const tx of [ox - W, ox]) for (const ty of [oy - H, oy]) g.drawImage(img, tx, ty);
  const n = Math.hypot(dx, dy) < 1 ? 1 : steps;
  ctx.save();
  for (let i = 0; i < n; i += 1) {
    ctx.globalAlpha = 1 / (i + 1);
    const k = n === 1 ? 0 : i / (n - 1) - 0.5;
    const sx = wrap(dx * k, W);
    const sy = wrap(dy * k, H);
    for (const tx of [sx - W, sx]) for (const ty of [sy - H, sy]) ctx.drawImage(tiles as CanvasImageSource, tx, ty);
  }
  ctx.restore();
};

const channel = (key: string, src: AnyCanvas, color: string): AnyCanvas => {
  const c = reusableCanvas(key, src.width, src.height);
  const g = ctx2d(c);
  g.save();
  g.globalCompositeOperation = 'copy';
  g.drawImage(src as CanvasImageSource, 0, 0);
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  g.restore();
  return c;
};

export const chroma = (ctx: Ctx2D, src: AnyCanvas, amount: number, angle = 0): void => {
  if (amount < 0.75) {
    ctx.drawImage(src as CanvasImageSource, 0, 0);
    return;
  }
  const red = channel('fx-red', src, 'rgb(255,0,0)');
  const rest = channel('fx-rest', src, 'rgb(0,255,255)');
  const dx = Math.cos(angle) * amount;
  const dy = Math.sin(angle) * amount;
  ctx.save();
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, src.width, src.height);
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(red as CanvasImageSource, dx, dy);
  ctx.drawImage(rest as CanvasImageSource, -dx, -dy);
  ctx.restore();
};

export const snapshot = (key: string, ctx: Ctx2D): AnyCanvas => {
  const c = reusableCanvas(key, ctx.canvas.width, ctx.canvas.height);
  const g = ctx2d(c);
  g.save();
  g.globalCompositeOperation = 'copy';
  g.drawImage(ctx.canvas as CanvasImageSource, 0, 0);
  g.restore();
  return c;
};

export const lightFill = (ctx: Ctx2D, color: string, amount: number): void => {
  if (amount <= 0.003) return;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = Math.min(1, amount);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
};

export const radialFlash = (ctx: Ctx2D, color: string, x: number, y: number, radius: number, amount: number): void => {
  if (amount <= 0.003 || radius <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = Math.min(1, amount);
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(0.35, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
};

export const litFlash = (ctx: Ctx2D, amount: number): void => {
  if (amount <= 0.003) return;
  const lit = snapshot('fx-lit-flash', ctx);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = Math.min(1, amount * 1.6);
  ctx.filter = 'contrast(3)';
  ctx.drawImage(lit as CanvasImageSource, 0, 0);
  ctx.globalAlpha = Math.min(1, amount * 1.4);
  ctx.filter = `contrast(3) blur(${Math.max(1, ctx.canvas.height / 30)}px)`;
  ctx.drawImage(lit as CanvasImageSource, 0, 0);
  ctx.restore();
  ctx.filter = 'none';
};

export const darkFill = (ctx: Ctx2D, amount: number): void => {
  if (amount <= 0.003) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, amount);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
};

export const glowLayer = (ctx: Ctx2D, src: AnyCanvas, amount: number, radius: number, litOnly = false): void => {
  if (amount <= 0.01) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = Math.min(1, amount);
  ctx.filter = `${litOnly ? 'contrast(3) ' : ''}blur(${Math.max(1, radius)}px)`;
  ctx.drawImage(src as CanvasImageSource, 0, 0);
  ctx.restore();
  ctx.filter = 'none';
};

export const jolt = (frame: number, strength: number, salt = 0): readonly [number, number, number] => [
  (hash(Math.floor(frame), 1, 733 + salt) - 0.5) * 2 * strength,
  (hash(Math.floor(frame), 2, 733 + salt) - 0.5) * 2 * strength,
  (hash(Math.floor(frame), 3, 733 + salt) - 0.5) * 0.02 * strength,
];
