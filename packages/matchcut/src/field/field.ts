import { hash } from '../math/hash.js';

export const MAT = {
  none: 0,
  brand: 1,
  danger: 2,
  ink: 3,
  accent: 4,
  grid: 5,
  deep: 6,
  glass: 7,
} as const;

export type MaterialName = keyof typeof MAT;
export type Material = (typeof MAT)[MaterialName];

export type FieldGeometry = { sampleW: number; sampleH: number };

export type LabelFont = 'mono' | 'display';

export type Entrance = 'wipe' | 'rise' | 'fade';

export type Label = { x: number; y: number; text: string; mat: number; size: number; align: 'left' | 'center' | 'right'; alpha: number; knockout: number; font: LabelFont; weight: number; reveal?: number[]; entrance?: Entrance; accents?: number[]; accentMat?: number };

export type Field = {
  width: number;
  height: number;
  sampleW: number;
  sampleH: number;
  cols: number;
  rows: number;
  lum: Float32Array;
  mat: Uint8Array;
  z: Float32Array;
  labels: Label[];
};

export const createField = (width: number, height: number, geometry: FieldGeometry): Field => {
  const cols = Math.ceil(width / geometry.sampleW);
  const rows = Math.ceil(height / geometry.sampleH);
  const n = cols * rows;
  const z = new Float32Array(n);
  z.fill(Infinity);
  return {
    width,
    height,
    sampleW: geometry.sampleW,
    sampleH: geometry.sampleH,
    cols,
    rows,
    lum: new Float32Array(n),
    mat: new Uint8Array(n),
    z,
    labels: [],
  };
};

export const clearField = (f: Field): Field => {
  f.lum.fill(0);
  f.mat.fill(0);
  f.z.fill(Infinity);
  f.labels.length = 0;
  return f;
};

export const indexAt = (f: Field, x: number, y: number): number => {
  const c = Math.floor(x / f.sampleW);
  const r = Math.floor(y / f.sampleH);
  if (c < 0 || r < 0 || c >= f.cols || r >= f.rows) return -1;
  return r * f.cols + c;
};

export const sampleCenter = (f: Field, i: number): [number, number] => [
  ((i % f.cols) + 0.5) * f.sampleW,
  (Math.floor(i / f.cols) + 0.5) * f.sampleH,
];

export const splat = (f: Field, x: number, y: number, z: number, lum: number, mat: number): void => {
  const i = indexAt(f, x, y);
  if (i < 0 || z >= f.z[i]) return;
  f.z[i] = z;
  f.lum[i] = lum;
  f.mat[i] = mat;
};

export const glow = (f: Field, x: number, y: number, lum: number, mat: number): void => {
  const i = indexAt(f, x, y);
  if (i < 0 || lum <= 0) return;
  if (lum >= f.lum[i] * 0.5 || f.mat[i] === 0) f.mat[i] = mat;
  f.lum[i] += lum;
};

export const blob = (f: Field, x: number, y: number, radius: number, lum: number, mat: number): void => {
  const r = Math.max(radius, Math.min(f.sampleW, f.sampleH) * 0.5);
  const c0 = Math.floor((x - r) / f.sampleW);
  const c1 = Math.floor((x + r) / f.sampleW);
  const r0 = Math.floor((y - r) / f.sampleH);
  const r1 = Math.floor((y + r) / f.sampleH);
  for (let row = Math.max(0, r0); row <= Math.min(f.rows - 1, r1); row += 1) {
    for (let col = Math.max(0, c0); col <= Math.min(f.cols - 1, c1); col += 1) {
      const dx = (col + 0.5) * f.sampleW - x;
      const dy = (row + 0.5) * f.sampleH - y;
      const d = Math.hypot(dx, dy) / r;
      if (d >= 1) continue;
      const k = (1 - d * d) ** 2;
      const i = row * f.cols + col;
      const add = lum * k;
      if (add >= f.lum[i] * 0.5 || f.mat[i] === 0) f.mat[i] = mat;
      f.lum[i] += add;
    }
  }
};

export const line = (f: Field, x0: number, y0: number, x1: number, y1: number, lum: number, mat: number, width = 1): void => {
  const len = Math.hypot(x1 - x0, y1 - y0);
  const step = Math.min(f.sampleW, f.sampleH) * 0.5;
  const n = Math.max(1, Math.ceil(len / step));
  for (let k = 0; k <= n; k += 1) {
    const t = k / n;
    blob(f, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, width * step, lum, mat);
  }
};

export type Shader = (x: number, y: number, i: number) => readonly [lum: number, mat: number, z?: number] | null;

export const shade = (f: Field, shader: Shader, region?: { x: number; y: number; w: number; h: number }): void => {
  const c0 = region ? Math.max(0, Math.floor(region.x / f.sampleW)) : 0;
  const r0 = region ? Math.max(0, Math.floor(region.y / f.sampleH)) : 0;
  const c1 = region ? Math.min(f.cols - 1, Math.ceil((region.x + region.w) / f.sampleW)) : f.cols - 1;
  const r1 = region ? Math.min(f.rows - 1, Math.ceil((region.y + region.h) / f.sampleH)) : f.rows - 1;
  for (let row = r0; row <= r1; row += 1) {
    const y = (row + 0.5) * f.sampleH;
    for (let col = c0; col <= c1; col += 1) {
      const i = row * f.cols + col;
      const out = shader((col + 0.5) * f.sampleW, y, i);
      if (!out) continue;
      const z = out[2];
      if (z === undefined ? out[0] >= f.lum[i] : z < f.z[i]) {
        f.lum[i] = out[0];
        f.mat[i] = out[1];
        if (z !== undefined) f.z[i] = z;
      }
    }
  }
};

export const addShade = (f: Field, shader: Shader): void => {
  for (let i = 0; i < f.lum.length; i += 1) {
    const [x, y] = sampleCenter(f, i);
    const out = shader(x, y, i);
    if (!out || out[0] <= 0) continue;
    if (out[0] >= f.lum[i] * 0.5 || f.mat[i] === 0) f.mat[i] = out[1];
    f.lum[i] += out[0];
  }
};

export const gain = (f: Field, k: number): void => {
  if (k === 1) return;
  for (let i = 0; i < f.lum.length; i += 1) f.lum[i] *= k;
};

export const label = (f: Field, x: number, y: number, text: string, opts: Partial<Omit<Label, 'x' | 'y' | 'text'>> = {}): void => {
  f.labels.push({ x, y, text, mat: opts.mat ?? MAT.ink, size: opts.size ?? 16, align: opts.align ?? 'left', alpha: opts.alpha ?? 1, knockout: opts.knockout ?? 0.6, font: opts.font ?? 'mono', weight: opts.weight ?? 400 });
};

export type Mask = { width: number; height: number; alpha: Float32Array };

export const maskAt = (m: Mask, u: number, v: number): number => {
  const x = Math.floor(u * m.width);
  const y = Math.floor(v * m.height);
  if (x < 0 || y < 0 || x >= m.width || y >= m.height) return 0;
  return m.alpha[y * m.width + x];
};

export const stamp = (
  f: Field,
  m: Mask,
  box: { x: number; y: number; w: number; h: number },
  light: (a: number, u: number, v: number, x: number, y: number) => readonly [number, number] | null,
): void => {
  shade(
    f,
    (x, y) => {
      const u = (x - box.x) / box.w;
      const v = (y - box.y) / box.h;
      if (u < 0 || v < 0 || u >= 1 || v >= 1) return null;
      const a = maskAt(m, u, v);
      if (a <= 0.02) return null;
      return light(a, u, v, x, y);
    },
    box,
  );
};

export type DisperseOptions = { cx?: number; cy?: number; spread?: number; seed?: number; fade?: number; swirl?: number };

export const disperse = (f: Field, amount: number, opts: DisperseOptions = {}): void => {
  if (amount <= 0) return;
  const cx = opts.cx ?? f.width / 2;
  const cy = opts.cy ?? f.height / 2;
  const spread = (opts.spread ?? 0.35) * Math.hypot(f.width, f.height);
  const seed = opts.seed ?? 3;
  const fade = opts.fade ?? 0.8;
  const swirl = opts.swirl ?? 0.6;
  const lum = new Float32Array(f.lum.length);
  const mat = new Uint8Array(f.mat.length);
  const z = new Float32Array(f.z.length).fill(Infinity);
  for (let i = 0; i < f.lum.length; i += 1) {
    if (f.lum[i] <= 0) continue;
    const [x, y] = sampleCenter(f, i);
    const r = hash(i, seed, 1);
    const k = Math.min(1, amount * (0.6 + 0.8 * r));
    const a = Math.atan2(y - cy, x - cx) + swirl * (hash(i, seed, 2) - 0.5) + swirl * k;
    const d = spread * k * k * (0.3 + r);
    const j = indexAt(f, x + Math.cos(a) * d, y + Math.sin(a) * d);
    if (j < 0) continue;
    const v = f.lum[i] * (1 - fade * k);
    if (v <= 0) continue;
    if (v >= lum[j]) mat[j] = f.mat[i];
    lum[j] += v;
    z[j] = Math.min(z[j], f.z[i]);
  }
  f.lum.set(lum);
  f.mat.set(mat);
  f.z.set(z);
};

export const knockoutLabels = (f: Field, measure: (l: Label) => number): void => {
  for (const l of f.labels) {
    if (l.knockout <= 0 || l.alpha <= 0) continue;
    const w = measure(l);
    const left = l.align === 'center' ? l.x - w / 2 : l.align === 'right' ? l.x - w : l.x;
    const pad = l.knockout * l.size;
    const x0 = left - pad;
    const x1 = left + w + pad;
    const y0 = l.y - l.size * 0.6 - pad;
    const y1 = l.y + l.size * 0.6 + pad;
    const c0 = Math.max(0, Math.floor(x0 / f.sampleW));
    const c1 = Math.min(f.cols - 1, Math.floor(x1 / f.sampleW));
    const r0 = Math.max(0, Math.floor(y0 / f.sampleH));
    const r1 = Math.min(f.rows - 1, Math.floor(y1 / f.sampleH));
    for (let r = r0; r <= r1; r += 1) {
      const cy = (r + 0.5) * f.sampleH;
      const dy = Math.max(0, Math.max(l.y - l.size * 0.6 - cy, cy - (l.y + l.size * 0.6)));
      for (let c = c0; c <= c1; c += 1) {
        const cx = (c + 0.5) * f.sampleW;
        const dx = Math.max(0, Math.max(left - cx, cx - (left + w)));
        const edge = pad > 0 ? Math.min(1, Math.hypot(dx, dy) / pad) : 1;
        const keep = 1 - l.alpha * (1 - edge * edge);
        f.lum[r * f.cols + c] *= keep;
      }
    }
  }
};
