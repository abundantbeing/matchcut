import type { Edit } from '../render/edit.js';

export type BoardShot = { id: string; index: number; start: number; frames: number; key: number; in: string; out: string; seconds: number };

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
