import type { Brand } from '../brand/brand.js';
import type { LookSpec } from '../looks/index.js';
import { FORMATS, PLATFORMS, type FormatName, type PlatformName } from './platforms.js';

export const BEAT_KINDS = ['cover', 'hook', 'problem', 'reveal', 'feature', 'proof', 'brand', 'cta', 'end', 'transition'] as const;

export type BeatKind = (typeof BEAT_KINDS)[number];

export const TRANSITION_KINDS = ['cut', 'continue', 'iris', 'shape', 'zoom', 'glyph', 'wipe', 'whip', 'dissolve', 'smash', 'shockwave', 'shatter', 'warp', 'match', 'glitch', 'burn'] as const;

export type TransitionKind = (typeof TRANSITION_KINDS)[number];

export type Beat = {
  id: string;
  kind: BeatKind;
  start: number;
  duration: number;
  name?: string;
  copy?: string;
  source?: string;
  shows?: string;
  sound?: string;
  copyWindow?: readonly [firstClear: number, endExclusive: number];
  hero?: boolean;
  showsBrand?: boolean;
  still?: boolean;
  look?: LookSpec | string;
  camera?: string;
  out?: TransitionKind;
  carries?: string;
  notes?: string;
  action?: string;
  energy?: number;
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
  seed?: number;
};

export const filmLength = (spec: FilmSpec): number => spec.beats.reduce((m, b) => Math.max(m, b.start + b.duration), 0);

export const barSeconds = (spec: FilmSpec): number | null => (spec.bpm ? ((spec.beatsPerBar ?? 4) * 60) / spec.bpm : null);

export const toFrames = (spec: FilmSpec, seconds: number): number => Math.round(seconds * spec.fps);

export const beatFrameCount = (spec: FilmSpec, beat: Beat): number =>
  Math.max(1, toFrames(spec, beat.start + beat.duration) - toFrames(spec, beat.start));

export const formatOf = (spec: FilmSpec) => FORMATS[spec.format];

export const platformsOf = (spec: FilmSpec) => spec.platforms.map((p) => PLATFORMS[p]);

export type BeatAt = { beat: Beat; index: number; local: number; frames: number; progress: number };

export const beatAt = (spec: FilmSpec, frame: number): BeatAt => {
  const beats = [...spec.beats].sort((a, b) => a.start - b.start);
  if (!beats.length) throw new Error(`matchcut: "${spec.title}" has no beats`);
  let index = 0;
  for (let k = 0; k < beats.length; k += 1) if (toFrames(spec, beats[k].start) <= frame) index = k;
  const beat = beats[index];
  const start = toFrames(spec, beat.start);
  const frames = beatFrameCount(spec, beat);
  const local = frame - start;
  return { beat, index, local, frames, progress: Math.min(1, Math.max(0, local / frames)) };
};

export const totalFrames = (spec: FilmSpec): number => toFrames(spec, filmLength(spec));
