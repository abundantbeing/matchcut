import { clamp01, mix } from './ease.js';

export type RGB = readonly [number, number, number];

export const parseHex = (hex: string): RGB => {
  const h = hex.trim().replace(/^#/, '');
  const full = h.length === 3 || h.length === 4 ? [...h.slice(0, 3)].map((c) => c + c).join('') : h.slice(0, 6);
  if (!/^[0-9a-f]{6}$/i.test(full)) throw new Error(`not a hex colour: ${hex}`);
  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
};

export const toHex = (c: RGB): string =>
  `#${c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;

export const css = (c: RGB, alpha = 1): string =>
  alpha >= 1 ? toHex(c) : `rgba(${c.map((v) => Math.round(v)).join(', ')}, ${Math.max(0, alpha).toFixed(3)})`;

export const mixRgb = (t: number, a: RGB, b: RGB): RGB => [mix(t, a[0], b[0]), mix(t, a[1], b[1]), mix(t, a[2], b[2])];

const channel = (v: number): number => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

export const luminance = (c: RGB): number => 0.2126 * channel(c[0]) + 0.7152 * channel(c[1]) + 0.0722 * channel(c[2]);

export const contrast = (a: RGB, b: RGB): number => {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
};

export const toHsl = (c: RGB): [number, number, number] => {
  const r = c[0] / 255;
  const g = c[1] / 255;
  const b = c[2] / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
};

export const fromHsl = (h: number, s: number, l: number): RGB => {
  const hh = (((h % 360) + 360) % 360) / 360;
  const ss = clamp01(s);
  const ll = clamp01(l);
  if (ss === 0) return [ll * 255, ll * 255, ll * 255];
  const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss;
  const p = 2 * ll - q;
  const k = (t: number) => {
    const x = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
    if (x < 1 / 6) return p + (q - p) * 6 * x;
    if (x < 1 / 2) return q;
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
    return p;
  };
  return [k(hh + 1 / 3) * 255, k(hh) * 255, k(hh - 1 / 3) * 255];
};

export const hueDistance = (a: RGB, b: RGB): number => {
  const d = Math.abs(toHsl(a)[0] - toHsl(b)[0]) % 360;
  return d > 180 ? 360 - d : d;
};

export const withLightness = (c: RGB, l: number): RGB => {
  const [h, s] = toHsl(c);
  return fromHsl(h, s, l);
};

export const lighten = (c: RGB, amount: number): RGB => mixRgb(amount, c, [255, 255, 255]);
export const darken = (c: RGB, amount: number): RGB => mixRgb(amount, c, [0, 0, 0]);
