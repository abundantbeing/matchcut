import type { Palette } from '../brand/brand.js';
import { css, type RGB } from '../math/color.js';
import type { Field, FieldGeometry } from '../field/field.js';
import { createCanvas, type AnyCanvas } from '../canvas.js';

export type Ctx2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export type Look = {
  name: string;
  geometry: (width: number, height: number) => FieldGeometry;
  paint: (ctx: Ctx2D, field: Field, palette: Palette, frame: number) => void;
};

export const LEVEL_STOPS = [0.3, 0.6, 1.0] as const;

export const levelOf = (lum: number): 0 | 1 | 2 | 3 => (lum < LEVEL_STOPS[0] ? 0 : lum < LEVEL_STOPS[1] ? 1 : lum < LEVEL_STOPS[2] ? 2 : 3);

export const colorOf = (palette: Palette, mat: number, level: number): RGB => (palette.mats[mat] ?? palette.mats[3])[level];

export const fillBackground = (ctx: Ctx2D, field: Field, palette: Palette, transparent = false): void => {
  if (transparent) {
    ctx.clearRect(0, 0, field.width, field.height);
    return;
  }
  ctx.fillStyle = css(palette.bg);
  ctx.fillRect(0, 0, field.width, field.height);
};

export const ramp = (palette: Palette, mat: number, lum: number): RGB => {
  const lv = palette.mats[mat] ?? palette.mats[3];
  const stops: [number, RGB][] = [
    [0, palette.bg],
    [0.22, lv[0]],
    [0.55, lv[1]],
    [1.0, lv[2]],
    [1.7, lv[3]],
  ];
  if (lum <= 0) return palette.bg;
  for (let k = 1; k < stops.length; k += 1) {
    const [b, cb] = stops[k];
    if (lum <= b) {
      const [a, ca] = stops[k - 1];
      const t = (lum - a) / (b - a);
      return [ca[0] + (cb[0] - ca[0]) * t, ca[1] + (cb[1] - ca[1]) * t, ca[2] + (cb[2] - ca[2]) * t];
    }
  }
  return lv[3];
};

export const scratchCanvas = (width: number, height: number): AnyCanvas => createCanvas(width, height);

const cache = new Map<string, AnyCanvas>();

export const reusableCanvas = (key: string, width: number, height: number): AnyCanvas => {
  const hit = cache.get(key);
  if (hit && hit.width === width && hit.height === height) return hit;
  const c = scratchCanvas(width, height);
  cache.set(key, c);
  return c;
};

export const groupByColor = <T>(): { add: (color: RGB, item: T) => void; each: (fn: (color: string, items: T[]) => void) => void } => {
  const groups = new Map<string, T[]>();
  return {
    add: (color, item) => {
      const key = css(color);
      const list = groups.get(key);
      if (list) list.push(item);
      else groups.set(key, [item]);
    },
    each: (fn) => groups.forEach((items, color) => fn(color, items)),
  };
};
