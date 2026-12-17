import { filmLength, toFrames, type FilmSpec, type TransitionKind } from './film.js';

export type CueEvent = { f: number; kind: string; id: string; weight?: number; pan?: number; dur?: number; variant?: string; apexFrac?: number };

export type CueFile = {
  fps: number;
  bpm?: number;
  total: number;
  acts: Record<string, { from: number; dur: number }>;
  cue: Record<string, number>;
  events: CueEvent[];
};

export const MOVING_TRANSITIONS: readonly TransitionKind[] = ['zoom', 'shape', 'whip'];

export const MAX_WHOOSHES = 2;

export const RISER_SECONDS_MAX = 3;
export const RISER_FRAMES_MAX = 30 * RISER_SECONDS_MAX;

export const LOCKUP_DELAY = 0.4;

export type CueOptions = { events?: readonly CueEvent[]; windows?: readonly { from: number; to: number; out: { id: string }; transition: { kind: TransitionKind } }[] };

export const cuesFromFilm = (spec: FilmSpec, o: CueOptions = {}): CueFile => {
  const beats = [...spec.beats].sort((a, b) => a.start - b.start);
  const total = toFrames(spec, filmLength(spec));
  const acts: CueFile['acts'] = {};
  const cue: CueFile['cue'] = {};
  const events: CueEvent[] = [];
  for (const b of beats) {
    const from = toFrames(spec, b.start);
    acts[b.id] = { from, dur: toFrames(spec, b.start + b.duration) - from };
  }
  const moves = beats
    .slice(0, -1)
    .map((b, k) => ({ b, next: beats[k + 1] }))
    .filter(({ b }) => b.out && MOVING_TRANSITIONS.includes(b.out))
    .slice(0, MAX_WHOOSHES);
  for (const { b, next } of moves) {
    const at = toFrames(spec, next.start);
    const w = o.windows?.find((x) => x.out.id === b.id);
    const dur = w ? w.to - w.from : Math.round(spec.fps * 0.5);
    events.push({ f: w ? w.from : at - Math.round(dur / 2), kind: 'whoosh', weight: 1, dur, apexFrac: 0.5, id: `move:${b.id}:${b.out}` });
  }
  const heroes = beats.filter((b) => b.hero);
  heroes.forEach((b, k) => {
    const at = toFrames(spec, b.start);
    if (k === 0) cue.drop = at;
    events.push({ f: at, kind: 'hit', weight: k === 0 ? 1.5 : 1, id: `hero:${b.id}` });
    if (b.start >= 2) {
      const dur = Math.min(toFrames(spec, RISER_SECONDS_MAX), at);
      events.push({ f: at - dur, kind: 'riser', weight: 1, dur, apexFrac: 1, id: `build:${b.id}` });
    }
  });
  const lock = [...beats].reverse().find((b) => (b.kind === 'cta' || b.kind === 'end') && b.showsBrand);
  if (lock) {
    const at = toFrames(spec, lock.start + LOCKUP_DELAY);
    cue.lockup = at;
    events.push({ f: at, kind: 'bell', weight: 0.7, id: `lockup:${lock.id}` });
  }
  for (const e of o.events ?? []) events.push({ ...e });
  events.sort((a, b) => a.f - b.f || a.id.localeCompare(b.id));
  return { fps: spec.fps, ...(spec.bpm ? { bpm: spec.bpm } : {}), total, acts, cue, events };
};
