import { clamp01 } from '../math/ease.js';
import type { Ctx2D } from '../looks/look.js';

export type InkOptions = { width?: number; color?: string; alpha?: number; head?: number };

export const inkPath = (ctx: Ctx2D, points: readonly (readonly [number, number])[], t: number, o: InkOptions = {}): [number, number] | null => {
  if (points.length < 2) return null;
  const seg = points.slice(1).map((p, k) => Math.hypot(p[0] - points[k][0], p[1] - points[k][1]));
  const total = seg.reduce((a, b) => a + b, 0);
  let left = clamp01(t) * total;
  let head: [number, number] = [points[0][0], points[0][1]];
  if (left <= 0) return head;
  ctx.save();
  ctx.globalAlpha = o.alpha ?? 1;
  ctx.strokeStyle = o.color ?? '#000';
  ctx.fillStyle = o.color ?? '#000';
  ctx.lineWidth = o.width ?? 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let k = 0; k < seg.length && left > 0; k += 1) {
    const [x0, y0] = points[k];
    const [x1, y1] = points[k + 1];
    const u = seg[k] > 0 ? Math.min(1, left / seg[k]) : 1;
    head = [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u];
    ctx.lineTo(head[0], head[1]);
    left -= seg[k];
  }
  ctx.stroke();
  if (o.head && t < 1) {
    ctx.beginPath();
    ctx.arc(head[0], head[1], o.head, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  return head;
};
