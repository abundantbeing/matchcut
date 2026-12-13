import type { Palette } from '../brand/brand.js';
import type { AnyCanvas } from '../canvas.js';
import { reusableCanvas, type Ctx2D } from '../looks/look.js';
import { clamp01, ease, smoothstep } from '../math/ease.js';
import { css } from '../math/color.js';
import { hash } from '../math/hash.js';
import { chroma, darkFill, drawScaled, glowLayer, jolt, lightFill, litFlash, radialFlash, smear, snapshot, zoomBlur } from './fx.js';

export type Subject = readonly [x: number, y: number, size: number];

export type KineticTransition = {
  kind: string;
  at?: readonly [number, number];
  zoom?: number;
  glow?: number;
  angle?: number;
  edge?: number;
  from?: Subject;
  to?: Subject;
  seed?: number;
  flash?: number;
  pieces?: number;
  blend?: number;
};

export const KINETIC_KINDS = ['smash', 'shockwave', 'shatter', 'warp', 'match', 'glitch', 'burn'] as const;

export type KineticKind = (typeof KINETIC_KINDS)[number];

export const isKinetic = (kind: string): kind is KineticKind => (KINETIC_KINDS as readonly string[]).includes(kind);

type Piece = { pts: [number, number][]; cx: number; cy: number; d: number; h: number };

const meshes = new Map<string, Piece[]>();

const radialMesh = (W: number, H: number, px: number, py: number, spokes: number, rings: number, seed: number): Piece[] => {
  const key = `${W}x${H}:${Math.round(px)}:${Math.round(py)}:${spokes}:${rings}:${seed}`;
  const hit = meshes.get(key);
  if (hit) return hit;
  const reach = Math.hypot(Math.max(px, W - px), Math.max(py, H - py)) * 1.08;
  const turn = hash(seed, 7, 3) * Math.PI * 2;
  const v: [number, number][][] = [];
  for (let k = 0; k <= rings; k += 1) {
    const row: [number, number][] = [];
    for (let i = 0; i < spokes; i += 1) {
      if (k === 0) {
        row.push([px, py]);
        continue;
      }
      const a = turn + ((i + (hash(k, i, seed) - 0.5) * 0.55) / spokes) * Math.PI * 2;
      const r = reach * (k / rings) ** 1.35 * (k === rings ? 1.6 : 1 + (hash(i, k, seed + 1) - 0.5) * 0.3);
      row.push([px + Math.cos(a) * r, py + Math.sin(a) * r]);
    }
    v.push(row);
  }
  const out: Piece[] = [];
  for (let k = 0; k < rings; k += 1) {
    for (let i = 0; i < spokes; i += 1) {
      const j = (i + 1) % spokes;
      const pts: [number, number][] = k === 0 ? [v[0][0], v[1][i], v[1][j]] : [v[k][i], v[k + 1][i], v[k + 1][j], v[k][j]];
      const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
      const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
      out.push({ pts, cx, cy, d: Math.min(1, Math.hypot(cx - px, cy - py) / reach), h: hash(k, i, seed + 9) });
    }
  }
  meshes.set(key, out);
  return out;
};

const polygon = (ctx: Ctx2D, pts: readonly (readonly [number, number])[]): void => {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let n = 1; n < pts.length; n += 1) ctx.lineTo(pts[n][0], pts[n][1]);
  ctx.closePath();
};

const meanLuma = (img: AnyCanvas): number => {
  const probe = reusableCanvas('kin-probe', 12, 7);
  const g = probe.getContext('2d') as Ctx2D;
  g.clearRect(0, 0, 12, 7);
  g.drawImage(img as CanvasImageSource, 0, 0, 12, 7);
  const d = g.getImageData(0, 0, 12, 7).data;
  let s = 0;
  for (let i = 0; i < d.length; i += 4) s += (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
  return s / (d.length / 4);
};

export const headroom = (a: AnyCanvas, b: AnyCanvas): number => clamp01(1.4 - 2 * Math.max(meanLuma(a), meanLuma(b)));

const pulse = (u: number, at: number, width: number): number => Math.exp(-(((u - at) / width) ** 2));

export const kinetic = (ctx: Ctx2D, a: AnyCanvas, b: AnyCanvas, tr: KineticTransition, t: number, pal: Palette, frame: number): void => {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const u = clamp01(t);
  const [ax, ay] = tr.at ?? [0.5, 0.5];
  const px = ax * W;
  const py = ay * H;
  const reach = Math.hypot(Math.max(px, W - px), Math.max(py, H - py));
  const imgA = a as CanvasImageSource;
  const imgB = b as CanvasImageSource;
  const light = css(pal.ink);
  const room = headroom(a, b);
  const flash = (tr.flash ?? 1) * room;
  const seed = tr.seed ?? 3;
  ctx.save();
  ctx.fillStyle = css(pal.bg);
  ctx.fillRect(0, 0, W, H);
  switch (tr.kind as KineticKind) {
    case 'smash': {
      const punch = tr.zoom ?? 0.42;
      if (u < 0.5) {
        const e = (u / 0.5) ** 3;
        const s = 1 + punch * e;
        const layer = reusableCanvas('kin-smash', W, H);
        const g = layer.getContext('2d') as Ctx2D;
        g.fillStyle = css(pal.bg);
        g.fillRect(0, 0, W, H);
        zoomBlur(g, imgA, W, H, px, py, s, 0.22 * e);
        chroma(ctx, layer, (H / 120) * e, tr.angle ?? 0);
      } else {
        const l = (u - 0.5) / 0.5;
        const settle = (1 - l) ** 3;
        const [jx, jy] = jolt(frame, (H / 34) * settle, seed);
        const layer = reusableCanvas('kin-smash', W, H);
        const g = layer.getContext('2d') as Ctx2D;
        g.fillStyle = css(pal.bg);
        g.fillRect(0, 0, W, H);
        g.save();
        g.translate(jx, jy);
        zoomBlur(g, imgB, W, H, px, py, 1 + punch * 0.45 * settle, 0.16 * settle);
        g.restore();
        chroma(ctx, layer, (H / 160) * settle, (tr.angle ?? 0) + Math.PI);
      }
      radialFlash(ctx, light, px, py, reach * 0.55, flash * 0.85 * pulse(u, 0.5, 0.045));
      litFlash(ctx, flash * 0.35 * pulse(u, 0.5, 0.045));
      break;
    }
    case 'shockwave': {
      const k = ease.out(u);
      const r = reach * 1.12 * k;
      const band = H * (0.09 - 0.04 * k);
      const [jx, jy] = jolt(frame, (H / 70) * (1 - u) ** 2, seed);
      ctx.translate(jx, jy);
      zoomBlur(ctx, imgA, W, H, px, py, 1 + 0.03 * u, 0.05 * (1 - u));
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, Math.max(0.01, r), 0, Math.PI * 2);
      ctx.clip();
      zoomBlur(ctx, imgB, W, H, px, py, 1 + 0.22 * (1 - k), 0.12 * (1 - k));
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, Math.max(0.01, r + band * 0.35), 0, Math.PI * 2);
      ctx.arc(px, py, Math.max(0.01, r - band), 0, Math.PI * 2, true);
      ctx.clip();
      const ring = reusableCanvas('kin-ring', W, H);
      const g = ring.getContext('2d') as Ctx2D;
      g.fillStyle = css(pal.bg);
      g.fillRect(0, 0, W, H);
      drawScaled(g, imgB, W, H, 0.9, px, py);
      chroma(ctx, ring, H / 70, Math.atan2(py - H / 2, px - W / 2));
      ctx.restore();
      const edge = (tr.edge ?? Math.max(2, H / 300)) * (1.6 - k);
      const fade = Math.sin(Math.PI * u) * 0.9 + 0.1 * (1 - u);
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (const [w, alpha, color] of [
        [edge * 7, 0.16, pal.accent],
        [edge * 2.6, 0.45, pal.accent],
        [edge * 0.8, 0.95, pal.ink],
      ] as const) {
        ctx.beginPath();
        ctx.arc(px, py, Math.max(0.01, r), 0, Math.PI * 2);
        ctx.lineWidth = w;
        ctx.strokeStyle = css(color, alpha * fade);
        ctx.stroke();
      }
      ctx.restore();
      litFlash(ctx, flash * 0.3 * pulse(u, 0.03, 0.06));
      break;
    }
    case 'shatter': {
      const rings = Math.max(3, Math.round(tr.pieces ?? 6));
      const pieces = radialMesh(W, H, px, py, Math.round(rings * 2.4), rings, seed);
      zoomBlur(ctx, imgB, W, H, px, py, 1 + 0.16 * (1 - ease.out(u)), 0.1 * (1 - u));
      darkFill(ctx, 0.55 * (1 - ease.out(u)));
      const [jx, jy] = jolt(frame, (H / 90) * pulse(u, 0.12, 0.12), seed);
      ctx.translate(jx, jy);
      const order = [...pieces].sort((p, q) => q.d - p.d);
      for (const p of order) {
        const delay = p.d * 0.3;
        const local = clamp01((u - delay) / 0.62);
        const e = ease.in(local) * 0.7 + local * 0.3;
        const alpha = 1 - smoothstep(0.55, 1, local);
        if (alpha <= 0.01) continue;
        const dx = p.cx - px;
        const dy = p.cy - py;
        const len = Math.max(1, Math.hypot(dx, dy));
        const speed = reach * (0.35 + 0.9 * p.h) * e;
        const ox = (dx / len) * speed;
        const oy = (dy / len) * speed + H * 0.5 * local * local;
        const rot = (p.h - 0.5) * 2.6 * e;
        const s = 1 + (1.4 * (1 - p.d) + 0.25) * e;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.cx + ox, p.cy + oy);
        ctx.rotate(rot);
        ctx.scale(s, s);
        ctx.translate(-p.cx, -p.cy);
        polygon(ctx, p.pts);
        ctx.save();
        ctx.clip();
        ctx.drawImage(imgA, 0, 0);
        lightFill(ctx, light, 0.35 * pulse(local, 0.05, 0.1));
        ctx.restore();
        const crack = smoothstep(delay - 0.14, delay, u) * (1 - smoothstep(0.2, 0.7, local));
        if (crack > 0.01) {
          ctx.lineJoin = 'round';
          ctx.globalCompositeOperation = 'screen';
          for (const [w, al, color] of [
            [(H / 260) * 3.2, 0.35, pal.accent],
            [H / 400, 0.95, pal.ink],
          ] as const) {
            polygon(ctx, p.pts);
            ctx.lineWidth = w / s;
            ctx.strokeStyle = css(color, al * crack);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
      litFlash(ctx, flash * 0.28 * pulse(u, 0.02, 0.04));
      break;
    }
    case 'warp': {
      const cross = smoothstep(0.42, 0.58, u);
      if (cross < 1) {
        const e = ease.in(clamp01(u / 0.58));
        zoomBlur(ctx, imgA, W, H, px, py, 1 + (tr.zoom ?? 1.4) * e, 0.9 * e, 14);
      }
      if (cross > 0) {
        const l = clamp01((u - 0.42) / 0.58);
        const k = 1 - ease.out(l);
        ctx.save();
        ctx.globalAlpha = cross;
        zoomBlur(ctx, imgB, W, H, px, py, 1 + 0.55 * k, 0.6 * k, 14);
        ctx.restore();
      }
      const streak = snapshot('kin-warp', ctx);
      glowLayer(ctx, streak, 0.9 * (tr.glow ?? 1) * room * pulse(u, 0.5, 0.2), H / 60, true);
      litFlash(ctx, flash * 0.16 * pulse(u, 0.5, 0.05));
      break;
    }
    case 'match': {
      const from = tr.from ?? [ax, ay, 0.3];
      const to = tr.to ?? from;
      const k = ease.inOut(u);
      const sx = from[0] + (to[0] - from[0]) * k;
      const sy = from[1] + (to[1] - from[1]) * k;
      const still = Math.hypot(to[0] - from[0], to[1] - from[1]) < 0.06 && Math.abs(Math.log(to[2] / from[2])) < 0.25;
      const punch = tr.zoom ?? (still ? 0.16 : 0.1);
      const snap = u < 0.5 ? 1 + punch * 0.35 * ease.in(u / 0.5) : 1 + punch * (1 - ease.expoOut((u - 0.5) / 0.5));
      const size = Math.exp(Math.log(from[2]) + (Math.log(to[2]) - Math.log(from[2])) * k) * snap;
      const speed = Math.hypot(to[0] - from[0], to[1] - from[1]) * 6 * u * (1 - u);
      const ang = Math.atan2((to[1] - from[1]) * H, (to[0] - from[0]) * W);
      const swap = tr.blend ?? 0;
      const mixB = swap <= 0 ? (u >= 0.5 ? 1 : 0) : smoothstep(0.5 - swap, 0.5 + swap, u);
      const place = (img: CanvasImageSource, s: Subject, alpha: number) => {
        if (alpha <= 0.001) return;
        const sc = size / s[2];
        const x = sx * W - s[0] * W * sc;
        const y = sy * H - s[1] * H * sc;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(x, y);
        ctx.scale(sc, sc);
        smear(ctx, img, 0, 0, (Math.cos(ang) * speed * W) / sc, (Math.sin(ang) * speed * H) / sc, 8);
        ctx.restore();
      };
      place(imgA, from, 1);
      place(imgB, to, mixB);
      litFlash(ctx, (tr.flash ?? 0) * room * 0.5 * pulse(u, 0.5, 0.05));
      break;
    }
    case 'glitch': {
      const heat = Math.sin(Math.PI * u);
      const slices = 18;
      const layer = reusableCanvas('kin-glitch', W, H);
      const g = layer.getContext('2d') as Ctx2D;
      g.fillStyle = css(pal.bg);
      g.fillRect(0, 0, W, H);
      const step = Math.floor(frame / 2);
      let y = 0;
      let n = 0;
      while (y < H) {
        const h = H * (0.015 + 0.09 * hash(n, step, seed));
        const pickB = hash(n, step, seed + 1) < u;
        const shift = (hash(n, step, seed + 2) - 0.5) * W * 0.22 * heat * (hash(n, step, seed + 3) < 0.6 ? 1 : 0);
        g.drawImage(pickB ? imgB : imgA, 0, y, W, h, shift, y, W, h);
        y += h;
        n += 1;
        if (n > slices * 4) break;
      }
      g.save();
      g.globalCompositeOperation = 'screen';
      for (let k = 0; k < 5; k += 1) {
        if (hash(k, step, seed + 4) > heat * 0.8) continue;
        g.fillStyle = css(k % 2 ? pal.accent : pal.primary, 0.35 + 0.4 * hash(k, step, seed + 5));
        g.fillRect(hash(k, step, seed + 6) * W * 0.8, hash(k, step, seed + 7) * H, W * (0.05 + 0.3 * hash(k, step, seed + 8)), H * 0.012 + H * 0.03 * hash(k, step, seed + 9));
      }
      g.restore();
      chroma(ctx, layer, (H / 55) * heat, hash(step, 1, seed) * Math.PI);
      break;
    }
    case 'burn': {
      const up = smoothstep(0, 0.5, u);
      const down = 1 - smoothstep(0.5, 1, u);
      const src = u < 0.5 ? a : b;
      ctx.drawImage(src as CanvasImageSource, 0, 0);
      const heat = u < 0.5 ? up : down;
      glowLayer(ctx, src, heat * 1.1 * room, H / 40, true);
      glowLayer(ctx, src, heat * 0.8 * room, H / 14, true);
      glowLayer(ctx, src, heat * 0.5 * room, H / 5, true);
      litFlash(ctx, flash * 0.6 * pulse(u, 0.5, 0.04));
      break;
    }
  }
  ctx.restore();
};
