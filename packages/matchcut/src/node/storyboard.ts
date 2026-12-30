import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { BrandColors } from '../brand/brand.js';
import type { Beat, FilmSpec } from '../spec/film.js';
import { renderScene, type SceneModule } from './render.js';
import { pageColors, storyboardPage } from './storyboard-page.js';

export type StoryboardLook = {
  bg: string;
  ink: string;
  accent: string;
  displayFont?: string;
  bodyFont?: string;
  displayFile?: string;
  bodyFile?: string;
};

export type StoryboardVersion = { n: number; clip: string; poster: string; made: string; key: string };

export type StoryboardScene = {
  id: string;
  name: string;
  kind: string;
  start: number;
  duration: number;
  copy?: string;
  shows?: string;
  sound?: string;
  why?: string;
  source?: string;
  versions: StoryboardVersion[];
};

export type StoryboardManifest = {
  title: string;
  claim: string;
  fps: number;
  length: number;
  aspect: number;
  command?: string;
  code?: string;
  draft: { scale: number; fps: number };
  hasSound: boolean;
  made: string;
  look: StoryboardLook;
  scenes: StoryboardScene[];
};

export type StoryboardOptions = {
  out: string;
  audio?: string;
  look?: Partial<StoryboardLook>;
  colors?: Partial<BrandColors> & Record<string, string | undefined>;
  only?: readonly string[];
  all?: boolean;
  command?: string;
  code?: string;
  scale?: number;
  step?: number;
  now?: () => Date;
  onScene?: (id: string, index: number, total: number, action: 'render' | 'keep') => void;
};

const even = (v: number): number => Math.max(2, Math.round(v / 2) * 2);

const beatKey = (b: Beat): string => JSON.stringify([b.start, b.duration, b.copy ?? '', b.shows ?? '', b.sound ?? '']);

export const lookFrom = (colors: StoryboardOptions['colors'] = {}, look: Partial<StoryboardLook> = {}): StoryboardLook => {
  const bg = look.bg ?? colors.bg ?? '#101114';
  const ink = look.ink ?? colors.ink ?? '#f2f2ee';
  const others = Object.entries(colors).filter(([k, v]) => k !== 'bg' && k !== 'ink' && typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)).map(([, v]) => v as string);
  const visible = (c: string | undefined) => (c && pageColors({ bg, ink, accent: c }).accent === c ? c : undefined);
  const accent = look.accent ?? visible(colors.primary) ?? visible(colors.accent) ?? others.find((c) => visible(c)) ?? ink;
  return { ...look, bg, ink, accent };
};

const run = (args: string[]): void => {
  const r = spawnSync('ffmpeg', ['-y', '-hide_banner', '-v', 'error', ...args], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`matchcut storyboard: ffmpeg failed: ${(r.stderr || '').trim().split('\n').pop()}`);
};

const readManifest = (file: string): StoryboardManifest | null => {
  if (!existsSync(file)) return null;
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as StoryboardManifest;
  } catch {
    return null;
  }
};

const fontInto = (out: string, file: string | undefined, name: string): string | undefined => {
  if (!file) return undefined;
  if (!existsSync(file)) throw new Error(`matchcut storyboard: no font file at ${file}`);
  const dest = path.join('fonts', `${name}${path.extname(file) || '.woff2'}`);
  mkdirSync(path.join(out, 'fonts'), { recursive: true });
  copyFileSync(file, path.join(out, dest));
  return dest.split(path.sep).join('/');
};

export const buildStoryboard = async (scene: SceneModule, spec: FilmSpec, o: StoryboardOptions): Promise<{ out: string; page: string; manifest: StoryboardManifest; rendered: string[] }> => {
  if (!spec?.beats?.length) throw new Error('matchcut storyboard: the film exports no spec with beats; the storyboard is made of its beats.');
  const unknown = (o.only ?? []).filter((id) => !spec.beats.some((b) => b.id === id));
  if (unknown.length) throw new Error(`matchcut storyboard: no beat named ${unknown.join(', ')} (beats: ${spec.beats.map((b) => b.id).join(', ')})`);
  if (o.audio && !existsSync(o.audio)) throw new Error(`matchcut storyboard: no sound file at ${o.audio}`);
  const out = path.resolve(o.out);
  mkdirSync(path.join(out, 'clips'), { recursive: true });
  const manifestFile = path.join(out, 'storyboard.json');
  const before = readManifest(manifestFile);
  const fps = scene.fps ?? spec.fps;
  const width = scene.width ?? 1920;
  const height = scene.height ?? 1080;
  const scale = o.scale ?? 0.5;
  const step = o.step ?? (fps >= 48 ? 2 : 1);
  const size = [even(width * scale), even(height * scale)] as const;
  const stamp = (o.now ?? (() => new Date()))().toISOString();
  const beats = [...spec.beats].sort((a, b) => a.start - b.start);
  const rendered: string[] = [];
  const scenes: StoryboardScene[] = [];
  for (const [index, b] of beats.entries()) {
    const old = before?.scenes.find((s) => s.id === b.id);
    const versions = old ? [...old.versions] : [];
    const last = versions.at(-1);
    const stale = !last || last.key !== beatKey(b) || !existsSync(path.join(out, last.clip)) || (o.code !== undefined && before?.code !== undefined && before.code !== o.code);
    const asked = o.all || (o.only ? o.only.includes(b.id) : stale);
    if (asked) {
      o.onScene?.(b.id, index, beats.length, 'render');
      const n = (last?.n ?? 0) + 1;
      const base = `clips/${b.id}-v${n}`;
      const silent = path.join(out, `${base}.silent.mp4`);
      const clip = path.join(out, `${base}.mp4`);
      const from = Math.round(b.start * fps);
      const to = Math.min(scene.frames, Math.round((b.start + b.duration) * fps));
      await renderScene(scene, { out: silent, from, to, step, size, crf: 26, preset: 'veryfast' });
      if (o.audio) {
        const seconds = String(+((to - from) / fps).toFixed(6));
        run(['-i', silent, '-ss', String(from / fps), '-t', seconds, '-i', path.resolve(o.audio), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-t', seconds, '-movflags', '+faststart', clip]);
      } else run(['-i', silent, '-c', 'copy', '-movflags', '+faststart', clip]);
      run(['-ss', String(Math.max(0, ((to - from) / fps) * 0.5)), '-i', clip, '-frames:v', '1', '-q:v', '4', path.join(out, `${base}.jpg`)]);
      rmSync(silent, { force: true });
      versions.push({ n, clip: `${base}.mp4`, poster: `${base}.jpg`, made: stamp, key: beatKey(b) });
      rendered.push(b.id);
    } else o.onScene?.(b.id, index, beats.length, 'keep');
    scenes.push({
      id: b.id,
      name: b.name ?? b.id.replace(/[-_]+/g, ' '),
      kind: b.kind,
      start: b.start,
      duration: b.duration,
      copy: b.copy?.trim() || undefined,
      shows: b.shows ?? b.action,
      sound: b.sound,
      why: b.notes,
      source: b.source,
      versions,
    });
  }
  const base = lookFrom(o.colors ?? spec.brand?.colors ?? scene.brand?.colors ?? before?.look, o.look);
  const look: StoryboardLook = {
    ...base,
    displayFont: o.look?.displayFont ?? spec.brand?.fonts?.display ?? scene.brand?.fonts?.display ?? before?.look.displayFont,
    bodyFont: o.look?.bodyFont ?? spec.brand?.fonts?.body ?? scene.brand?.fonts?.body ?? before?.look.bodyFont,
    displayFile: fontInto(out, o.look?.displayFile, 'display') ?? before?.look.displayFile,
    bodyFile: fontInto(out, o.look?.bodyFile, 'body') ?? before?.look.bodyFile,
  };
  const manifest: StoryboardManifest = {
    title: spec.title,
    claim: spec.claim,
    fps,
    length: beats.reduce((m, b) => Math.max(m, b.start + b.duration), 0),
    aspect: width / height,
    command: o.command ?? before?.command,
    code: o.code ?? before?.code,
    draft: { scale, fps: fps / step },
    hasSound: Boolean(o.audio) || Boolean(before?.hasSound),
    made: stamp,
    look,
    scenes,
  };
  const page = path.join(out, 'index.html');
  mkdirSync(out, { recursive: true });
  writeFileSync(manifestFile, JSON.stringify(manifest, null, 2) + '\n');
  writeFileSync(page, storyboardPage(manifest));
  return { out, page, manifest, rendered };
};
