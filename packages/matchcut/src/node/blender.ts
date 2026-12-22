import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { delimiter, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export type BlenderRunner = { kind: 'blender' | 'python'; command: string; version: string };

export const studioDir = (): string => resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', 'blender');

const probe = (command: string, args: string[]): string | undefined => {
  const r = spawnSync(command, args, { encoding: 'utf8', timeout: 60000 });
  if (r.error || r.status !== 0) return undefined;
  return (r.stdout || '').trim().split('\n').find((l) => l.trim()) ?? '';
};

const asBlender = (command: string): BlenderRunner | undefined => {
  const v = probe(command, ['--version']);
  return v !== undefined && /blender/i.test(v) ? { kind: 'blender', command, version: v.trim() } : undefined;
};

const asPython = (command: string): BlenderRunner | undefined => {
  const v = probe(command, ['-c', 'import bpy; print("bpy " + bpy.app.version_string)']);
  return v !== undefined && v.startsWith('bpy') ? { kind: 'python', command, version: v.trim() } : undefined;
};

export const findBlender = (env: NodeJS.ProcessEnv = process.env): BlenderRunner | undefined => {
  const named = env.MATCHCUT_BLENDER;
  if (named) return asBlender(named) ?? asPython(named);
  return asBlender('blender') ?? asPython('python3') ?? asPython('python');
};

export type BlenderRenderOptions = {
  scene: string;
  out: string;
  size?: string;
  samples?: number;
  frames?: string;
  only?: string;
  force?: boolean;
  shot?: string;
  runner?: BlenderRunner;
};

export const renderBlender = (o: BlenderRenderOptions): { runner: BlenderRunner; out: string } => {
  const scene = resolve(o.scene);
  if (!existsSync(scene)) throw new Error(`${o.scene}: no such file`);
  const runner = o.runner ?? findBlender();
  if (!runner) {
    throw new Error('no Blender found. Install Blender and put it on PATH, set MATCHCUT_BLENDER to it, or pip install bpy into python3.');
  }
  const out = resolve(o.out);
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    MATCHCUT_OUT: out,
  };
  if (o.size) env.MATCHCUT_SIZE = o.size;
  if (o.samples !== undefined) env.MATCHCUT_SAMPLES = String(o.samples);
  if (o.frames) env.MATCHCUT_FRAMES = o.frames;
  if (o.only) env.MATCHCUT_ONLY = o.only;
  if (o.force) env.MATCHCUT_FORCE = '1';
  if (o.shot) env.MATCHCUT_SHOT = o.shot;
  const args: string[] = [];
  if (runner.kind === 'blender') {
    env.MATCHCUT_STUDIO_DIR = studioDir();
    args.push('-b', '--factory-startup', '--python-exit-code', '1',
      '--python-expr', 'import os, sys; sys.path.insert(0, os.environ["MATCHCUT_STUDIO_DIR"])',
      '--python');
  } else {
    env.PYTHONPATH = [studioDir(), process.env.PYTHONPATH].filter(Boolean).join(delimiter);
  }
  args.push(scene);
  const r = spawnSync(runner.command, args, { env, stdio: 'inherit' });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`${o.scene}: Blender stopped with code ${r.status}`);
  return { runner, out };
};

export const blenderStudioPath = (): string => join(studioDir(), 'matchcut_studio.py');
