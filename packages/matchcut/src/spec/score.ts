import { hash } from '../math/hash.js';
import { barSeconds, filmLength, type BeatKind, type FilmSpec } from './film.js';

export const SCORE_KEYS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'] as const;
export const SCORE_MODES = ['ionian', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'aeolian'] as const;
export const SCORE_PALETTES = ['lyre', 'keys', 'marimba', 'glass'] as const;
export const SCORE_PROGRESSIONS: readonly (readonly number[])[] = [
  [0, 4, 5, 3],
  [0, 5, 3, 4],
  [0, 6, 3, 4],
  [5, 3, 0, 4],
  [0, 3, 5, 4],
];

export const ENERGY: Record<BeatKind, number> = {
  cover: 0,
  hook: 1,
  problem: 1,
  transition: 1,
  reveal: 3,
  feature: 2,
  proof: 3,
  brand: 2,
  cta: 2,
  end: 1,
};

export const SCORE_RMS_DB = -19;

export type ScorePlan = {
  total: number;
  key: string;
  mode: string;
  bpm: number;
  palette: string;
  progression: number[];
  sections: { from: number; to: number; energy: number }[];
  hits: number[];
  stops: number[];
  risers: { to: number; dur: number }[];
  end: number;
  finale: number;
  fade: number;
  rms_db: number;
  seed: number;
};

export type ScoreOptions = { avoid?: readonly Partial<Pick<ScorePlan, 'key' | 'mode' | 'palette' | 'bpm'>>[]; seed?: number; offset?: number };

const seedOf = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

const pick = <T>(list: readonly T[], seed: number, salt: number): T => list[Math.floor(hash(seed, salt, 11) * list.length) % list.length];

const round = (t: number): number => Math.round(t * 100) / 100;

export const scoreFromFilm = (spec: FilmSpec, o: ScoreOptions = {}): ScorePlan => {
  const offset = o.offset ?? spec.coverHold ?? 0;
  const beats = [...spec.beats].sort((a, b) => a.start - b.start);
  const total = round(filmLength(spec) + offset);
  let seed = o.seed ?? seedOf(spec.title + spec.claim);
  const avoid = o.avoid ?? [];
  const clash = (p: Pick<ScorePlan, 'key' | 'mode' | 'palette'>) => avoid.some((a) => a.key === p.key && a.mode === p.mode) || avoid.some((a) => a.palette === p.palette && a.key === p.key);
  let choice = { key: pick(SCORE_KEYS, seed, 1), mode: pick(SCORE_MODES, seed, 2), palette: pick(SCORE_PALETTES, seed, 3) };
  for (let tries = 0; tries < 64 && clash(choice); tries += 1) {
    seed += 7919;
    choice = { key: pick(SCORE_KEYS, seed, 1), mode: pick(SCORE_MODES, seed, 2), palette: pick(SCORE_PALETTES, seed, 3) };
  }
  const bar = barSeconds(spec);
  const bpm = spec.bpm ?? pick([96, 104, 112, 120, 128], seed, 4);
  const at = (t: number) => round(t + offset);
  const sections = beats.map((b) => ({ from: at(b.start), to: at(b.start + b.duration), energy: ENERGY[b.kind] }));
  if (offset > 0) sections.unshift({ from: 0, to: round(offset), energy: 0 });
  const heroes = beats.filter((b) => b.hero);
  const hits = heroes.map((b) => at(b.start));
  const first = heroes[0];
  const stops = first && first.start > 0.4 ? [round(at(first.start) - 0.2)] : [];
  const risers = heroes.filter((b) => b.start >= 1).map((b) => ({ to: at(b.start), dur: round(Math.min(2.6, b.start, bar ?? 2.4)) }));
  const last = beats.find((b) => b.kind === 'cta' || b.kind === 'end' || b.kind === 'brand') ?? beats.at(-1);
  const end = last ? at(last.start) : total;
  return {
    total,
    key: choice.key,
    mode: choice.mode,
    bpm,
    palette: choice.palette,
    progression: [...pick(SCORE_PROGRESSIONS, seed, 5)],
    sections,
    hits,
    stops,
    risers,
    end,
    finale: round(Math.max(end, total - 0.4)),
    fade: 0.4,
    rms_db: SCORE_RMS_DB,
    seed: seed % 100000,
  };
};
