import { existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { nodeCanvas } from './render.js';

export type FontFile = { path: string; family: string };

export type FontsourceOptions = { weight?: number; subset?: string; style?: 'normal' | 'italic'; family?: string; from?: string };

const familyOf = (pkg: string): string =>
  pkg
    .replace(/^@fontsource(-variable)?\//, '')
    .split('-')
    .map((w) => (/^\d+$/.test(w) ? w : w[0].toUpperCase() + w.slice(1)))
    .join(' ');

export const fontsource = (pkg: string, o: FontsourceOptions = {}): FontFile => {
  if (!pkg.startsWith('@fontsource/')) throw new Error(`matchcut: fontsource() takes a Fontsource package such as @fontsource/cinzel, not "${pkg}".`);
  const from = o.from ?? pathToFileURL(path.join(process.cwd(), 'noop.js')).href;
  let dir: string;
  try {
    dir = path.dirname(createRequire(from).resolve(`${pkg}/package.json`));
  } catch {
    throw new Error(`matchcut: ${pkg} is not installed. Run npm install ${pkg} in the film's folder.`);
  }
  const base = pkg.slice('@fontsource/'.length);
  const weight = o.weight ?? 400;
  const style = o.style ?? 'normal';
  const files = readdirSync(path.join(dir, 'files')).filter((f) => f.endsWith(`-${weight}-${style}.woff2`));
  const subset = o.subset ?? (files.some((f) => f === `${base}-latin-${weight}-${style}.woff2`) ? 'latin' : files[0]?.slice(base.length + 1, -`-${weight}-${style}.woff2`.length));
  const file = path.join(dir, 'files', `${base}-${subset}-${weight}-${style}.woff2`);
  if (!subset || !existsSync(file)) {
    const have = files.map((f) => f.slice(base.length + 1, -'.woff2'.length)).join(', ') || 'none';
    throw new Error(`matchcut: ${pkg} has no ${subset ?? 'any'} subset at weight ${weight} ${style}. It has: ${have}.`);
  }
  return { path: file, family: o.family ?? familyOf(pkg) };
};

export const useFonts = async (fonts: readonly FontFile[]): Promise<readonly FontFile[]> => {
  const napi = await nodeCanvas();
  for (const f of fonts) napi.GlobalFonts.registerFromPath(f.path, f.family);
  return fonts;
};
