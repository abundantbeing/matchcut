import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Brand } from '../brand/brand.js';
import { setCanvasFactory, type AnyCanvas } from '../canvas.js';
import type { Look, LookSpec } from '../looks/index.js';
import type { PostOptions } from '../post/post.js';
import { createStage, renderFrame, type Draw } from '../render/stage.js';
import type { Box } from '../ui/ui.js';

export type CopyProof = {
  frame: number;
  text: string;
  previewWidth: number;
  minInkHeight: number;
  minTrackingEm?: number;
  safe?: Box;
};

export type SceneModule = {
  copyProof?: readonly CopyProof[];
  width?: number;
  height?: number;
  fps?: number;
  frames: number;
  look: LookSpec | Look | ((frame: number) => LookSpec | Look);
  brand?: Brand;
  post?: PostOptions | false | ((frame: number) => PostOptions | false);
  draw: Draw;
  paint?: (ctx: CanvasRenderingContext2D, frame: number) => void;
  overlay?: (ctx: CanvasRenderingContext2D, frame: number) => void;
  fonts?: { path: string; family: string }[];
};

type NapiCanvas = { getContext(k: '2d'): CanvasRenderingContext2D; data(): Buffer; toBuffer(mime: 'image/png'): Buffer; width: number; height: number };
type Napi = { createCanvas(w: number, h: number): NapiCanvas; GlobalFonts: { registerFromPath(p: string, family?: string): unknown } };

export const SPACE_MONO = fileURLToPath(new URL('../../fonts/SpaceMono-Regular.ttf', import.meta.url));
export const SPACE_GROTESK = [
  fileURLToPath(new URL('../../fonts/SpaceGrotesk-Medium.woff2', import.meta.url)),
  fileURLToPath(new URL('../../fonts/SpaceGrotesk-Bold.woff2', import.meta.url)),
];

let registered = false;

export const nodeCanvas = async (): Promise<Napi> => {
  try {
    const mod = (await import('@napi-rs/canvas' as string)) as Napi;
    if (!registered) {
      mod.GlobalFonts.registerFromPath(SPACE_MONO, 'Space Mono');
      for (const file of SPACE_GROTESK) mod.GlobalFonts.registerFromPath(file, 'Space Grotesk');
      registered = true;
    }
    setCanvasFactory((w, h) => mod.createCanvas(w, h) as unknown as AnyCanvas);
    return mod;
  } catch {
    throw new Error('matchcut: rendering in Node needs @napi-rs/canvas (MIT). Run: npm i -D @napi-rs/canvas');
  }
};

export type RenderOptions = { out: string; from?: number; to?: number; crf?: number; step?: number; size?: readonly [number, number]; preset?: string; stills?: number[]; stillDir?: string; onFrame?: (frame: number, total: number) => void };

export const renderScene = async (scene: SceneModule, o: RenderOptions): Promise<{ out: string; frames: number; ms: number }> => {
  const napi = await nodeCanvas();
  for (const f of scene.fonts ?? []) napi.GlobalFonts.registerFromPath(f.path, f.family);
  const width = scene.width ?? 1920;
  const height = scene.height ?? 1080;
  const fps = scene.fps ?? 30;
  const from = o.from ?? 0;
  const to = Math.min(o.to ?? scene.frames, scene.frames);
  const step = Math.max(1, Math.round(o.step ?? 1));
  const [outW, outH] = o.size ?? [width, height];
  mkdirSync(path.dirname(path.resolve(o.out)), { recursive: true });
  const canvas = napi.createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const lookAt = (frame: number) => (typeof scene.look === 'function' ? scene.look(frame) : scene.look);
  const postAt = (frame: number) => (typeof scene.post === 'function' ? scene.post(frame) : (scene.post ?? {}));
  const stages = new Map<string, ReturnType<typeof createStage>>();
  const stageFor = (frame: number) => {
    const look = lookAt(frame);
    const key = 'paint' in look ? look.name : JSON.stringify(look);
    let s = stages.get(key);
    if (!s) {
      s = createStage({ width, height, look, brand: scene.brand });
      stages.set(key, s);
    }
    return s;
  };
  const ff = spawn('ffmpeg', [
    '-y', '-hide_banner', '-v', 'error',
    '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${width}x${height}`, '-r', String(fps / step), '-i', '-',
    '-vf', `scale=${outW}:${outH}:out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709`,
    '-c:v', 'libx264', '-preset', o.preset ?? 'medium', '-crf', String(o.crf ?? 14), '-pix_fmt', 'yuv420p', '-color_range', 'tv',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', o.out,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise<void>((resolve, reject) => {
    ff.on('error', (e) => reject(new Error(`ffmpeg did not start: ${e.message}`)));
    ff.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`))));
  });
  const stills = new Set(o.stills ?? []);
  const t0 = Date.now();
  for (let frame = from; frame < to; frame += step) {
    if (scene.paint) scene.paint(ctx, frame);
    else renderFrame(ctx, stageFor(frame), frame, scene.draw, postAt(frame));
    scene.overlay?.(ctx, frame);
    if (stills.has(frame)) {
      const dir = o.stillDir ?? path.dirname(o.out);
      mkdirSync(dir, { recursive: true });
      (await import('node:fs')).writeFileSync(path.join(dir, `frame-${String(frame).padStart(5, '0')}.png`), canvas.toBuffer('image/png'));
    }
    if (!ff.stdin.write(canvas.data())) await new Promise<void>((r) => ff.stdin.once('drain', () => r()));
    o.onFrame?.(frame, to);
  }
  ff.stdin.end();
  await done;
  return { out: o.out, frames: Math.ceil((to - from) / step), ms: Date.now() - t0 };
};
