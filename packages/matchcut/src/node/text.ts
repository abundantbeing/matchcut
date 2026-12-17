import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { paintingTexture } from '../canvas.js';
import { createStage, renderFrame } from '../render/stage.js';
import { TYPE_RATIOS } from '../ui/ui.js';
import { nodeCanvas, type CopyProof, type SceneModule } from './render.js';

export type TextBox = { text: string; font: string; size: number; scale: number; x0: number; y0: number; x1: number; y1: number; alpha: number };

export type TextFinding = {
  kind: 'overlap' | 'off-frame' | 'small' | 'copy';
  level: 'error' | 'warn';
  from: number;
  to: number;
  texts: string[];
  note: string;
};

export type TextReport = { frames: number[]; findings: TextFinding[]; boxes: Map<number, TextBox[]> };

export type TextAuditOptions = { every?: number; from?: number; to?: number; hold?: number };

export const TEXT_MIN_ALPHA = 0.35;
export const TEXT_OVERLAP_SHARE = 0.1;
export const TEXT_HOLD_SECONDS = 0.5;

type Ink = { height: number; tracking?: number; clipped: boolean; squeezed: boolean };

type Rect = { x0: number; y0: number; x1: number; y1: number };
type Matrix = { a: number; b: number; c: number; d: number; e: number; f: number };
type Probe = Record<string, unknown> & {
  font: string;
  globalAlpha: number;
  globalCompositeOperation: string;
  fillStyle: unknown;
  getTransform(): Matrix;
  measureText(t: string): { width?: number; actualBoundingBoxLeft: number; actualBoundingBoxRight: number; actualBoundingBoxAscent: number; actualBoundingBoxDescent: number };
};

const EVERYWHERE: Rect = { x0: -Infinity, y0: -Infinity, x1: Infinity, y1: Infinity };

const intersect = (p: Rect, q: Rect): Rect => ({ x0: Math.max(p.x0, q.x0), y0: Math.max(p.y0, q.y0), x1: Math.min(p.x1, q.x1), y1: Math.min(p.y1, q.y1) });
const area = (r: Rect): number => Math.max(0, r.x1 - r.x0) * Math.max(0, r.y1 - r.y0);

const through = (m: Matrix, points: [number, number][]): Rect => {
  const xs = points.map(([x, y]) => m.a * x + m.c * y + m.e);
  const ys = points.map(([x, y]) => m.b * x + m.d * y + m.f);
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
};

const alphaOf = (style: unknown): number => {
  if (typeof style !== 'string') return 1;
  const rgba = style.match(/rgba?\(([^)]+)\)/);
  if (rgba) {
    const parts = rgba[1].split(',').map((s) => Number(s.trim().replace('%', '')));
    return parts.length > 3 ? parts[3] : 1;
  }
  const hex = style.match(/^#([0-9a-f]{8})$/i);
  return hex ? parseInt(hex[1].slice(6), 16) / 255 : 1;
};

const sizeOf = (font: string): number => Number(font.match(/([\d.]+)px/)?.[1] ?? 10);

const trackingEm = (ctx: Probe): number | undefined => {
  const match = String(ctx.letterSpacing).match(/^(-?(?:\d+\.?\d*|\.\d+))(px|em)$/);
  return match ? Number(match[1]) / (match[2] === 'px' ? sizeOf(ctx.font) : 1) : undefined;
};

const observeText = (ctx: Probe, ink?: WeakMap<TextBox, Ink>): { boxes: TextBox[]; reset(): void } => {
  const boxes: TextBox[] = [];
  let clip = EVERYWHERE;
  const stack: Rect[] = [];
  let path: Rect | null = null;
  const grow = (r: Rect) => {
    path = path ? { x0: Math.min(path.x0, r.x0), y0: Math.min(path.y0, r.y0), x1: Math.max(path.x1, r.x1), y1: Math.max(path.y1, r.y1) } : r;
  };
  const wrap = (name: string, before: (...a: number[]) => void) => {
    const original = ctx[name] as (...a: unknown[]) => unknown;
    if (typeof original !== 'function') return;
    ctx[name] = function (this: unknown, ...a: unknown[]) {
      before(...(a as number[]));
      return original.apply(this, a);
    };
  };
  const point = (x: number, y: number) => grow(through(ctx.getTransform(), [[x, y]]));
  wrap('save', () => stack.push(clip));
  wrap('restore', () => {
    clip = stack.pop() ?? EVERYWHERE;
  });
  wrap('beginPath', () => {
    path = null;
  });
  wrap('moveTo', point);
  wrap('lineTo', point);
  wrap('arcTo', (x1, y1, x2, y2) => {
    point(x1, y1);
    point(x2, y2);
  });
  wrap('quadraticCurveTo', (cx, cy, x, y) => {
    point(cx, cy);
    point(x, y);
  });
  wrap('bezierCurveTo', (a, b, c, d, x, y) => {
    point(a, b);
    point(c, d);
    point(x, y);
  });
  wrap('arc', (x, y, r) => grow(through(ctx.getTransform(), [[x - r, y - r], [x + r, y + r], [x - r, y + r], [x + r, y - r]])));
  wrap('ellipse', (x, y, rx, ry) => grow(through(ctx.getTransform(), [[x - rx, y - ry], [x + rx, y + ry], [x - rx, y + ry], [x + rx, y - ry]])));
  const box = (x: number, y: number, w: number, h: number) => grow(through(ctx.getTransform(), [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]));
  wrap('rect', box);
  wrap('roundRect', box);
  wrap('clip', () => {
    if (path) clip = intersect(clip, path);
  });
  const opaque = () =>
    !paintingTexture() && typeof ctx.fillStyle === 'string' && ctx.globalCompositeOperation === 'source-over' && ctx.globalAlpha * alphaOf(ctx.fillStyle) > 0.92;
  const cover = (region: Rect) => {
    const shown = intersect(region, clip);
    for (let k = boxes.length - 1; k >= 0; k -= 1) if (area(intersect(boxes[k], shown)) > 0.6 * area(boxes[k])) boxes.splice(k, 1);
  };
  wrap('fill', () => {
    if (path && opaque()) cover(path);
  });
  wrap('fillRect', (x, y, w, h) => {
    if (opaque()) cover(through(ctx.getTransform(), [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]));
  });
  const record = (text: unknown, x: number, y: number, maxWidth: unknown) => {
    if (paintingTexture() || typeof text !== 'string' || !text.trim()) return;
    const alpha = ctx.globalAlpha * alphaOf(ctx.fillStyle);
    if (alpha < TEXT_MIN_ALPHA) return;
    const m = ctx.measureText(text);
    const t = ctx.getTransform();
    const full = through(t, [
      [x - m.actualBoundingBoxLeft, y - m.actualBoundingBoxAscent],
      [x + m.actualBoundingBoxRight, y - m.actualBoundingBoxAscent],
      [x - m.actualBoundingBoxLeft, y + m.actualBoundingBoxDescent],
      [x + m.actualBoundingBoxRight, y + m.actualBoundingBoxDescent],
    ]);
    const seen = intersect(full, clip);
    if (area(seen) < 0.5 * area(full)) return;
    const determinant = Math.abs(t.a * t.d - t.b * t.c);
    const scale = Math.sqrt(determinant);
    const line = { text, font: ctx.font, size: sizeOf(ctx.font) * scale, scale, ...seen, alpha };
    boxes.push(line);
    if (ink) ink.set(line, {
      height: (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) * determinant / Math.hypot(t.a, t.b),
      tracking: trackingEm(ctx),
      clipped: area(seen) < area(full),
      squeezed: typeof maxWidth === 'number' && (m.width === undefined || maxWidth < m.width),
    });
  };
  const fill = ctx.fillText as (...a: unknown[]) => unknown;
  ctx.fillText = function (this: unknown, ...a: unknown[]) {
    record(a[0], a[1] as number, a[2] as number, a[3]);
    return fill.apply(this, a);
  };
  return {
    boxes,
    reset() {
      boxes.length = 0;
      clip = EVERYWHERE;
      stack.length = 0;
      path = null;
    },
  };
};

export const probeText = (ctx: Probe) => observeText(ctx);

const sameLine = (p: TextBox, q: TextBox): boolean => {
  const h = Math.min(p.y1 - p.y0, q.y1 - q.y0);
  const shared = Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0);
  return p.font === q.font && shared > 0.6 * h && q.x0 - p.x1 < 0.7 * q.size && q.x0 - p.x1 > -0.5 * q.size;
};

export const textRuns = (boxes: readonly TextBox[]): TextBox[] => {
  const runs: TextBox[] = [];
  for (const b of boxes) {
    const twin = runs.find((r) => r.text === b.text && area(intersect(r, b)) > 0.6 * Math.max(area(r), area(b)));
    if (twin) {
      twin.alpha = Math.max(twin.alpha, b.alpha);
      continue;
    }
    const last = runs[runs.length - 1];
    if (last && sameLine(last, b)) {
      runs[runs.length - 1] = {
        ...last,
        text: `${last.text}${b.x0 - last.x1 > 0.15 * b.size ? ' ' : ''}${b.text}`,
        x0: Math.min(last.x0, b.x0),
        y0: Math.min(last.y0, b.y0),
        x1: Math.max(last.x1, b.x1),
        y1: Math.max(last.y1, b.y1),
        alpha: Math.max(last.alpha, b.alpha),
      };
    } else runs.push({ ...b });
  }
  return runs;
};

type Hit = { kind: TextFinding['kind']; key: string; texts: string[]; frame: number; note: string };

export const textHits = (runs: readonly TextBox[], frame: number, width: number, height: number): Hit[] => {
  const hits: Hit[] = [];
  for (let i = 0; i < runs.length; i += 1) {
    for (let j = i + 1; j < runs.length; j += 1) {
      const p = runs[i];
      const q = runs[j];
      const shared = intersect(p, q);
      const small = Math.min(area(p), area(q));
      const tall = Math.min(p.y1 - p.y0, q.y1 - q.y0);
      if (area(shared) > TEXT_OVERLAP_SHARE * small && shared.y1 - shared.y0 > 0.3 * tall) {
        const texts = [p.text, q.text].sort();
        hits.push({ kind: 'overlap', key: `overlap:${texts.join('|')}`, texts, frame, note: `"${p.text}" and "${q.text}" share ${Math.round((100 * area(shared)) / small)}% of the smaller line` });
      }
    }
  }
  for (const r of runs) {
    const over = Math.max(-r.x0, r.x1 - width, -r.y0, r.y1 - height);
    if (over > 0.1 * r.size && r.size >= TYPE_RATIOS.body * height && Math.abs(r.scale - 1) < 0.05) hits.push({ kind: 'off-frame', key: `off:${r.text}`, texts: [r.text], frame, note: `"${r.text}" runs ${Math.round(over)} px off the frame` });
    const floor = TYPE_RATIOS.small * height;
    if (r.size < floor && r.alpha > 0.6 && r.text.length > 2)
      hits.push({ kind: 'small', key: `small:${r.text}`, texts: [r.text], frame, note: `"${r.text}" is ${Math.round(r.size)} px, under ${Math.round(floor)} px (${Math.round((r.size * 390) / width)} pt on a phone held upright)` });
  }
  return hits;
};

const smallSummary = (hits: readonly Hit[]): TextFinding[] => {
  const small = hits.filter((h) => h.kind === 'small');
  if (!small.length) return [];
  const lines = [...new Set(small.map((h) => h.texts[0]))];
  const frames = small.map((h) => h.frame);
  return [{ kind: 'small', level: 'warn', from: Math.min(...frames), to: Math.max(...frames), texts: lines, note: `${lines.length} line${lines.length === 1 ? ' is' : 's are'} under small size, such as ${lines.slice(0, 3).map((t) => `"${t}"`).join(', ')}: fine as interface texture, too small for copy` }];
};

export const groupHits = (hits: readonly Hit[], every: number, holdFrames: number): TextFinding[] => {
  const byKey = new Map<string, Hit[]>();
  for (const h of hits) if (h.kind !== 'small') byKey.set(h.key, [...(byKey.get(h.key) ?? []), h]);
  const findings: TextFinding[] = [...smallSummary(hits)];
  for (const list of byKey.values()) {
    const frames = list.map((h) => h.frame).sort((a, b) => a - b);
    let start = frames[0];
    let prev = frames[0];
    const close = (end: number) => {
      const held = end - start + every >= holdFrames;
      const first = list.find((h) => h.frame === start) ?? list[0];
      const level = held ? 'error' : 'warn';
      findings.push({ kind: first.kind, level, from: start, to: end, texts: first.texts, note: first.note });
    };
    for (const f of frames.slice(1)) {
      if (f - prev > every) {
        close(prev);
        start = f;
      }
      prev = f;
    }
    close(prev);
  }
  return findings.sort((p, q) => (p.level === q.level ? p.from - q.from : p.level === 'error' ? -1 : 1));
};

const verifyCopy = (p: CopyProof, boxes: TextBox[], ink: WeakMap<TextBox, Ink>, width: number, height: number): TextFinding[] => {
  const fail = (note: string): TextFinding[] => [{ kind: 'copy', level: 'error', from: p.frame, to: p.frame, texts: [p.text], note: `"${p.text}": ${note}` }];
  const matches = boxes.filter((b) => b.text === p.text);
  if (matches.length !== 1) return fail(`expected one measurable fillText call on the final canvas, found ${matches.length}. Check the frame by eye.`);
  const box = matches[0];
  const m = ink.get(box);
  if (!m || m.squeezed) return fail('cannot verify compressed type. Draw the line at its final size.');
  const safe = p.safe ?? { x: 0, y: 0, w: width, h: height };
  const scaled = m.height * p.previewWidth / width;
  const issues: string[] = [];
  if (m.clipped || box.x0 < safe.x || box.y0 < safe.y || box.x1 > safe.x + safe.w || box.y1 > safe.y + safe.h) issues.push('ink clipped or outside the safe area');
  if (!(scaled >= p.minInkHeight)) issues.push(`${scaled.toFixed(2)} px ink at ${p.previewWidth} px wide, need ${p.minInkHeight} px`);
  if (p.minTrackingEm !== undefined && (m.tracking === undefined || m.tracking + 1e-9 < p.minTrackingEm))
    issues.push(`tracking ${m.tracking === undefined ? 'unknown' : m.tracking.toFixed(3) + ' em'}, need at least ${p.minTrackingEm} em`);
  return issues.length ? fail(issues.join('; ')) : [];
};

type Auditable = SceneModule & { windowAt?: (frame: number) => unknown; overlay?: (ctx: CanvasRenderingContext2D, frame: number) => void };

export const textAudit = async (scene: Auditable, o: TextAuditOptions = {}): Promise<TextReport> => {
  const napi = await nodeCanvas();
  for (const f of scene.fonts ?? []) napi.GlobalFonts.registerFromPath(f.path, f.family);
  const width = scene.width ?? 1920;
  const height = scene.height ?? 1080;
  const fps = scene.fps ?? 30;
  const every = Math.max(1, Math.round(o.every ?? 4));
  const canvas = napi.createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const proofs = scene.copyProof === undefined ? [] : scene.copyProof;
  if (!Array.isArray(proofs)) throw new Error('matchcut: copyProof must be an array.');
  const ink = new WeakMap<TextBox, Ink>();
  const probe = observeText(ctx as unknown as Probe, proofs.length ? ink : undefined);
  const errors: TextFinding[] = [];
  const frames: number[] = [];
  const boxes = new Map<number, TextBox[]>();
  const hits: Hit[] = [];
  const from = o.from ?? 0;
  const to = Math.min(o.to ?? scene.frames, scene.frames);
  const samples = new Set<number>();
  for (let frame = from; frame < to; frame += every) if (!scene.windowAt?.(frame)) samples.add(frame);
  const atFrame = new Map<number, CopyProof[]>();
  for (const p of proofs) {
    if (!p) throw new Error('matchcut: expected a copyProof entry.');
    const b = p.safe ?? { x: 0, y: 0, w: width, h: height };
    if (!Number.isInteger(p.frame) || p.frame < 0 || p.frame >= scene.frames || typeof p.text !== 'string' || !p.text.trim() ||
        ![p.previewWidth, p.minInkHeight, b.w, b.h].every((v) => Number.isFinite(v) && v > 0) ||
        !(Number.isFinite(b.x) && Number.isFinite(b.y) && b.x >= 0 && b.y >= 0 && b.x + b.w <= width && b.y + b.h <= height) ||
        (p.minTrackingEm !== undefined && !Number.isFinite(p.minTrackingEm)))
      throw new Error('matchcut: copyProof needs a frame in the film, text, positive previewWidth and minInkHeight, finite tracking and a safe area inside the frame.');
    if (p.frame >= from && p.frame < to) atFrame.set(p.frame, [...(atFrame.get(p.frame) ?? []), p]);
  }
  const requested = new Set([...samples, ...atFrame.keys()]);
  for (const frame of [...requested].sort((a, b) => a - b)) {
    probe.reset();
    if (scene.paint) scene.paint(ctx, frame);
    else {
      const look = typeof scene.look === 'function' ? scene.look(frame) : scene.look;
      const post = typeof scene.post === 'function' ? scene.post(frame) : (scene.post ?? {});
      renderFrame(ctx, createStage({ width, height, look, brand: scene.brand }), frame, scene.draw, post);
    }
    scene.overlay?.(ctx, frame);
    const runs = textRuns(probe.boxes);
    frames.push(frame);
    boxes.set(frame, runs);
    if (samples.has(frame)) hits.push(...textHits(runs, frame, width, height));
    for (const p of atFrame.get(frame) ?? []) errors.push(...verifyCopy(p, probe.boxes, ink, width, height));
  }
  return { frames, findings: [...errors, ...groupHits(hits, every, Math.round((o.hold ?? TEXT_HOLD_SECONDS) * fps))], boxes };
};

export const textSheet = async (scene: Auditable, report: TextReport, out: string, o: { columns?: number; width?: number; limit?: number } = {}): Promise<string | null> => {
  const byFrame = new Map<number, TextFinding>();
  for (const f of report.findings.filter((f) => f.kind !== 'small')) {
    const key = f.kind === 'copy' ? f.from : Math.round((f.from + f.to) / 2 / 4) * 4;
    const prev = byFrame.get(key);
    if (prev?.kind === 'copy') byFrame.set(key, { ...prev, texts: [...prev.texts, ...f.texts] });
    else byFrame.set(key, f);
  }
  const shown = [...byFrame.values()].slice(0, o.limit ?? 12);
  if (!shown.length) return null;
  const napi = await nodeCanvas();
  const width = scene.width ?? 1920;
  const height = scene.height ?? 1080;
  const cols = Math.min(shown.length, o.columns ?? 3);
  const tw = o.width ?? 640;
  const k = tw / width;
  const th = Math.round(height * k);
  const label = 26;
  const rows = Math.ceil(shown.length / cols);
  const sheet = napi.createCanvas(tw * cols, rows * (th + label));
  const sctx = sheet.getContext('2d');
  sctx.fillStyle = '#000';
  sctx.fillRect(0, 0, sheet.width, sheet.height);
  const big = napi.createCanvas(width, height);
  const ctx = big.getContext('2d');
  shown.forEach((finding, n) => {
    const frame = report.frames.reduce((best, f) => (Math.abs(f - (finding.from + finding.to) / 2) < Math.abs(best - (finding.from + finding.to) / 2) ? f : best), report.frames[0]);
    if (scene.paint) scene.paint(ctx, frame);
    else {
      const look = typeof scene.look === 'function' ? scene.look(frame) : scene.look;
      renderFrame(ctx, createStage({ width, height, look, brand: scene.brand }), frame, scene.draw, typeof scene.post === 'function' ? scene.post(frame) : (scene.post ?? {}));
    }
    scene.overlay?.(ctx, frame);
    const x = (n % cols) * tw;
    const y = Math.floor(n / cols) * (th + label);
    sctx.drawImage(big as never, x, y + label, tw, th);
    sctx.lineWidth = 2;
    for (const b of report.boxes.get(frame) ?? []) {
      sctx.strokeStyle = finding.texts.includes(b.text) ? (finding.level === 'error' ? '#ff3b30' : '#ffb020') : 'rgba(80,200,255,0.6)';
      sctx.strokeRect(x + b.x0 * k, y + label + b.y0 * k, (b.x1 - b.x0) * k, (b.y1 - b.y0) * k);
    }
    sctx.fillStyle = finding.level === 'error' ? '#ff6b5e' : '#ffc94d';
    sctx.font = '15px "Space Mono"';
    sctx.fillText(`${finding.level} ${finding.kind}  frame ${frame}  ${(frame / (scene.fps ?? 30)).toFixed(2)} s`, x + 6, y + 18);
  });
  mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  writeFileSync(out, sheet.toBuffer('image/png'));
  return out;
};
