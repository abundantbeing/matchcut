import type { Brand } from '../brand/brand.js';
import type { LookSpec } from '../looks/index.js';
import { FORMATS, PLATFORMS, type FormatName, type PlatformName } from './platforms.js';

export type BeatKind = 'cover' | 'hook' | 'problem' | 'reveal' | 'feature' | 'proof' | 'brand' | 'cta' | 'end' | 'transition';

export type Beat = {
  id: string;
  kind: BeatKind;
  start: number;
  duration: number;
  copy?: string;
  hero?: boolean;
  showsBrand?: boolean;
  still?: boolean;
  look?: LookSpec | string;
  camera?: string;
  notes?: string;
};

export type FilmSpec = {
  title: string;
  claim: string;
  fps: number;
  format: FormatName;
  platforms: PlatformName[];
  bpm?: number;
  beatsPerBar?: number;
  beats: Beat[];
  brand?: Brand;
  url?: string;
  coverHold?: number;
};

export const filmLength = (spec: FilmSpec): number => spec.beats.reduce((m, b) => Math.max(m, b.start + b.duration), 0);

export const barSeconds = (spec: FilmSpec): number | null => (spec.bpm ? ((spec.beatsPerBar ?? 4) * 60) / spec.bpm : null);

export const toFrames = (spec: FilmSpec, seconds: number): number => Math.round(seconds * spec.fps);

export const formatOf = (spec: FilmSpec) => FORMATS[spec.format];

export const platformsOf = (spec: FilmSpec) => spec.platforms.map((p) => PLATFORMS[p]);
