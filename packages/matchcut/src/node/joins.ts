import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { Edit } from '../render/edit.js';
import { nodeCanvas } from './render.js';

export type JoinReading = {
  from: string;
  to: string;
  kind: string;
  start: number;
  end: number;
  peak: number;
  mean: number;
  around: number;
  verdict: 'strong' | 'soft' | 'flat' | 'washed' | 'seamless' | 'jump';
  washed: number;
  note: string;
};

export const JOIN_FLAT = 0.035;
export const JOIN_SOFT_RATIO = 2.2;
export const JOIN_STANDOUT = 8;
export const JOIN_MATCH_STANDOUT = 4;
export const JOIN_MIN = 0.012;
export const JOIN_WASH = 0.72;
export const JOIN_EMPTY = 0.02;
export const JOIN_WASH_FRAMES = 1;
export const JOIN_WASH_OVER = 0.1;
export const JOIN_BLANK = 0.82;

const THUMB_W = 96;
const THUMB_H = 54;

export type JoinSpan = { from: number; to: number; out: string; in: string; kind: string };

export const joinSpans = (scene: Edit): JoinSpan[] =>
  [
    ...scene.windows.map((w) => ({ from: w.from, to: w.to, out: w.out.id, in: w.in.id, kind: w.transition.kind as string })),
    ...(scene.cuts ?? []).map((c) => ({ from: c.at - 1, to: c.at, out: c.out.id, in: c.in.id, kind: c.kind })),
  ].sort((p, q) => p.from - q.from);

export const joinReport = async (scene: Edit, opts: { pad?: number } = {}): Promise<JoinReading[]> => {
  const napi = await nodeCanvas();
  const big = napi.createCanvas(scene.width, scene.height);
  const ctx = big.getContext('2d');
  const small = napi.createCanvas(THUMB_W, THUMB_H);
  const sctx = small.getContext('2d');
  const pad = opts.pad ?? 8;
  const cache = new Map<number, Float32Array>();
  const luma = (frame: number): Float32Array => {
    const hit = cache.get(frame);
    if (hit) return hit;
    scene.paint(ctx as never, frame);
    sctx.drawImage(big as never, 0, 0, THUMB_W, THUMB_H);
    const d = sctx.getImageData(0, 0, THUMB_W, THUMB_H).data;
    const out = new Float32Array(THUMB_W * THUMB_H);
    for (let i = 0; i < out.length; i += 1) out[i] = (0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]) / 255;
    cache.set(frame, out);
    return out;
  };
  const diff = (a: number, b: number): number => {
    const x = luma(a);
    const y = luma(b);
    let s = 0;
    for (let i = 0; i < x.length; i += 1) s += Math.abs(x[i] - y[i]);
    return s / x.length;
  };
  const bright = (frame: number): number => {
    const x = luma(frame);
    let s = 0;
    for (let i = 0; i < x.length; i += 1) s += x[i];
    return s / x.length;
  };
  const spread = (frame: number): number => {
    const x = luma(frame);
    const m = bright(frame);
    let s = 0;
    for (let i = 0; i < x.length; i += 1) s += (x[i] - m) ** 2;
    return Math.sqrt(s / x.length);
  };
  const median = (v: number[]): number => {
    const s = [...v].sort((p, q) => p - q);
    return s.length ? s[Math.floor(s.length / 2)] : 0;
  };
  return joinSpans(scene).map((w) => {
    const inside: number[] = [];
    for (let f = w.from; f < Math.min(scene.frames - 1, w.to + Math.floor(pad / 2)); f += 1) inside.push(diff(f, f + 1));
    const around: number[] = [];
    for (let f = Math.max(0, w.from - pad); f < w.from; f += 1) around.push(diff(f, f + 1));
    for (let f = w.to + pad; f < Math.min(scene.frames - 1, w.to + pad * 2); f += 1) around.push(diff(f, f + 1));
    const peak = Math.max(...inside);
    const mean = inside.reduce((s, x) => s + x, 0) / inside.length;
    const base = median(around);
    let washed = 0;
    const own = Math.max(bright(Math.max(0, w.from - 1)), bright(Math.min(scene.frames - 1, w.to + pad)));
    for (let f = w.from; f <= w.to; f += 1) if (bright(f) > JOIN_WASH && bright(f) > own + JOIN_WASH_OVER) washed += 1;
    let blank = 0;
    for (let f = w.from; f <= w.to; f += 1) if (bright(f) > JOIN_BLANK && bright(f) > own + JOIN_WASH_OVER) blank += 1;
    let verdict: JoinReading['verdict'] = 'strong';
    let note = 'the join is the most active moment around it';
    if (w.kind === 'continue') {
      const jump = peak > JOIN_FLAT && peak > Math.max(base, JOIN_MIN) * JOIN_SOFT_RATIO;
      verdict = jump ? 'jump' : 'seamless';
      note = jump ? 'this is meant to be one unbroken take, but the picture jumps here: end the first shot on the camera and subject the next one starts from' : 'one unbroken take: the camera carries on with no jump';
      return { from: w.out, to: w.in, kind: w.kind, start: w.from, end: w.to, peak, mean, around: base, verdict, washed, note };
    }
    if (blank > 0) {
      verdict = 'washed';
      note = 'a frame goes almost fully white, so the picture disappears instead of landing an impact; light the flash from the subject so the frame keeps its edges';
    } else if (washed > JOIN_WASH_FRAMES) {
      verdict = 'washed';
      note = `${washed} frames are nearly white, so the join reads as a blown-out flash instead of an impact; keep a flash to one frame`;
    } else if (peak < JOIN_FLAT && (peak < JOIN_MIN || peak < base * (w.kind === 'match' ? JOIN_MATCH_STANDOUT : JOIN_STANDOUT))) {
      verdict = 'flat';
      note = 'almost nothing changes from frame to frame across this join';
    } else if (peak < base * JOIN_SOFT_RATIO) {
      verdict = 'soft';
      note = 'the join moves no more than the shots on either side of it, so it reads as a fade rather than an event';
    }
    if (verdict !== 'strong' && verdict !== 'washed' && spread(w.to) < JOIN_EMPTY) note += '; the next shot is nearly empty where the join reveals it, so put its subject on screen from its first frame';
    return { from: w.out, to: w.in, kind: w.kind, start: w.from, end: w.to, peak, mean, around: base, verdict, washed, note };
  });
};

export const joinSheet = async (scene: Edit, out: string, opts: { columns?: number; width?: number } = {}): Promise<string> => {
  const napi = await nodeCanvas();
  const cols = opts.columns ?? 7;
  const tw = opts.width ?? 320;
  const th = Math.round((tw * scene.height) / scene.width);
  const label = 22;
  const spans = joinSpans(scene);
  const rows = spans.length;
  const sheet = napi.createCanvas(tw * cols, Math.max(1, rows) * (th + label));
  const sctx = sheet.getContext('2d');
  sctx.fillStyle = '#000';
  sctx.fillRect(0, 0, sheet.width, sheet.height);
  const big = napi.createCanvas(scene.width, scene.height);
  const ctx = big.getContext('2d');
  spans.forEach((w, row) => {
    const y = row * (th + label);
    sctx.fillStyle = '#ffffff';
    sctx.font = '15px "Space Mono"';
    sctx.fillText(`${w.out} -> ${w.in}  ${w.kind}  frames ${w.from}-${w.to}`, 6, y + 16);
    for (let k = 0; k < cols; k += 1) {
      const frame = Math.round(w.from - 2 + (k / (cols - 1)) * (w.to - w.from + 3));
      scene.paint(ctx as never, frame);
      sctx.drawImage(big as never, k * tw, y + label, tw, th);
    }
  });
  mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  writeFileSync(out, sheet.toBuffer('image/png'));
  return out;
};
