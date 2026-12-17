import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { Edit } from '../render/edit.js';
import { nodeCanvas } from './render.js';

export type BoardShot = { id: string; index: number; start: number; frames: number; key: number; in: string; out: string; seconds: number };

export type BoardOptions = { out: string; audio?: string; key?: number; keys?: Record<string, number>; labels?: boolean; crf?: number };

export const timecode = (frame: number, fps: number): string => {
  const s = frame / fps;
  const m = Math.floor(s / 60);
  return `${m}:${(s - m * 60).toFixed(2).padStart(5, '0')}`;
};

export const shotList = (scene: Edit, o: { key?: number; keys?: Record<string, number> } = {}): BoardShot[] => {
  const ids = Object.keys(scene.starts).sort((a, b) => scene.starts[a] - scene.starts[b]);
  const unknown = Object.keys(o.keys ?? {}).filter((id) => !(id in scene.starts));
  if (unknown.length) throw new Error(`matchcut: no shot named ${unknown.map((u) => `"${u}"`).join(', ')} in this edit (shots: ${ids.join(', ')}).`);
  return ids.map((id, index) => {
    const start = scene.starts[id];
    const end = index + 1 < ids.length ? scene.starts[ids[index + 1]] : scene.frames;
    const frames = end - start;
    const local = o.keys?.[id] ?? Math.floor(frames * (o.key ?? 0.5));
    return { id, index, start, frames, key: start + Math.max(0, Math.min(frames - 1, local)), in: timecode(start, scene.fps), out: timecode(end, scene.fps), seconds: frames / scene.fps };
  });
};

export const shotTable = (shots: readonly BoardShot[]): string =>
  ['| # | Shot | In | Out | Seconds | Board frame |', '|---|---|---|---|---|---|', ...shots.map((s) => `| ${s.index + 1} | ${s.id} | ${s.in} | ${s.out} | ${s.seconds.toFixed(2)} | ${s.key} |`)].join('\n') + '\n';

export const renderBoard = async (scene: Edit, o: BoardOptions): Promise<{ out: string; list: string; shots: BoardShot[] }> => {
  const napi = await nodeCanvas();
  const shots = shotList(scene, o);
  const { width, height, fps } = scene;
  mkdirSync(path.dirname(path.resolve(o.out)), { recursive: true });
  const canvas = napi.createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const video = ['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${width}x${height}`, '-r', String(fps), '-i', '-'];
  const sound = o.audio ? ['-i', o.audio, '-map', '0:v', '-map', '1:a', '-af', 'apad', '-c:a', 'aac', '-b:a', '192k', '-shortest'] : [];
  const ff = spawn('ffmpeg', [
    '-y', '-hide_banner', '-v', 'error', ...video, ...sound,
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', String(o.crf ?? 20), '-pix_fmt', 'yuv420p',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', o.out,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise<void>((resolve, reject) => {
    ff.on('error', (e) => reject(new Error(`ffmpeg did not start: ${e.message}`)));
    ff.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`))));
  });
  const size = Math.max(12, Math.round(height * 0.026));
  for (const s of shots) {
    scene.raw(ctx as never, s.key);
    if (o.labels !== false) {
      const text = `${String(s.index + 1).padStart(2, '0')}  ${s.id}  ${s.in} to ${s.out}  ${s.seconds.toFixed(2)} s`;
      ctx.font = `${size}px "Space Mono"`;
      const w = ctx.measureText(text).width + size * 1.2;
      ctx.fillStyle = 'rgba(0,0,0,0.72)';
      ctx.fillRect(size * 0.8, height - size * 2.6, w, size * 1.8);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(text, size * 1.4, height - size * 1.25);
    }
    const buf = canvas.data();
    for (let k = 0; k < s.frames; k += 1) {
      if (!ff.stdin.write(buf)) await new Promise<void>((r) => ff.stdin.once('drain', () => r()));
    }
  }
  ff.stdin.end();
  await done;
  const list = o.out.replace(/\.[^./\\]+$/, '') + '.md';
  mkdirSync(path.dirname(path.resolve(list)), { recursive: true });
  writeFileSync(list, shotTable(shots));
  return { out: o.out, list, shots };
};
