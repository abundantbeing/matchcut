import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import path from 'node:path';
import { ffmpeg, ToolError, videoInfo } from './ffmpeg.js';

export type SheetOptions = { file: string; out: string; every?: number; columns?: number; width?: number; from?: number; to?: number; at?: readonly number[] };

const selectedSheet = (o: SheetOptions, times: readonly number[], duration: number) => {
  if (times.length < 1 || times.length > 24) throw new ToolError('Choose between 1 and 24 timestamps for the sheet.');
  if (times.some((at) => !Number.isFinite(at) || at < 0 || at >= duration))
    throw new ToolError(`Sheet timestamps must be >= 0 and under the ${duration.toFixed(3)} s duration.`);
  const width = o.width ?? 384;
  const columns = Math.min(o.columns ?? 4, times.length);
  if (!Number.isInteger(columns) || columns < 1 || !Number.isInteger(width) || width < 16 || width > 1280)
    throw new ToolError('Choose a positive number of columns and a tile width from 16 to 1280.');
  const folder = path.dirname(path.resolve(o.out));
  mkdirSync(folder, { recursive: true });
  const temp = mkdtempSync(path.join(folder, '.matchcut-sheet-'));
  const tiles = times.map((_, i) => path.join(temp, `frame-${i}.png`));
  try {
    for (const [i, at] of times.entries()) {
      ffmpeg([
        '-ss', String(at), '-i', o.file, '-map', '0:V:0',
        '-vf', `scale=${width}:'max(2,trunc(${width}/dar/2)*2)':flags=lanczos,setsar=1`,
        '-frames:v', '1', '-update', '1', tiles[i],
      ]);
      if (!existsSync(tiles[i])) throw new ToolError(`No picture frame found at ${at} s.`);
    }
    const inputs = tiles.flatMap((f) => ['-i', f]);
    const gap = 4;
    const layout = tiles.map((_, i) => {
      const row = Math.floor(i / columns);
      const x = (i % columns) * (width + gap);
      const y = [...Array(row)].fill('h0').concat(String(gap * row)).join('+');
      return `${x}_${y}`;
    }).join('|');
    const stack = times.length === 1 ? [] : ['-filter_complex', `xstack=inputs=${times.length}:layout=${layout}:fill=0x111111`];
    ffmpeg([...inputs, ...stack, '-frames:v', '1', '-update', '1', o.out]);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
  return { out: o.out, frames: times.length };
};

export const contactSheet = (o: SheetOptions): { out: string; frames: number } => {
  const info = videoInfo(o.file);
  if (o.at !== undefined) return selectedSheet(o, o.at, info.duration);
  const every = o.every ?? 1;
  const from = o.from ?? 0;
  const to = Math.min(o.to ?? info.duration, info.duration);
  const frames = Math.max(1, Math.floor((to - from) / every));
  const columns = o.columns ?? Math.min(6, frames);
  const rows = Math.ceil(frames / columns);
  const width = o.width ?? 384;
  mkdirSync(path.dirname(path.resolve(o.out)), { recursive: true });
  ffmpeg([
    '-ss', String(from), '-t', String(to - from), '-i', o.file, '-map', '0:V:0',
    '-vf', `fps=1/${every},scale=${width}:-2:flags=lanczos,tile=${columns}x${rows}:padding=4:margin=4:color=0x111111`,
    '-frames:v', '1', '-update', '1', o.out,
  ]);
  return { out: o.out, frames };
};

export const still = (file: string, at: number, out: string): string => {
  mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  ffmpeg(['-ss', String(at), '-i', file, '-map', '0:V:0', '-frames:v', '1', '-update', '1', out]);
  return out;
};
