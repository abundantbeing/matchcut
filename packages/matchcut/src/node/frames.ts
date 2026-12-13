import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createStage, renderFrame } from '../render/stage.js';
import { nodeCanvas, type SceneModule } from './render.js';

export type FrameSheetOptions = { columns?: number; width?: number; labels?: readonly string[]; raw?: boolean };

export const evenFrames = (total: number, count: number): number[] =>
  Array.from({ length: count }, (_, k) => Math.min(total - 1, Math.round(((k + 0.5) / count) * total)));

export const frameSheet = async (scene: SceneModule, frames: readonly number[], out: string, o: FrameSheetOptions = {}): Promise<string> => {
  if (!frames.length) throw new Error('matchcut: frameSheet() needs at least one frame.');
  const napi = await nodeCanvas();
  for (const f of scene.fonts ?? []) napi.GlobalFonts.registerFromPath(f.path, f.family);
  const width = scene.width ?? 1920;
  const height = scene.height ?? 1080;
  const cols = Math.min(frames.length, o.columns ?? 4);
  const tw = o.width ?? 480;
  const th = Math.round((tw * height) / width);
  const label = 22;
  const rows = Math.ceil(frames.length / cols);
  const sheet = napi.createCanvas(tw * cols, rows * (th + label));
  const sctx = sheet.getContext('2d');
  sctx.fillStyle = '#000';
  sctx.fillRect(0, 0, sheet.width, sheet.height);
  const big = napi.createCanvas(width, height);
  const ctx = big.getContext('2d');
  const fps = scene.fps ?? 30;
  frames.forEach((frame, k) => {
    if (frame < 0 || frame >= scene.frames) throw new Error(`matchcut: frame ${frame} is outside the film (0 to ${scene.frames - 1}).`);
    const raw = o.raw ? (scene as { raw?: SceneModule['paint'] }).raw : undefined;
    if (o.raw && !raw) throw new Error('matchcut: --raw needs a film made with edit() or filmEdit().');
    if (raw) raw(ctx, frame);
    else if (scene.paint) scene.paint(ctx, frame);
    else {
      const look = typeof scene.look === 'function' ? scene.look(frame) : scene.look;
      const post = typeof scene.post === 'function' ? scene.post(frame) : (scene.post ?? {});
      renderFrame(ctx, createStage({ width, height, look, brand: scene.brand }), frame, scene.draw, post);
    }
    scene.overlay?.(ctx, frame);
    const x = (k % cols) * tw;
    const y = Math.floor(k / cols) * (th + label);
    sctx.fillStyle = '#ffffff';
    sctx.font = '15px "Space Mono"';
    sctx.fillText(`${o.labels?.[k] ? `${o.labels[k]}  ` : ''}frame ${frame}  ${(frame / fps).toFixed(2)} s`, x + 6, y + 16);
    sctx.drawImage(big as never, x, y + label, tw, th);
  });
  mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  writeFileSync(out, sheet.toBuffer('image/png'));
  return out;
};
