import { createCanvas } from '../canvas.js';
import type { Ctx2D } from '../looks/look.js';
import { parseHex, type RGB } from '../math/color.js';
import { rng } from '../math/hash.js';

export type Ink = { color: string; offset?: readonly [number, number]; density?: number; seed?: number };

export type PressOptions = {
  width: number;
  height: number;
  paper: string;
  inks: Record<string, Ink>;
  seed?: number;
  fibres?: number;
  texture?: number;
};

export type Press = {
  pens: Record<string, Ctx2D>;
  start: () => void;
  print: (ctx: Ctx2D) => void;
};

const blur = (a: Float32Array, w: number, h: number, r: number): Float32Array => {
  const pass = (src: Float32Array, n: number, m: number, step: number, jump: number): Float32Array => {
    const out = new Float32Array(src.length);
    const k = 1 / (2 * r + 1);
    for (let j = 0; j < m; j += 1) {
      const o = j * jump;
      let s = 0;
      for (let i = -r; i <= r; i += 1) s += src[o + ((i + n) % n) * step];
      for (let i = 0; i < n; i += 1) {
        out[o + i * step] = s * k;
        s += src[o + ((i + r + 1) % n) * step] - src[o + ((i - r + n) % n) * step];
      }
    }
    return out;
  };
  return pass(pass(a, w, h, 1, w), h, w, w, 1);
};

const noise = (w: number, h: number, seed: number, r: number): Float32Array => {
  const rnd = rng(seed);
  let a: Float32Array = new Float32Array(w * h);
  for (let i = 0; i < a.length; i += 1) a[i] = rnd() - 0.5;
  if (r) a = blur(blur(a, w, h, r), w, h, r);
  let v = 0;
  for (const x of a) v += x * x;
  v = Math.sqrt(v / a.length) || 1;
  return a.map((x) => x / v);
};

const fibreMask = (w: number, h: number, seed: number, count: number): Float32Array => {
  const c = createCanvas(w, h);
  const p = c.getContext('2d') as Ctx2D;
  const rnd = rng(seed);
  p.lineCap = 'round';
  for (let i = 0; i < count; i += 1) {
    const x = rnd() * w;
    const y = rnd() * h;
    const a = rnd() * Math.PI;
    const l = 8 + rnd() * 34;
    const b = (rnd() - 0.5) * 18;
    p.strokeStyle = `rgba(0,0,0,${0.25 + rnd() * 0.6})`;
    p.lineWidth = 0.7 + rnd() * 0.9;
    p.beginPath();
    p.moveTo(x, y);
    p.quadraticCurveTo(x + (Math.cos(a) * l) / 2 - Math.sin(a) * b, y + (Math.sin(a) * l) / 2 + Math.cos(a) * b, x + Math.cos(a) * l, y + Math.sin(a) * l);
    p.stroke();
  }
  const d = p.getImageData(0, 0, w, h).data;
  const out = new Float32Array(w * h);
  for (let i = 0; i < out.length; i += 1) out[i] = d[i * 4 + 3] / 255;
  return out;
};

export const press = (o: PressOptions): Press => {
  const { width: W, height: H } = o;
  const n = W * H;
  const seed = o.seed ?? 11;
  const texture = o.texture ?? 1;
  const fibres = Math.round(o.fibres ?? (900 * n) / (1920 * 1080));
  const paper: RGB = parseHex(o.paper);
  const names = Object.keys(o.inks);
  if (!names.length) throw new Error('matchcut: press() needs at least one ink.');
  const fine = noise(W, H, seed, 0);
  const tooth = noise(W, H, seed + 1, 1);
  const felt = noise(W, H, seed + 2, 4);
  const cloud = noise(W, H, seed + 3, 60);
  const dark = fibreMask(W, H, seed + 10, fibres);
  const light = fibreMask(W, H, seed + 11, Math.round(fibres * 0.78));
  const sheet = new Float32Array(n);
  for (let i = 0; i < n; i += 1)
    sheet[i] = 1 + texture * (fine[i] * 0.008 + tooth[i] * 0.011 + felt[i] * 0.006 + cloud[i] * 0.006 - dark[i] * 0.085 + light[i] * 0.03);
  const skins = names.map((name, k) => {
    const ink = o.inks[name];
    const s = ink.seed ?? seed + 20 + 10 * k;
    const base = ink.density ?? 0.94;
    const own = noise(W, H, s, 1);
    const wide = noise(W, H, s + 1, 9);
    const t = new Float32Array(n);
    for (let i = 0; i < n; i += 1) {
      const pit = tooth[i] * 0.75 + own[i] * 0.65;
      const worn = Math.abs(own[i]) * 0.032 + tooth[i] * 0.035 - wide[i] * 0.02 + Math.max(0, pit - 1.85) * 0.42 + light[i] * 0.12;
      t[i] = Math.min(1.06, Math.max(0.3, base + 0.055 - texture * worn));
    }
    return t;
  });
  const absorb = names.map((name) => parseHex(o.inks[name].color).map((v, k) => 1 - v / Math.max(1, paper[k])));
  const plates = names.map(() => createCanvas(W, H));
  const pens = plates.map((c) => c.getContext('2d') as Ctx2D);
  const image = pens[0].createImageData(W, H);
  const px = image.data;
  for (let i = 3; i < px.length; i += 4) px[i] = 255;
  const start = (): void => {
    pens.forEach((p, k) => {
      p.reset();
      p.fillStyle = '#000';
      p.strokeStyle = '#000';
      const [dx, dy] = o.inks[names[k]].offset ?? [0, 0];
      p.translate(dx, dy);
    });
  };
  const print = (ctx: Ctx2D): void => {
    const masks = pens.map((p) => new Uint32Array(p.getImageData(0, 0, W, H).data.buffer));
    for (let i = 0, q = 0; i < n; i += 1, q += 4) {
      const s = sheet[i];
      let R = paper[0] * s;
      let G = paper[1] * s;
      let B = paper[2] * s;
      for (let k = 0; k < masks.length; k += 1) {
        const a = masks[k][i] >>> 24;
        if (!a) continue;
        const c = (a / 255) * skins[k][i];
        const ab = absorb[k];
        R *= 1 - c * ab[0];
        G *= 1 - c * ab[1];
        B *= 1 - c * ab[2];
      }
      px[q] = R;
      px[q + 1] = G;
      px[q + 2] = B;
    }
    ctx.putImageData(image, 0, 0);
  };
  return { pens: Object.fromEntries(names.map((name, k) => [name, pens[k]])), start, print };
};
