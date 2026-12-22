import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Ctx2D } from '../looks/look.js';

type PlateImage = { width: number; height: number };
type Napi = { Image: new () => PlateImage & { src: Buffer } };

export type Plate = {
  dir: string;
  frames: number;
  draw: (ctx: Ctx2D, frame: number, width: number, height: number) => void;
};

export type PlateOptions = { cache?: number; loop?: boolean };

export const plate = async (dir: string, o: PlateOptions = {}): Promise<Plate> => {
  const files = readdirSync(dir).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)).sort();
  if (!files.length) throw new Error(`matchcut: no frames in ${dir}. Render the scene into it first (matchcut blender).`);
  const { Image } = (await import('@napi-rs/canvas' as string)) as Napi;
  const size = Math.max(1, o.cache ?? 6);
  const cache = new Map<number, PlateImage>();
  const load = (k: number): PlateImage => {
    const hit = cache.get(k);
    if (hit) return hit;
    const img = new Image();
    img.src = readFileSync(join(dir, files[k]));
    cache.set(k, img);
    if (cache.size > size) cache.delete(cache.keys().next().value as number);
    return img;
  };
  const indexOf = (frame: number): number => {
    const n = files.length;
    const k = Math.floor(frame);
    if (o.loop) return ((k % n) + n) % n;
    return Math.min(n - 1, Math.max(0, k));
  };
  return {
    dir,
    frames: files.length,
    draw: (ctx, frame, width, height) => {
      const img = load(indexOf(frame));
      const s = Math.max(width / img.width, height / img.height);
      const w = img.width * s;
      const h = img.height * s;
      ctx.drawImage(img as never, (width - w) / 2, (height - h) / 2, w, h);
    },
  };
};
