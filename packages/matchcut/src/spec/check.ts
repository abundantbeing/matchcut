import { checkBrand } from '../brand/brand.js';
import { accented } from '../ui/caption.js';
import { barSeconds, BEAT_KINDS, beatFrameCount, filmLength, TRANSITION_KINDS, type Beat, type FilmSpec } from './film.js';
import { FORMATS, PLATFORMS } from './platforms.js';

export type Level = 'error' | 'warn';

export type Finding = { rule: string; level: Level; message: string; beat?: string };

export const HOOK_BY = 3;
export const BRAND_BY = 5;
export const MAX_STILL = 2.5;
export const MAX_WORDS = 9;
export const WORDS_PER_SECOND = 3;
export const MAX_HARD_CUT_SHARE = 1 / 3;
export const MAX_KIND_SHARE = 1 / 2;
export const MIN_ENERGY_RANGE = 0.35;
export const MAX_ACCENTS = 1;

const words = (s: string): number => s.trim().split(/\s+/).filter(Boolean).length;

const readTime = (count: number, unitsPerSecond = 1): number => (count * unitsPerSecond) / WORDS_PER_SECOND + unitsPerSecond / 2;

const withinBeat = (range: unknown, frames: number): boolean =>
  Array.isArray(range) && range.length === 2 && Number.isSafeInteger(range[0]) && Number.isSafeInteger(range[1]) &&
  0 <= range[0] && range[0] < range[1] && range[1] <= frames;

const plain = (copy: string): string => accented(copy).text.replace(/\*/g, '');

const sorted = (beats: readonly Beat[]): Beat[] => [...beats].sort((a, b) => a.start - b.start);

export type Rule = (spec: FilmSpec) => Finding[];

export const RULES: Record<string, Rule> = {
  'spec-shape': (s) => {
    const out: Finding[] = [];
    if (!s.claim?.trim()) out.push({ rule: 'spec-shape', level: 'error', message: 'Write the one-sentence claim the film exists to land.' });
    if (!FORMATS[s.format]) out.push({ rule: 'spec-shape', level: 'error', message: `Unknown format "${s.format}".` });
    for (const p of s.platforms) if (!PLATFORMS[p]) out.push({ rule: 'spec-shape', level: 'error', message: `Unknown platform "${p}".` });
    if (!(s.fps > 0)) out.push({ rule: 'spec-shape', level: 'error', message: 'fps must be positive.' });
    if (s.beats.length === 0) out.push({ rule: 'spec-shape', level: 'error', message: 'A film needs beats.' });
    const ids = new Set<string>();
    for (const b of s.beats) {
      if (ids.has(b.id)) out.push({ rule: 'spec-shape', level: 'error', message: `Beat id "${b.id}" is used twice.`, beat: b.id });
      ids.add(b.id);
      if (!BEAT_KINDS.includes(b.kind))
        out.push({ rule: 'spec-shape', level: 'error', message: `Unknown beat kind "${b.kind}". Use one of ${BEAT_KINDS.join(', ')}.`, beat: b.id });
      if (!(b.duration > 0)) out.push({ rule: 'spec-shape', level: 'error', message: 'Beat duration must be positive.', beat: b.id });
      if (b.start < 0) out.push({ rule: 'spec-shape', level: 'error', message: 'Beat starts before zero.', beat: b.id });
    }
    return out;
  },
  'beat-continuity': (s) => {
    const out: Finding[] = [];
    const list = sorted(s.beats);
    if (list[0] && list[0].start > 1 / s.fps) out.push({ rule: 'beat-continuity', level: 'error', message: `Nothing plays for the first ${list[0].start.toFixed(2)} s.`, beat: list[0].id });
    for (let k = 1; k < list.length; k += 1) {
      const end = list[k - 1].start + list[k - 1].duration;
      const gap = list[k].start - end;
      if (gap > 1 / s.fps + 1e-6) out.push({ rule: 'beat-continuity', level: 'warn', message: `${gap.toFixed(2)} s gap before this beat.`, beat: list[k].id });
      if (gap < -1e-6 && list[k].kind !== 'transition' && list[k - 1].kind !== 'transition')
        out.push({ rule: 'beat-continuity', level: 'warn', message: `Overlaps "${list[k - 1].id}" by ${(-gap).toFixed(2)} s; mark one as a transition if that is intended.`, beat: list[k].id });
    }
    return out;
  },
  'cover-first': (s) => {
    const first = sorted(s.beats)[0];
    if (!first) return [];
    if (first.kind !== 'cover' && (s.coverHold ?? 0) <= 0)
      return [{ rule: 'cover-first', level: 'warn', message: 'Platforms use the first frame as the preview. Open on a cover frame or set coverHold.', beat: first.id }];
    return [];
  },
  'hook-early': (s) => {
    const hook = sorted(s.beats).find((b) => b.kind === 'hook' || b.hero || (b.copy && b.kind !== 'cover'));
    if (!hook) return [{ rule: 'hook-early', level: 'error', message: 'No hook beat. Land the core claim in the first 3 seconds.' }];
    if (hook.start > HOOK_BY) return [{ rule: 'hook-early', level: 'error', message: `The hook starts at ${hook.start.toFixed(1)} s; it should land by ${HOOK_BY} s.`, beat: hook.id }];
    return [];
  },
  'brand-early': (s) => {
    const shown = sorted(s.beats).find((b) => b.kind === 'brand' || b.showsBrand);
    if (!shown) return [{ rule: 'brand-early', level: 'warn', message: 'No beat shows the brand. Viewers who leave early should still know who made it.' }];
    if (shown.start > BRAND_BY) return [{ rule: 'brand-early', level: 'warn', message: `The brand first shows at ${shown.start.toFixed(1)} s; aim for ${BRAND_BY} s.`, beat: shown.id }];
    return [];
  },
  'copy-length': (s) =>
    s.beats.flatMap((b): Finding[] => {
      const range = b.copyWindow;
      if (range !== undefined && !b.copy?.trim()) return [{ rule: 'copy-length', level: 'error', message: 'A copyWindow needs a line of copy.', beat: b.id }];
      if (!b.copy) return [];
      const n = words(b.copy);
      const out: Finding[] = [];
      if (n > MAX_WORDS) out.push({ rule: 'copy-length', level: 'warn', message: `${n} words on screen; keep a line to ${MAX_WORDS} or fewer.`, beat: b.id });
      if (range === undefined) {
        const need = readTime(n);
        if (b.duration < need) out.push({ rule: 'copy-length', level: 'error', message: `"${b.copy}" needs ${need.toFixed(1)} s to read but gets ${b.duration.toFixed(1)} s.`, beat: b.id });
        return out;
      }
      const frames = beatFrameCount(s, b);
      if (!withinBeat(range, frames)) {
        out.push({ rule: 'copy-length', level: 'error', message: `Set copyWindow to [start, end] in whole local frames with 0 <= start < end <= ${frames}. The end is exclusive.`, beat: b.id });
        return out;
      }
      const clear = range[1] - range[0];
      const need = Math.ceil(readTime(n, s.fps));
      if (clear < need) out.push({ rule: 'copy-length', level: 'error', message: `"${b.copy}" needs ${need} clear frames but gets ${clear} (${need - clear}f short). Let it settle earlier or trim the line.`, beat: b.id });
      return out;
    }),
  'one-accent': (s) =>
    s.beats.flatMap((b) => {
      const n = b.copy ? accented(b.copy).accents.length : 0;
      return n > MAX_ACCENTS
        ? [{ rule: 'one-accent', level: 'warn' as const, message: `${n} accent words in one line. Mark the one word the line turns on; two accents cancel each other out.`, beat: b.id }]
        : [];
    }),
  'number-source': (s) =>
    s.beats
      .filter((b) => b.copy && b.kind !== 'cta' && b.kind !== 'end' && /\d/.test(plain(b.copy).replace(/\S*[./$]\S*/g, '')) && !b.source?.trim())
      .map((b) => ({ rule: 'number-source', level: 'warn' as const, message: `"${plain(b.copy ?? '')}" puts a number on screen. Name the run, file or page it came from in the beat's source.`, beat: b.id })),
  'said-once': (s) => {
    const seen = new Map<string, string>();
    const out: Finding[] = [];
    for (const b of sorted(s.beats)) {
      if (!b.copy) continue;
      const key = plain(b.copy).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
      const first = seen.get(key);
      if (first) out.push({ rule: 'said-once', level: 'warn', message: `"${plain(b.copy)}" is already said in "${first}". Say a line once; show it the second time.`, beat: b.id });
      else if (key) seen.set(key, b.id);
    }
    return out;
  },
  'still-hold': (s) =>
    s.beats
      .filter((b) => b.still && b.kind !== 'end' && b.kind !== 'cover' && b.duration > MAX_STILL)
      .map((b) => ({ rule: 'still-hold', level: 'warn' as const, message: `Holds still for ${b.duration.toFixed(1)} s; keep something moving past ${MAX_STILL} s.`, beat: b.id })),
  'heroes-on-bars': (s) => {
    const bar = barSeconds(s);
    if (!bar) return [];
    const tolerance = 1.5 / s.fps;
    return s.beats
      .filter((b) => b.hero)
      .flatMap((b) => {
        const off = Math.abs(b.start / bar - Math.round(b.start / bar)) * bar;
        return off > tolerance ? [{ rule: 'heroes-on-bars', level: 'warn' as const, message: `Hero beat is ${(off * 1000).toFixed(0)} ms off the bar line at ${s.bpm} bpm.`, beat: b.id }] : [];
      });
  },
  'beat-frames': (s) => {
    if (!s.bpm) return [];
    const per = (60 * s.fps) / s.bpm;
    if (Math.abs(per - Math.round(per)) < 0.01) return [];
    const near = [Math.floor(per), Math.ceil(per)].map((k) => `${+((60 * s.fps) / k).toFixed(2)} (${k} frames)`);
    return [{ rule: 'beat-frames', level: 'warn' as const, message: `A beat is ${per.toFixed(2)} frames at ${s.bpm} bpm and ${s.fps} fps, so cuts and hits fall between frames; try ${near.join(' or ')}.` }];
  },
  'platform-length': (s) => {
    const len = filmLength(s);
    return s.platforms.flatMap((p): Finding[] => {
      const info = PLATFORMS[p];
      if (!info) return [];
      if (len > info.maxSeconds) return [{ rule: 'platform-length', level: 'error' as const, message: `${len.toFixed(1)} s is over the ${info.maxSeconds} s ${info.label} limit.` }];
      if (len < info.ideal[0] || len > info.ideal[1]) return [{ rule: 'platform-length', level: 'warn' as const, message: `${len.toFixed(1)} s is outside the usual ${info.ideal[0]}–${info.ideal[1]} s for ${info.label}.` }];
      return [];
    });
  },
  'platform-format': (s) =>
    s.platforms.flatMap((p) => {
      const info = PLATFORMS[p];
      if (!info || info.formats.includes(s.format)) return [];
      return [{ rule: 'platform-format', level: 'warn' as const, message: `${info.label} prefers ${info.formats.join(' or ')}, not ${s.format}.` }];
    }),
  'ends-on-action': (s) => {
    const last = sorted(s.beats).at(-1);
    if (!last) return [];
    if (last.kind !== 'cta' && last.kind !== 'end') return [{ rule: 'ends-on-action', level: 'warn', message: 'End on what to do next: a URL, a command or a call to action.', beat: last.id }];
    if (!s.url && !(last.copy && /\S+\.\S+|npx |npm |brew |\$ /.test(last.copy))) return [{ rule: 'ends-on-action', level: 'warn', message: 'The last beat has no URL or command to act on.', beat: last.id }];
    return [];
  },
  'motivated-cuts': (s) => {
    const list = sorted(s.beats);
    const joins = list.slice(0, -1);
    if (joins.length === 0) return [];
    const out: Finding[] = [];
    let hard = 0;
    for (const b of joins) {
      if (b.out && !TRANSITION_KINDS.includes(b.out)) {
        out.push({ rule: 'motivated-cuts', level: 'error', message: `Unknown transition "${b.out}". Use one of ${TRANSITION_KINDS.join(', ')}.`, beat: b.id });
        continue;
      }
      if (!b.out) {
        hard += 1;
        out.push({ rule: 'motivated-cuts', level: 'warn', message: `Nothing carries this beat into the next one. Set out (${TRANSITION_KINDS.join(', ')}) and say what carries across.`, beat: b.id });
      } else if (b.out === 'cut') {
        hard += 1;
        if (!b.carries) out.push({ rule: 'motivated-cuts', level: 'warn', message: 'A hard cut with nothing named in carries. Say what matches across it: a shape, a position, a colour or the beat of the music.', beat: b.id });
      } else if (!b.carries) {
        out.push({ rule: 'motivated-cuts', level: 'warn', message: `Say in carries what the ${b.out} matches from this beat into the next one.`, beat: b.id });
      }
    }
    if (hard / joins.length > MAX_HARD_CUT_SHARE) out.push({ rule: 'motivated-cuts', level: 'error', message: `${hard} of ${joins.length} joins are bare or hard cuts. Carry most beats into the next with a match: a shape, a camera move or a wipe.` });
    return out;
  },
  'transition-variety': (s) => {
    const kinds = sorted(s.beats)
      .slice(0, -1)
      .map((b) => b.out)
      .filter((k): k is NonNullable<Beat['out']> => !!k && k !== 'cut' && k !== 'continue');
    if (kinds.length < 3) return [];
    const out: Finding[] = [];
    const counts = new Map<string, number>();
    for (const k of kinds) counts.set(k, (counts.get(k) ?? 0) + 1);
    for (const [k, n] of counts)
      if (n / kinds.length > MAX_KIND_SHARE)
        out.push({ rule: 'transition-variety', level: 'error', message: `${n} of ${kinds.length} joins are ${k}. A film that repeats one transition reads as a template; let each join come from what happens across it.` });
    const list = sorted(s.beats);
    for (let k = 1; k < list.length - 1; k += 1)
      if (list[k].out && list[k].out !== 'cut' && list[k].out !== 'continue' && list[k].out === list[k - 1].out)
        out.push({ rule: 'transition-variety', level: 'warn', message: `Two ${list[k].out} joins in a row. Change one, or make the second a match on what the first set up.`, beat: list[k].id });
    if (kinds.length >= 5 && counts.size < 3) out.push({ rule: 'transition-variety', level: 'warn', message: `${kinds.length} joins use only ${counts.size} kinds of transition.` });
    return out;
  },
  'energy-arc': (s) => {
    const list = sorted(s.beats).filter((b) => typeof b.energy === 'number');
    if (list.length < 3) return [];
    const e = list.map((b) => b.energy as number);
    const max = Math.max(...e);
    const min = Math.min(...e);
    const out: Finding[] = [];
    if (max - min < MIN_ENERGY_RANGE) out.push({ rule: 'energy-arc', level: 'warn', message: `Energy only moves between ${min.toFixed(2)} and ${max.toFixed(2)}. Give the film a quiet start, a peak and a landing.` });
    const peak = e.lastIndexOf(max);
    if (peak === 0) out.push({ rule: 'energy-arc', level: 'warn', message: 'The film peaks in its first beat and only falls after. Build to a climax later.', beat: list[0].id });
    if (peak === e.length - 1 && e.length > 3) out.push({ rule: 'energy-arc', level: 'warn', message: 'The film ends on its peak with no landing for the brand or the line.', beat: list[peak].id });
    return out;
  },
  'muted-autoplay': (s) => {
    const muted = s.platforms.some((p) => PLATFORMS[p]?.autoplayMuted);
    if (!muted) return [];
    const withCopy = s.beats.filter((b) => b.copy).length;
    return withCopy === 0 ? [{ rule: 'muted-autoplay', level: 'warn', message: 'These platforms autoplay muted, so the story needs on-screen words.' }] : [];
  },
  brand: (s) => (s.brand ? checkBrand(s.brand).map((i) => ({ rule: 'brand', level: i.level, message: `${i.field}: ${i.message}` })) : []),
};

export const checkFilm = (spec: FilmSpec, only?: readonly string[]): Finding[] =>
  Object.entries(RULES)
    .filter(([name]) => !only || only.includes(name))
    .flatMap(([, rule]) => rule(spec));

export const storyLine = (spec: FilmSpec): string[] => sorted(spec.beats).filter((b) => b.copy?.trim()).map((b) => plain(b.copy as string));

export const passes = (findings: readonly Finding[]): boolean => findings.every((f) => f.level !== 'error');
