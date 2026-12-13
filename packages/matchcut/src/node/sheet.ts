import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { ffmpeg, videoInfo } from './ffmpeg.js';

export type SheetOptions = { file: string; out: string; every?: number; columns?: number; width?: number; from?: number; to?: number };

export const contactSheet = (o: SheetOptions): { out: string; frames: number } => {
  const info = videoInfo(o.file);
  const every = o.every ?? 1;
  const from = o.from ?? 0;
  const to = Math.min(o.to ?? info.duration, info.duration);
  const frames = Math.max(1, Math.floor((to - from) / every));
  const columns = o.columns ?? Math.min(6, frames);
  const rows = Math.ceil(frames / columns);
  const width = o.width ?? 384;
  mkdirSync(path.dirname(path.resolve(o.out)), { recursive: true });
  ffmpeg([
    '-ss', String(from), '-t', String(to - from), '-i', o.file,
    '-vf', `fps=1/${every},scale=${width}:-2:flags=lanczos,tile=${columns}x${rows}:padding=4:margin=4:color=0x111111`,
    '-frames:v', '1', '-update', '1', o.out,
  ]);
  return { out: o.out, frames };
};

export const still = (file: string, at: number, out: string): string => {
  mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  ffmpeg(['-ss', String(at), '-i', file, '-frames:v', '1', '-update', '1', out]);
  return out;
};
