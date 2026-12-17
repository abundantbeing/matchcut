import { palette as makePalette, type Brand, type Palette } from '../brand/brand.js';
import { createCanvas, type AnyCanvas } from '../canvas.js';
import type { Field, Mask } from '../field/field.js';
import type { Look, LookSpec } from '../looks/index.js';
import { reusableCanvas, type Ctx2D } from '../looks/look.js';
import { clamp01, ease, smoothstep, type Ease } from '../math/ease.js';
import { css } from '../math/color.js';
import { hash } from '../math/hash.js';
import { applyPost, type PostOptions } from '../post/post.js';
import { smearTiled } from './fx.js';
import { isKinetic, kinetic, type Subject } from './kinetic.js';
import { FORMATS } from '../spec/platforms.js';
import { TRANSITION_KINDS, toFrames, type FilmSpec, type TransitionKind } from '../spec/film.js';
import { createStage, renderFrame, type Draw, type Stage } from './stage.js';

export type Shot = {
  id: string;
  frames: number;
  look: LookSpec | Look | ((frame: number) => LookSpec | Look);
  draw: Draw;
  post?: PostOptions | false | ((frame: number) => PostOptions | false);
  overlay?: (ctx: Ctx2D, frame: number) => void;
  underlay?: (ctx: Ctx2D, frame: number) => void;
  brand?: Brand;
  local?: boolean;
};


export type Transition = {
  kind: TransitionKind;
  frames?: number;
  at?: readonly [number, number];
  mask?: Mask;
  angle?: number;
  edge?: number;
  cell?: number;
  zoom?: number;
  curve?: Ease;
  from?: Subject;
  to?: Subject;
  seed?: number;
  flash?: number;
  pieces?: number;
  blend?: number;
  ramp?: number;
  glow?: number;
};

export type EditOptions = {
  width?: number;
  height?: number;
  fps?: number;
  brand?: Brand;
  shots: Shot[];
  transitions?: Record<string, Transition>;
  post?: PostOptions | false | ((frame: number) => PostOptions | false);
};

export type Window = { from: number; to: number; out: Shot; in: Shot; transition: Transition };

export type Cut = { at: number; out: Shot; in: Shot; kind: 'cut' | 'continue' };

export type Edit = {
  width: number;
  height: number;
  fps: number;
  frames: number;
  brand?: Brand;
  look: (frame: number) => LookSpec | Look;
  post: false;
  draw: Draw;
  paint: (ctx: Ctx2D, frame: number) => void;
  raw: (ctx: Ctx2D, frame: number) => void;
  shotAt: (frame: number) => { shot: Shot; index: number; start: number; local: number };
  windowAt: (frame: number) => (Window & { t: number }) | null;
  starts: Record<string, number>;
  windows: Window[];
  cuts: Cut[];
};

export const DEFAULT_FRAMES: Record<TransitionKind, number> = { cut: 0, continue: 0, iris: 16, shape: 22, zoom: 14, glyph: 18, wipe: 14, whip: 8, dissolve: 12, smash: 12, shockwave: 20, shatter: 26, warp: 16, match: 14, glitch: 10, burn: 16 };

export const DEFAULT_RAMP: Partial<Record<TransitionKind, number>> = { smash: 2.4, warp: 2.6, whip: 2, shatter: 1.4, shockwave: 1.3 };

const valueAt = <T>(v: T | ((frame: number) => T), frame: number): T => (typeof v === 'function' ? (v as (f: number) => T)(frame) : v);

const ctx2d = (c: AnyCanvas): Ctx2D => c.getContext('2d') as Ctx2D;

const maskCanvas = new WeakMap<Mask, AnyCanvas>();

const canvasOfMask = (m: Mask): AnyCanvas => {
  const hit = maskCanvas.get(m);
  if (hit) return hit;
  const c = createCanvas(m.width, m.height);
  const g = ctx2d(c);
  const img = g.createImageData(m.width, m.height);
  for (let i = 0; i < m.alpha.length; i += 1) {
    img.data[i * 4] = 255;
    img.data[i * 4 + 1] = 255;
    img.data[i * 4 + 2] = 255;
    img.data[i * 4 + 3] = Math.round(clamp01(m.alpha[i]) * 255);
  }
  g.putImageData(img, 0, 0);
  maskCanvas.set(m, c);
  return c;
};

const glowEdge = (ctx: Ctx2D, pal: Palette, width: number, path: () => void, alpha: number): void => {
  if (width <= 0 || alpha <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.lineCap = 'round';
  for (const [w, a, color] of [
    [width * 4, 0.18, pal.accent],
    [width * 1.6, 0.45, pal.accent],
    [width * 0.5, 0.9, pal.ink],
  ] as const) {
    ctx.beginPath();
    path();
    ctx.lineWidth = w;
    ctx.strokeStyle = css(color, a * alpha);
    ctx.stroke();
  }
  ctx.restore();
};

const SNAP_CURVE: Partial<Record<TransitionKind, Ease>> = { iris: ease.expoInOut, wipe: ease.expoInOut };

const drawAbout = (ctx: Ctx2D, img: CanvasImageSource, px: number, py: number, s: number, W: number, H: number): void => {
  ctx.drawImage(img, px - px * s, py - py * s, W * s, H * s);
};

export const composite = (ctx: Ctx2D, a: AnyCanvas, b: AnyCanvas, tr: Transition, t: number, pal: Palette, frame: number): void => {
  if (isKinetic(tr.kind)) {
    kinetic(ctx, a, b, tr, t, pal, frame);
    return;
  }
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const k = (tr.curve ?? SNAP_CURVE[tr.kind] ?? ease.inOut)(clamp01(t));
  const [ax, ay] = tr.at ?? [0.5, 0.5];
  const px = ax * W;
  const py = ay * H;
  const reach = Math.hypot(Math.max(px, W - px), Math.max(py, H - py));
  const edge = tr.edge ?? Math.max(2, H / (SNAP_CURVE[tr.kind] ? 110 : 360));
  const imgA = a as CanvasImageSource;
  const imgB = b as CanvasImageSource;
  ctx.save();
  switch (tr.kind) {
    case 'cut':
    case 'continue': {
      ctx.drawImage(k < 0.5 ? imgA : imgB, 0, 0);
      break;
    }
    case 'dissolve': {
      ctx.drawImage(imgA, 0, 0);
      ctx.globalAlpha = k;
      ctx.drawImage(imgB, 0, 0);
      break;
    }
    case 'iris': {
      const r = reach * k;
      drawAbout(ctx, imgA, px, py, 1 + 0.08 * k, W, H);
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, Math.max(0.01, r), 0, Math.PI * 2);
      ctx.clip();
      drawAbout(ctx, imgB, px, py, 1.14 - 0.14 * k, W, H);
      ctx.restore();
      glowEdge(ctx, pal, edge, () => ctx.arc(px, py, Math.max(0.01, r), 0, Math.PI * 2), Math.sin(Math.PI * clamp01(t)));
      break;
    }
    case 'wipe': {
      const ang = tr.angle ?? -0.35;
      const dx = Math.cos(ang);
      const dy = Math.sin(ang);
      const span = Math.abs(W * dx) + Math.abs(H * dy);
      const d = -span / 2 + span * k;
      const cx = W / 2 + dx * d;
      const cy = H / 2 + dy * d;
      const L = Math.hypot(W, H);
      ctx.drawImage(imgA, 0, 0);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx - dy * L, cy + dx * L);
      ctx.lineTo(cx - dy * L - dx * L * 2, cy + dx * L - dy * L * 2);
      ctx.lineTo(cx + dy * L - dx * L * 2, cy - dx * L - dy * L * 2);
      ctx.lineTo(cx + dy * L, cy - dx * L);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(imgB, 0, 0);
      ctx.restore();
      glowEdge(ctx, pal, edge, () => {
        ctx.moveTo(cx - dy * L, cy + dx * L);
        ctx.lineTo(cx + dy * L, cy - dx * L);
      }, Math.sin(Math.PI * clamp01(t)));
      break;
    }
    case 'shape': {
      if (!tr.mask) throw new Error('matchcut: a "shape" transition needs a mask (the shape the next shot opens through).');
      const m = canvasOfMask(tr.mask);
      const aspect = tr.mask.width / tr.mask.height;
      const s = Math.exp(Math.log(0.02) + (Math.log(6) - Math.log(0.02)) * k);
      const h = H * s;
      const w = h * aspect;
      const scratch = reusableCanvas('edit-shape', W, H);
      const g = ctx2d(scratch);
      g.clearRect(0, 0, W, H);
      g.globalCompositeOperation = 'source-over';
      g.drawImage(imgB, 0, 0);
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(m as CanvasImageSource, px - w / 2, py - h / 2, w, h);
      if (k > 0.82) {
        g.globalCompositeOperation = 'destination-over';
        g.globalAlpha = (k - 0.82) / 0.18;
        g.drawImage(imgB, 0, 0);
        g.globalAlpha = 1;
      }
      g.globalCompositeOperation = 'source-over';
      const za = 1 + k * (tr.zoom ?? 1.5);
      ctx.drawImage(imgA, px - px * za, py - py * za, W * za, H * za);
      ctx.drawImage(scratch as CanvasImageSource, 0, 0);
      break;
    }
    case 'zoom': {
      const z = tr.zoom ?? 3.2;
      const za = Math.exp(Math.log(z) * k);
      const zb = Math.exp(Math.log(1 / z) * (1 - k));
      ctx.drawImage(imgB, px - px * zb, py - py * zb, W * zb, H * zb);
      ctx.globalAlpha = 1 - ease.in(k);
      ctx.filter = `blur(${(k * H) / 140}px)`;
      ctx.drawImage(imgA, px - px * za, py - py * za, W * za, H * za);
      ctx.filter = 'none';
      break;
    }
    case 'whip': {
      const ang = tr.angle ?? 0;
      const dx = Math.cos(ang) * W;
      const dy = Math.sin(ang) * H;
      const streak = Math.sin(Math.PI * clamp01(t)) * 0.45;
      smearTiled(ctx, imgA, -dx * 0.5 * k, -dy * 0.5 * k, dx * streak, dy * streak, 12);
      const cross = smoothstep(0.38, 0.62, k);
      if (cross > 0) {
        const layer = reusableCanvas('edit-whip', W, H);
        const g = layer.getContext('2d') as Ctx2D;
        g.clearRect(0, 0, W, H);
        smearTiled(g, imgB, dx * 0.5 * (1 - k), dy * 0.5 * (1 - k), dx * streak, dy * streak, 12);
        ctx.save();
        ctx.globalAlpha = cross;
        ctx.drawImage(layer as CanvasImageSource, 0, 0);
        ctx.restore();
      }
      break;
    }
    case 'glyph': {
      const cell = tr.cell ?? Math.max(8, Math.round(H / 36));
      const cols = Math.ceil(W / cell);
      const rows = Math.ceil(H / cell);
      ctx.drawImage(imgA, 0, 0);
      const band = 0.18;
      const glyphs = '#%@*+=-:01<>/\\';
      ctx.font = `${Math.round(cell * 0.9)}px "Space Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const dist = Math.hypot((c + 0.5) * cell - px, (r + 0.5) * cell - py) / reach;
          const order = dist * 0.7 + hash(c, r, 11) * 0.3;
          const front = k * (1 + band) - band;
          if (order < front) {
            ctx.drawImage(imgB, c * cell, r * cell, cell, cell, c * cell, r * cell, cell, cell);
          } else if (order < front + band) {
            const heat = 1 - (order - front) / band;
            ctx.fillStyle = css(pal.bg, 1);
            ctx.fillRect(c * cell, r * cell, cell, cell);
            ctx.fillStyle = css(heat > 0.6 ? pal.ink : pal.accent, 0.35 + heat * 0.65);
            ctx.fillText(glyphs[Math.floor(hash(c, r, frame) * glyphs.length)], (c + 0.5) * cell, (r + 0.5) * cell);
          }
        }
      }
      break;
    }
  }
  ctx.restore();
};

export const edit = (o: EditOptions): Edit => {
  if (!o.shots.length) throw new Error('matchcut: edit() needs at least one shot.');
  const ids = new Set<string>();
  for (const s of o.shots) {
    if (ids.has(s.id)) throw new Error(`matchcut: two shots are called "${s.id}". Give each shot its own id.`);
    ids.add(s.id);
    if (!(s.frames > 0)) throw new Error(`matchcut: shot "${s.id}" needs frames > 0.`);
  }
  const transitions = o.transitions ?? {};
  for (const [id, tr] of Object.entries(transitions)) {
    if (!ids.has(id)) throw new Error(`matchcut: transition after "${id}", but no shot has that id.`);
    if (!TRANSITION_KINDS.includes(tr.kind)) throw new Error(`matchcut: unknown transition "${tr.kind}" after "${id}". Use one of ${TRANSITION_KINDS.join(', ')}.`);
    if (o.shots[o.shots.length - 1].id === id) throw new Error(`matchcut: "${id}" is the last shot, so nothing follows its transition.`);
  }
  const width = o.width ?? 1920;
  const height = o.height ?? 1080;
  const starts: Record<string, number> = {};
  let acc = 0;
  for (const s of o.shots) {
    starts[s.id] = acc;
    acc += s.frames;
  }
  const frames = acc;
  const windows: Window[] = [];
  const cuts: Cut[] = [];
  for (let k = 0; k < o.shots.length - 1; k += 1) {
    const out = o.shots[k];
    const tr = transitions[out.id];
    if (!tr || tr.kind === 'cut' || tr.kind === 'continue') {
      cuts.push({ at: starts[o.shots[k + 1].id], out, in: o.shots[k + 1], kind: tr?.kind === 'continue' ? 'continue' : 'cut' });
      continue;
    }
    const len = Math.max(2, Math.round(tr.frames ?? DEFAULT_FRAMES[tr.kind]));
    const next = o.shots[k + 1];
    const boundary = starts[next.id];
    const half = Math.floor(len / 2);
    const from = Math.max(starts[out.id] + 1, boundary - half);
    const to = Math.min(boundary + next.frames - 1, boundary + (len - half));
    windows.push({ from, to, out, in: next, transition: tr });
  }
  const shotAt = (frame: number) => {
    const f = Math.max(0, Math.min(frames - 1, frame));
    for (let k = o.shots.length - 1; k >= 0; k -= 1) {
      const s = o.shots[k];
      if (f >= starts[s.id]) return { shot: s, index: k, start: starts[s.id], local: f - starts[s.id] };
    }
    return { shot: o.shots[0], index: 0, start: 0, local: f };
  };
  const windowAt = (frame: number) => {
    for (const w of windows) if (frame >= w.from && frame < w.to) return { ...w, t: (frame - w.from) / (w.to - w.from) };
    return null;
  };
  const rampFrames = (w: Window, frame: number): [number, number] => {
    const r = w.transition.ramp ?? DEFAULT_RAMP[w.transition.kind] ?? 1;
    if (r === 1) return [frame, frame];
    const len = w.to - w.from;
    const s = (frame - w.from) / len;
    const rest = 1 - s;
    return [w.from + len * (s + ((r - 1) * s * s * s) / 3), w.to - len * (rest + ((r - 1) * rest * rest * rest) / 3)];
  };
  const pal = makePalette(o.brand);
  const palettes = new Map<Brand, Palette>();
  const paletteOf = (b?: Brand) => {
    if (!b || b === o.brand) return pal;
    let p = palettes.get(b);
    if (!p) {
      p = makePalette(b);
      palettes.set(b, p);
    }
    return p;
  };
  const stages = new Map<string, Stage>();
  const stageFor = (layer: string, look: LookSpec | Look, shot: Shot) => {
    const key = `${layer}:${shot.brand ? shot.id : ''}:${'paint' in look ? look.name : JSON.stringify(look)}`;
    let s = stages.get(key);
    if (!s) {
      s = createStage({ width, height, look, brand: shot.brand ?? o.brand, palette: paletteOf(shot.brand) });
      stages.set(key, s);
    }
    return s;
  };
  const frameIn = (shot: Shot, frame: number) => (shot.local ? frame - starts[shot.id] : frame);
  const paintShot = (ctx: Ctx2D, shot: Shot, frame: number, layer: string) => {
    const at = frameIn(shot, frame);
    const look = valueAt(shot.look, at);
    shot.underlay?.(ctx, at);
    renderFrame(ctx, stageFor(layer, look, shot), at, shot.draw, shot.post === undefined ? {} : valueAt(shot.post, at));
    shot.overlay?.(ctx, at);
  };
  const finish = (ctx: Ctx2D, frame: number) => {
    const post = o.post === undefined ? false : valueAt(o.post, frame);
    if (post !== false) applyPost(ctx, width, height, frame, post, pal);
  };
  const raw = (ctx: Ctx2D, frame: number) => {
    paintShot(ctx, shotAt(frame).shot, frame, 'main');
    finish(ctx, frame);
  };
  const paint = (ctx: Ctx2D, frame: number) => {
    const w = windowAt(frame);
    if (!w) {
      paintShot(ctx, shotAt(frame).shot, frame, 'main');
    } else {
      const a = reusableCanvas('edit-a', width, height);
      const b = reusableCanvas('edit-b', width, height);
      const [fa, fb] = rampFrames(w, frame);
      paintShot(ctx2d(a), w.out, fa, 'a');
      paintShot(ctx2d(b), w.in, fb, 'b');
      composite(ctx, a, b, w.transition, w.t, pal, frame);
    }
    finish(ctx, frame);
  };
  const draw: Draw = (f: Field, frame: number) => {
    const { shot } = shotAt(frame);
    return shot.draw(f, frameIn(shot, frame));
  };
  const look = (frame: number) => {
    const { shot } = shotAt(frame);
    return valueAt(shot.look, frameIn(shot, frame));
  };
  return { width, height, fps: o.fps ?? 30, frames, brand: o.brand, look, post: false, draw, paint, raw, shotAt, windowAt, starts, windows, cuts };
};

export type ShotPlan = Omit<Shot, 'id' | 'frames'> & { out?: Omit<Transition, 'kind'> & { kind?: TransitionKind }; subject?: (frame: number) => Subject };

export type FilmEditOptions = { post?: EditOptions['post']; width?: number; height?: number; plan?: Record<string, Omit<Transition, 'kind'> & { kind?: TransitionKind }> };

export const filmEdit = (spec: FilmSpec, shots: Record<string, ShotPlan>, o: FilmEditOptions = {}): Edit => {
  const beats = [...spec.beats].sort((a, b) => a.start - b.start);
  const missing = beats.filter((b) => !shots[b.id]).map((b) => b.id);
  if (missing.length) throw new Error(`matchcut: no shot for beat${missing.length > 1 ? 's' : ''} ${missing.map((m) => `"${m}"`).join(', ')}. Add ${missing.map((m) => `shots.${m}`).join(', ')}.`);
  const extra = Object.keys(shots).filter((id) => !beats.some((b) => b.id === id));
  if (extra.length) throw new Error(`matchcut: shot${extra.length > 1 ? 's' : ''} ${extra.map((m) => `"${m}"`).join(', ')} match no beat in the film spec.`);
  const format = FORMATS[spec.format];
  const transitions: Record<string, Transition> = {};
  const width = o.width ?? format.width;
  const height = o.height ?? format.height;
  beats.forEach((b, k) => {
    if (k === beats.length - 1) return;
    const plan = { ...o.plan?.[b.id], ...shots[b.id].out };
    const kind = shots[b.id].out?.kind ?? b.out ?? o.plan?.[b.id]?.kind;
    if (!kind) return;
    const next = beats[k + 1];
    const edge = toFrames(spec, next.start);
    const leaving = shots[b.id].subject?.(edge - 1);
    const arriving = shots[next.id].subject?.(edge);
    const tr: Transition = { ...plan, kind };
    if (!tr.at && (leaving || arriving)) tr.at = [(leaving ?? arriving)![0], (leaving ?? arriving)![1]];
    if (!tr.from && leaving) tr.from = leaving;
    if (!tr.to && arriving) tr.to = arriving;
    transitions[b.id] = tr;
  });
  let at = 0;
  const list: Shot[] = beats.map((b) => {
    const end = toFrames(spec, b.start + b.duration);
    const frames = Math.max(1, end - at);
    at = end;
    const { out: _out, subject: _subject, ...rest } = shots[b.id];
    return { id: b.id, frames, ...rest };
  });
  return edit({ width, height, fps: spec.fps, brand: spec.brand, shots: list, transitions, post: o.post });
};
