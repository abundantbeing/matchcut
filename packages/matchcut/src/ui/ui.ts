import { blob, label, line, maskAt, shade, MAT, type Field, type LabelFont, type Mask } from '../field/field.js';
import { clamp01, ease } from '../math/ease.js';
import { hash } from '../math/hash.js';

export type Box = { x: number; y: number; w: number; h: number };

export const TYPE_RATIOS = { display: 0.15, title: 0.088, head: 0.06, body: 0.034, small: 0.024, micro: 0.017 } as const;

export type TypeRole = keyof typeof TYPE_RATIOS;

export const MIN_COPY_RATIO = TYPE_RATIOS.head;

export const typeScale = (height: number): Record<TypeRole, number> =>
  Object.fromEntries(Object.entries(TYPE_RATIOS).map(([k, r]) => [k, Math.round(height * r)])) as Record<TypeRole, number>;

export type TextOptions = { role?: TypeRole; size?: number; mat?: number; align?: 'left' | 'center' | 'right'; alpha?: number; font?: LabelFont; weight?: number; knockout?: number };

export const text = (f: Field, x: number, y: number, value: string, o: TextOptions = {}): void => {
  const role = o.role ?? 'body';
  const display = role === 'display' || role === 'title' || role === 'head';
  label(f, x, y, value, {
    size: o.size ?? typeScale(f.height)[role],
    mat: o.mat ?? MAT.ink,
    align: o.align ?? 'left',
    alpha: o.alpha ?? 1,
    font: o.font ?? (display ? 'display' : 'mono'),
    weight: o.weight ?? (display ? 700 : 400),
    knockout: o.knockout ?? (display ? 0.5 : 0.3),
  });
};

export const fill = (f: Field, box: Box, lum: number, mat: number, z = 0.5): void => {
  shade(f, (x, y) => (x >= box.x && x < box.x + box.w && y >= box.y && y < box.y + box.h ? [lum, mat, z] : null), box);
};

export const frame = (f: Field, box: Box, o: { lum?: number; mat?: number; width?: number; radius?: number; draw?: number } = {}): void => {
  const lum = o.lum ?? 0.7;
  const mat = o.mat ?? MAT.grid;
  const w = o.width ?? 1;
  const r = Math.min(o.radius ?? Math.min(box.w, box.h) * 0.04, box.w / 2, box.h / 2);
  const t = clamp01(o.draw ?? 1);
  const { x, y, w: W, h: H } = box;
  const pts: [number, number][] = [];
  const corner = (cx: number, cy: number, a0: number) => {
    for (let k = 0; k <= 4; k += 1) {
      const a = a0 + (k / 4) * (Math.PI / 2);
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  };
  corner(x + W - r, y + r, -Math.PI / 2);
  corner(x + W - r, y + H - r, 0);
  corner(x + r, y + H - r, Math.PI / 2);
  corner(x + r, y + r, Math.PI);
  pts.push(pts[0]);
  const lens = pts.slice(1).map((p, k) => Math.hypot(p[0] - pts[k][0], p[1] - pts[k][1]));
  let left = lens.reduce((a, b) => a + b, 0) * t;
  for (let k = 0; k < lens.length && left > 0; k += 1) {
    const s = Math.min(1, left / lens[k]);
    const [x0, y0] = pts[k];
    const [x1, y1] = pts[k + 1];
    line(f, x0, y0, x0 + (x1 - x0) * s, y0 + (y1 - y0) * s, lum, mat, w);
    left -= lens[k];
  }
};

export type PanelOptions = { title?: string; mat?: number; draw?: number; dots?: boolean; alpha?: number };

export const panel = (f: Field, box: Box, o: PanelOptions = {}): Box => {
  const s = typeScale(f.height);
  const bar = Math.round(s.small * 1.8);
  const alpha = o.alpha ?? 1;
  fill(f, box, 0.05 * alpha, MAT.deep, 2);
  frame(f, box, { lum: 0.75 * alpha, mat: o.mat ?? MAT.grid, draw: o.draw });
  if ((o.draw ?? 1) >= 1) {
    line(f, box.x, box.y + bar, box.x + box.w, box.y + bar, 0.5 * alpha, o.mat ?? MAT.grid);
    if (o.dots !== false) for (let k = 0; k < 3; k += 1) fill(f, { x: box.x + bar * 0.5 + k * bar * 0.55, y: box.y + bar * 0.38, w: bar * 0.24, h: bar * 0.24 }, 0.6 * alpha, MAT.grid, 1);
    if (o.title) text(f, box.x + box.w / 2, box.y + bar / 2, o.title, { role: 'micro', align: 'center', mat: MAT.grid, alpha });
  }
  return { x: box.x + bar * 0.6, y: box.y + bar * 1.6, w: box.w - bar * 1.2, h: box.h - bar * 2.2 };
};

export type TermLine = { text: string; mat?: number; prompt?: boolean; at?: number };

export type TerminalOptions = { frame: number; start: number; cps?: number; fps?: number; role?: TypeRole; prompt?: string; cursor?: boolean; blink?: boolean; gap?: number };

export type TerminalState = { cursor: [number, number]; line: number; done: boolean; height: number };

export const terminal = (f: Field, x: number, y: number, lines: TermLine[], o: TerminalOptions): TerminalState => {
  const role = o.role ?? 'body';
  const size = typeScale(f.height)[role];
  const lh = size * (o.gap ?? 1.55);
  const fps = o.fps ?? 30;
  const cps = o.cps ?? 26;
  const prompt = o.prompt ?? '$ ';
  const adv = size * 0.61;
  let t = o.frame - o.start;
  let cursor: [number, number] = [x, y];
  let shown = 0;
  let done = true;
  for (let k = 0; k < lines.length; k += 1) {
    const l = lines[k];
    if (l.at !== undefined) t = o.frame - (o.start + l.at);
    if (t < 0) {
      done = false;
      break;
    }
    const body = (l.prompt ? prompt : '') + l.text;
    const typed = l.prompt ? Math.min(body.length, prompt.length + Math.floor((t / fps) * cps)) : body.length;
    const ly = y + k * lh;
    if (typed > 0) text(f, x, ly, body.slice(0, typed), { role, mat: l.mat ?? (l.prompt ? MAT.ink : MAT.grid), font: 'mono', weight: 400 });
    cursor = [x + typed * adv, ly];
    shown = k;
    if (typed < body.length) {
      done = false;
      break;
    }
    if (l.prompt) t -= ((body.length - prompt.length) / cps) * fps + fps * 0.25;
  }
  if (o.cursor !== false && (o.blink === false || Math.floor(o.frame / 15) % 2 === 0)) fill(f, { x: cursor[0] + adv * 0.15, y: cursor[1] - size * 0.55, w: adv * 0.85, h: size * 1.1 }, 1.2, MAT.ink, 0.1);
  return { cursor, line: shown, done, height: lines.length * lh };
};

export type CheckItem = { name: string; detail?: string };

export const checklist = (f: Field, x: number, y: number, items: CheckItem[], o: { frame: number; start: number; every?: number; role?: TypeRole; width?: number; mark?: string; pass?: number }): number => {
  const role = o.role ?? 'body';
  const size = typeScale(f.height)[role];
  const lh = size * 1.6;
  const every = o.every ?? 6;
  const width = o.width ?? f.width * 0.3;
  let passed = 0;
  items.forEach((it, k) => {
    const t = o.frame - (o.start + k * every);
    if (t < 0) return;
    const ly = y + k * lh;
    const scan = clamp01(t / (every * 0.8));
    const dots = Math.floor(scan * 18);
    text(f, x, ly, it.name, { role, mat: MAT.ink, font: 'mono' });
    if (scan < 1) {
      text(f, x + width * 0.55, ly, '.'.repeat(dots), { role, mat: MAT.grid, font: 'mono' });
      return;
    }
    passed += 1;
    text(f, x + width, ly, `${o.mark ?? 'pass'}${it.detail ? `  ${it.detail}` : ''}`, { role, mat: o.pass ?? MAT.accent, align: 'right', font: 'mono' });
  });
  return passed;
};

export const browser = (f: Field, box: Box, url: string, o: { mat?: number; secure?: boolean; draw?: number; alpha?: number } = {}): Box => {
  const s = typeScale(f.height);
  const bar = Math.round(s.small * 2.2);
  const alpha = o.alpha ?? 1;
  frame(f, box, { lum: 0.75 * alpha, mat: o.mat ?? MAT.grid, draw: o.draw });
  line(f, box.x, box.y + bar, box.x + box.w, box.y + bar, 0.5 * alpha, o.mat ?? MAT.grid);
  const pill = { x: box.x + box.w * 0.2, y: box.y + bar * 0.22, w: box.w * 0.6, h: bar * 0.56 };
  frame(f, pill, { lum: 0.5 * alpha, mat: MAT.grid, radius: pill.h / 2 });
  text(f, pill.x + pill.h * 0.6, box.y + bar / 2, `${o.secure === false ? '! ' : ''}${url}`, { role: 'small', mat: o.secure === false ? MAT.danger : MAT.ink, alpha });
  return { x: box.x, y: box.y + bar, w: box.w, h: box.h - bar };
};

export const button = (f: Field, box: Box, value: string, o: { press?: number; mat?: number; role?: TypeRole } = {}): void => {
  const p = clamp01(o.press ?? 0);
  const inset = p * box.h * 0.06;
  const b = { x: box.x + inset, y: box.y + inset, w: box.w - inset * 2, h: box.h - inset * 2 };
  fill(f, b, 0.9 + p * 0.5, o.mat ?? MAT.brand, 0.3);
  text(f, b.x + b.w / 2, b.y + b.h / 2, value, { role: o.role ?? 'small', align: 'center', mat: MAT.deep, font: 'mono', weight: 700, knockout: 0 });
};

export const pointer = (f: Field, x: number, y: number, o: { size?: number; mat?: number; press?: number } = {}): void => {
  const s = (o.size ?? f.height * 0.03) * (1 - clamp01(o.press ?? 0) * 0.15);
  const pts: [number, number][] = [
    [0, 0],
    [0, 1],
    [0.28, 0.75],
    [0.48, 1.12],
    [0.62, 1.05],
    [0.42, 0.68],
    [0.78, 0.68],
    [0, 0],
  ];
  shade(
    f,
    (px, py) => {
      const u = (px - x) / s;
      const v = (py - y) / s;
      let inside = false;
      for (let i = 0, j = pts.length - 2; i < pts.length - 1; j = i, i += 1) {
        const [xi, yi] = pts[i];
        const [xj, yj] = pts[j];
        if (yi > v !== yj > v && u < ((xj - xi) * (v - yi)) / (yj - yi) + xi) inside = !inside;
      }
      return inside ? [1.4, o.mat ?? MAT.ink, 0.01] : null;
    },
    { x: x - 2, y: y - 2, w: s * 0.9, h: s * 1.2 },
  );
};

export const counter = (from: number, to: number, t: number, digits = 0, group = ''): string => {
  const fixed = (from + (to - from) * ease.out(clamp01(t))).toFixed(digits);
  if (!group) return fixed;
  const [whole, part] = fixed.split('.');
  const sign = whole.startsWith('-') ? '-' : '';
  const grouped = whole.replace('-', '').replace(/\B(?=(\d{3})+(?!\d))/g, group);
  return sign + grouped + (part ? `.${part}` : '');
};

export type TraceOptions = { lum?: number; mat?: number; width?: number; head?: number };

export const tracePath = (f: Field, points: readonly (readonly [number, number])[], t: number, o: TraceOptions = {}): [number, number] | null => {
  if (points.length < 2) return null;
  const seg = points.slice(1).map((p, k) => Math.hypot(p[0] - points[k][0], p[1] - points[k][1]));
  const total = seg.reduce((a, b) => a + b, 0);
  let left = clamp01(t) * total;
  if (left <= 0) return [points[0][0], points[0][1]];
  const lum = o.lum ?? 1;
  const mat = o.mat ?? MAT.accent;
  const width = o.width ?? 1.5;
  let head: [number, number] = [points[0][0], points[0][1]];
  for (let k = 0; k < seg.length && left > 0; k += 1) {
    const [x0, y0] = points[k];
    const [x1, y1] = points[k + 1];
    const u = seg[k] > 0 ? Math.min(1, left / seg[k]) : 1;
    head = [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u];
    line(f, x0, y0, head[0], head[1], lum, mat, width);
    left -= seg[k];
  }
  if (o.head) blob(f, head[0], head[1], o.head, lum * 1.4, mat);
  return head;
};

export const timecode = (frame: number, fps = 30): string => {
  const s = Math.floor(frame / fps);
  const ff = frame % fps;
  const p = (v: number) => String(v).padStart(2, '0');
  return `${p(Math.floor(s / 60))}:${p(s % 60)}:${p(ff)}`;
};

export type HudItem = { text: string; corner: 'tl' | 'tr' | 'bl' | 'br'; row?: number };

export const hud = (f: Field, items: HudItem[], o: { margin?: number; mat?: number; alpha?: number } = {}): void => {
  const s = typeScale(f.height);
  const m = o.margin ?? f.height * 0.055;
  for (const it of items) {
    const right = it.corner === 'tr' || it.corner === 'br';
    const bottom = it.corner === 'bl' || it.corner === 'br';
    const row = it.row ?? 0;
    const y = bottom ? f.height - m - row * s.micro * 1.6 : m + row * s.micro * 1.6;
    text(f, right ? f.width - m : m, y, it.text, { role: 'micro', align: right ? 'right' : 'left', mat: o.mat ?? MAT.grid, alpha: o.alpha ?? 0.9, knockout: 0 });
  }
};

export type MorphOptions = { lum?: number; mat?: number; heat?: number; seed?: number; band?: number; z?: number };

export const morph = (f: Field, a: Mask | null, b: Mask | null, t: number, box: Box, o: MorphOptions = {}): void => {
  const k = clamp01(t);
  const band = o.band ?? 0.22;
  const lum = o.lum ?? 1.1;
  const mat = o.mat ?? MAT.brand;
  const seed = o.seed ?? 5;
  shade(
    f,
    (x, y) => {
      const u = (x - box.x) / box.w;
      const v = (y - box.y) / box.h;
      if (u < 0 || v < 0 || u >= 1 || v >= 1) return null;
      const va = a ? maskAt(a, u, v) : 0;
      const vb = b ? maskAt(b, u, v) : 0;
      if (va <= 0.05 && vb <= 0.05) return null;
      const order = hash(Math.floor(u * 64), Math.floor(v * 64), seed);
      const front = k * (1 + band) - band;
      const on = order < front ? vb : va;
      const near = order >= front && order < front + band ? 1 - (order - front) / band : 0;
      const glowHit = near * (o.heat ?? 1) * Math.max(va, vb);
      const value = on * lum + glowHit * 0.9;
      if (value <= 0.04) return null;
      return [value, glowHit > on * 0.6 ? MAT.accent : mat, o.z ?? 0.4];
    },
    box,
  );
};
