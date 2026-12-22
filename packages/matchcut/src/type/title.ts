import type { Ctx2D } from '../looks/look.js';
import { clamp01, ease, type Ease } from '../math/ease.js';
import { splitGraphemes } from './text.js';

export type TitleEntrance = 'focus' | 'rise' | 'track' | 'fade';

export type TitleOptions = {
  x: number;
  y: number;
  size: number;
  font: string;
  at: number;
  weight?: number | string;
  style?: 'normal' | 'italic';
  color?: string;
  align?: 'left' | 'center' | 'right';
  tracking?: number;
  frames?: number;
  stagger?: number;
  until?: number;
  out?: number;
  entrance?: TitleEntrance;
  blur?: number;
  spread?: number;
  alpha?: number;
  curve?: Ease;
};

export type TitleLayout = { x: number; width: number; glyphs: { text: string; x: number; width: number }[] };

const fontOf = (o: TitleOptions): string => `${o.style === 'italic' ? 'italic ' : ''}${o.weight ?? 400} ${o.size}px "${o.font}"`;

export const titleLayout = (ctx: Ctx2D, value: string, o: TitleOptions): TitleLayout => {
  ctx.font = fontOf(o);
  const track = (o.tracking ?? 0) * o.size;
  const parts = splitGraphemes(value);
  const widths = parts.map((g) => ctx.measureText(g).width);
  const width = widths.reduce((a, b) => a + b, 0) + track * Math.max(0, parts.length - 1);
  const align = o.align ?? 'left';
  const x = align === 'center' ? o.x - width / 2 : align === 'right' ? o.x - width : o.x;
  let cursor = x;
  const glyphs = parts.map((text, k) => {
    const g = { text, x: cursor, width: widths[k] };
    cursor += widths[k] + track;
    return g;
  });
  return { x, width, glyphs };
};

export const title = (ctx: Ctx2D, frame: number, value: string, o: TitleOptions): void => {
  const layout = titleLayout(ctx, value, o);
  const n = layout.glyphs.length;
  if (!n) return;
  const entrance = o.entrance ?? 'focus';
  const frames = Math.max(1, o.frames ?? 24);
  const stagger = o.stagger ?? 1.5;
  const curve = o.curve ?? ease.out;
  const leave = o.until === undefined ? 0 : clamp01((frame - o.until) / Math.max(1, o.out ?? 12));
  if (frame < o.at || leave >= 1) return;
  const middle = (n - 1) / 2;
  const whole = curve((frame - o.at) / (frames + stagger * (entrance === 'focus' ? middle : n - 1)));
  const center = layout.x + layout.width / 2;
  const blur = o.blur ?? o.size * 0.14;
  const spread = o.spread ?? (entrance === 'focus' ? 0.18 : entrance === 'track' ? 0.35 : 0);
  ctx.save();
  ctx.font = fontOf(o);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = o.color ?? '#ffffff';
  layout.glyphs.forEach((g, k) => {
    const order = entrance === 'focus' ? Math.abs(k - middle) : k;
    const e = curve((frame - o.at - stagger * order) / frames);
    const alpha = e * (1 - leave) * (o.alpha ?? 1);
    if (alpha <= 0.002) return;
    const grow = 1 + spread * (1 - whole) + spread * 0.5 * leave;
    const gx = center + (g.x + g.width / 2 - center) * grow - g.width / 2;
    let gy = o.y;
    const soft = entrance === 'focus' || entrance === 'track' ? blur * ((1 - e) + leave) : blur * leave;
    ctx.globalAlpha = alpha;
    ctx.filter = soft > 0.25 ? `blur(${soft.toFixed(2)}px)` : 'none';
    if (entrance === 'rise') {
      gy += o.size * 0.9 * (1 - e);
      ctx.save();
      ctx.beginPath();
      ctx.rect(gx - o.size, o.y - o.size * 1.2, g.width + o.size * 2, o.size * 1.5);
      ctx.clip();
      ctx.fillText(g.text, gx, gy);
      ctx.restore();
    } else {
      ctx.fillText(g.text, gx, gy);
    }
  });
  ctx.restore();
};
