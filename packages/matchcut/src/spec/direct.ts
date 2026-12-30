import type { Brand } from '../brand/brand.js';
import type { MoveName } from '../camera/grammar.js';
import { rng } from '../math/hash.js';
import type { Beat, BeatKind, FilmSpec, TransitionKind } from './film.js';
import type { FormatName, PlatformName } from './platforms.js';

export const ACTIONS = ['calm', 'tension', 'impact', 'release', 'travel', 'transform', 'reveal', 'settle', 'lockup'] as const;

export type Action = (typeof ACTIONS)[number];

export const ACTION_ENERGY: Record<Action, number> = { calm: 0.2, tension: 0.55, impact: 1, release: 0.85, travel: 0.75, transform: 0.6, reveal: 0.5, settle: 0.3, lockup: 0.4 };

const PACE: Record<Action, number> = { calm: 1.25, tension: 1.1, impact: 0.55, release: 1, travel: 0.9, transform: 1, reveal: 1.15, settle: 1.1, lockup: 1.35 };

export const MOVES: Record<Action, readonly MoveName[]> = {
  calm: ['drift', 'orbit', 'hold', 'rise'],
  tension: ['creep', 'push-in', 'dutch'],
  impact: ['crash-zoom', 'shake'],
  release: ['crane-back', 'pull-out', 'orbit-fast'],
  travel: ['rush-through', 'fly-by', 'orbit-fast'],
  transform: ['orbit', 'push-in', 'rise'],
  reveal: ['crane-back', 'pull-out', 'orbit', 'rise'],
  settle: ['drift', 'pull-out', 'hold'],
  lockup: ['push-in', 'hold', 'drift'],
};

type Weights = Partial<Record<TransitionKind, number>>;

const OUT_OF: Record<Action, Weights> = {
  calm: { match: 3, dissolve: 0.6, iris: 1, burn: 1.5, shape: 1, glitch: 1 },
  tension: { match: 2, smash: 2, glitch: 1.5, whip: 1, iris: 1 },
  impact: { shockwave: 4, shatter: 3, burn: 2, warp: 1.5 },
  release: { warp: 3, shockwave: 2, whip: 2, match: 1.5 },
  travel: { warp: 3, whip: 3, match: 2, zoom: 1.5 },
  transform: { match: 4, shape: 2, glyph: 2, glitch: 1.5, dissolve: 1 },
  reveal: { iris: 1, burn: 2.5, match: 2, shape: 1.5, zoom: 1.5, warp: 1 },
  settle: { burn: 2, iris: 2, dissolve: 2, match: 2, shape: 2 },
  lockup: { burn: 1, dissolve: 1 },
};

const INTO: Record<Action, Weights> = {
  calm: { dissolve: 1, burn: 1 },
  tension: { match: 1, glitch: 1 },
  impact: { smash: 5, match: 2, glitch: 1, cut: 1.5 },
  release: { shockwave: 2, shatter: 2 },
  travel: { warp: 2, whip: 1.5 },
  transform: { match: 2, shape: 1 },
  reveal: { iris: 1.5, shatter: 1.5, burn: 1 },
  settle: { dissolve: 1.5, burn: 1 },
  lockup: { shape: 2, match: 1.5, burn: 1.5, zoom: 1.5, warp: 1.2, glitch: 0.8 },
};

export const WHY: Record<TransitionKind, string> = {
  cut: 'a hard cut on the action, so the hit lands on the frame',
  continue: 'one unbroken take: the camera carries straight on into the next beat, so nothing needs covering',
  iris: 'the next shot opens from the subject',
  shape: 'the next shot opens through the subject\'s own outline',
  zoom: 'the camera dives into the subject and comes out in the next shot',
  glyph: 'the picture breaks into type and rebuilds as the next shot',
  wipe: 'a lit edge sweeps the next shot in',
  whip: 'the camera\'s momentum carries into the next shot',
  dissolve: 'one image settles into the next',
  smash: 'the punch-in peaks on a flash and the next shot lands with a jolt',
  shockwave: 'the blast front sweeps out and leaves the next shot behind it',
  shatter: 'the frame breaks from the impact point and its pieces fly past',
  warp: 'speed stretches the frame into streaks that resolve into the next shot',
  match: 'the subject keeps its place and size while the world around it changes',
  glitch: 'the signal tears and reassembles as the next shot',
  burn: 'light overexposes the frame and the next shot burns in',
};

export type Card = { id: string; name: string; ask: string; joins?: readonly TransitionKind[]; moves?: readonly MoveName[] };

export const CARDS: readonly Card[] = [
  { id: 'scale-jump', name: 'Scale jump', ask: 'Open a thousand times too close or too far, then snap to the true scale.', joins: ['match', 'warp'], moves: ['pull-out'] },
  { id: 'camera-is-debris', name: 'The camera is a piece of it', ask: 'Mount the camera on something that moves through the event, so the viewer rides it.', joins: ['whip', 'warp', 'shatter'], moves: ['rush-through', 'fly-by'] },
  { id: 'one-take', name: 'One continuous take', ask: 'Hide every join inside motion so the film reads as one unbroken shot.', joins: ['match', 'warp', 'whip'] },
  { id: 'rewind', name: 'Show the end first', ask: 'Open on the aftermath, then rewind fast to how it began.', joins: ['glitch', 'warp'] },
  { id: 'subject-is-type', name: 'The subject becomes the words', ask: 'Let the main object turn into the line of copy, or the copy into the object.', joins: ['shape', 'glyph', 'match'] },
  { id: 'inside-out', name: 'Start inside', ask: 'Begin inside the object and pull out until we see what it is.', joins: ['iris', 'match'], moves: ['pull-out', 'crane-back'] },
  { id: 'freeze-release', name: 'Freeze, then release', ask: 'Stop time at the peak, hold one breath, then release at full speed.', joins: ['smash', 'shockwave'] },
  { id: 'rhyme', name: 'Shape rhyme', ask: 'Pick one shape and make every shot contain it, so each join is a match on that shape.', joins: ['match', 'shape', 'iris'] },
  { id: 'wrong-material', name: 'Wrong material', ask: 'Make the solid thing behave like liquid, glass or sand at the turning point.', joins: ['shatter', 'burn'] },
  { id: 'witness', name: 'A tiny witness', ask: 'Show the event from something small that is watching it.', moves: ['rise', 'creep'] },
  { id: 'plan-view', name: 'Map, then ground', ask: 'Start in a flat overhead plan view and drop to eye level at the turn.', joins: ['zoom', 'warp'], moves: ['rise'] },
  { id: 'echo', name: 'Echo', ask: 'Repeat the opening shot at the end, changed by what happened.', joins: ['match', 'burn'] },
  { id: 'countdown', name: 'Countdown', ask: 'Build the film around a number falling to zero.', joins: ['smash', 'glitch', 'cut'] },
  { id: 'negative-space', name: 'Negative space', ask: 'Make the subject the hole: show what is missing where it was.', joins: ['shape', 'iris'] },
  { id: 'one-colour', name: 'One colour breaks', ask: 'Keep the film in one or two tones and let a single colour appear only at the climax.', joins: ['burn', 'shockwave'] },
  { id: 'long-hold', name: 'Long hold, then everything', ask: 'Hold one quiet image longer than feels safe, then let everything happen at once.', joins: ['smash', 'shatter'], moves: ['hold', 'crash-zoom'] },
  { id: 'type-feels-it', name: 'The words feel it', ask: 'Let the on-screen type react to the physics: shake, break, scatter or bend with the event.', joins: ['glitch', 'shatter'] },
  { id: 'silhouette', name: 'Edges only', ask: 'Light only the outline of the subject until the reveal fills it in.', joins: ['burn', 'iris'] },
  { id: 'opposite-pace', name: 'Opposite pace', ask: 'Play the violent part slowly and the calm part fast.', joins: ['dissolve', 'whip'] },
  { id: 'many-become-one', name: 'Many become one', ask: 'Show a crowd of small things that gather into the subject, or the subject breaking into a crowd.', joins: ['shatter', 'match'] },
  { id: 'interface-world', name: 'The interface is the world', ask: 'Treat a screen, cursor or panel as a landscape the camera can fly through.', joins: ['zoom', 'warp', 'glitch'], moves: ['rush-through', 'fly-by'] },
  { id: 'impossible-camera', name: 'Impossible camera', ask: 'Move the camera through a solid wall, a screen or the subject itself.', joins: ['warp', 'match'], moves: ['rush-through'] },
  { id: 'heartbeat', name: 'Pulse', ask: 'Give the film a pulse: the subject throbs, and each beat lands a cut.', joins: ['smash', 'cut', 'shockwave'] },
  { id: 'before-after', name: 'Split time', ask: 'Show before and after in the same frame, divided by the moving edge of the change.', joins: ['shockwave', 'wipe'] },
  { id: 'ask-first', name: 'Ask first', ask: 'Open on a plain question the viewer cannot answer yet, spend the film answering it, and end on the answer.', joins: ['match', 'zoom'] },
  { id: 'one-number', name: 'One true number', ask: 'Make one real number the hero: count it up, set it huge with its unit small beside it, and let the last beat say what it means.', joins: ['smash', 'match', 'cut'] },
  { id: 'made-of-it', name: 'Words made of the world', ask: 'Build each word out of what the scene is made of, so a line in ice melts and a line in stone cracks.', joins: ['shatter', 'burn', 'match'] },
  { id: 'one-sentence', name: 'One sentence, many shots', ask: 'Spread one sentence across the beats, two or three words a shot, and land its last word on the payoff.', joins: ['match', 'wipe', 'whip'] },
  { id: 'too-close', name: 'Too close', ask: 'Cut to the smallest real detail of the subject, almost touching the lens, with everything else melted soft.', joins: ['match', 'zoom'], moves: ['creep', 'push-in'] },
  { id: 'something-we-know', name: 'Something we know', ask: 'Stand the subject beside something everyone knows the size of, so the number turns into a feeling.', joins: ['match', 'dissolve'], moves: ['crane-back', 'pull-out'] },
  { id: 'evidence-draws', name: 'The evidence draws itself', ask: 'Let the proof build on screen: a route grows along the ground, a count climbs, a graph fills while the camera moves.', joins: ['continue', 'match'] },
  { id: 'ink-on-paper', name: 'Ink on paper', ask: 'Set the flat beats (type, plans, lines) in dark ink on a bright paper ground, and keep the dark ground for the lit 3D beats, so every switch between them lands.', joins: ['wipe', 'cut'] },
  { id: 'callback', name: 'Same words, new meaning', ask: 'Say the opening line again at the end, so the film has changed what it means.', joins: ['match', 'dissolve'] },
];

export const drawCards = (seed: number, count = 2): Card[] => {
  const r = rng(seed * 7919 + 13);
  const pool = [...CARDS];
  const out: Card[] = [];
  while (out.length < Math.min(count, pool.length)) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  return out;
};

export type ConceptBeat = {
  id: string;
  action: Action;
  idea: string;
  kind?: BeatKind;
  name?: string;
  copy?: string;
  source?: string;
  sound?: string;
  weight?: number;
  showsBrand?: boolean;
  look?: string;
  out?: TransitionKind;
  move?: MoveName;
  subject?: string;
};

export type Concept = {
  title: string;
  claim: string;
  prompt: string;
  beats: ConceptBeat[];
  look?: string;
  seed?: number;
  duration?: number;
  fps?: number;
  format?: FormatName;
  platforms?: PlatformName[];
  brand?: Brand;
  url?: string;
  bpm?: number;
  cards?: readonly string[];
  avoid?: readonly TransitionKind[];
  masks?: boolean;
};

export type Join = { from: string; to: string; kind: TransitionKind; frames: number; ramp: number; why: string; options: TransitionKind[] };

export type Direction = { spec: FilmSpec; seed: number; cards: Card[]; joins: Join[]; moves: Record<string, MoveName> };

export const HOOK_LEAD = 2.8;

const KIND_FOR: Record<Action, BeatKind> = { calm: 'hook', tension: 'problem', impact: 'reveal', release: 'reveal', travel: 'feature', transform: 'feature', reveal: 'reveal', settle: 'proof', lockup: 'brand' };

const BASE_FRAMES: Partial<Record<TransitionKind, number>> = { cut: 0, continue: 0, iris: 16, shape: 22, zoom: 14, glyph: 18, wipe: 14, whip: 8, dissolve: 12, smash: 12, shockwave: 20, shatter: 26, warp: 16, match: 14, glitch: 10, burn: 16 };

const pickWeighted = <T extends string>(r: () => number, weights: Partial<Record<T, number>>): T => {
  const list = Object.entries(weights).filter(([, w]) => (w as number) > 0) as [T, number][];
  const total = list.reduce((s, [, w]) => s + w, 0);
  let x = r() * total;
  for (const [k, w] of list) {
    x -= w;
    if (x <= 0) return k;
  }
  return list[list.length - 1][0];
};

export const SAME_SUBJECT: Partial<Record<TransitionKind, number>> = { match: 3, zoom: 1.6, smash: 1.3, glitch: 1.2, iris: 0, shape: 0, glyph: 0, wipe: 0.4, dissolve: 0 };

export const joinOptions = (from: Action, to: Action, look = 'smooth', cards: readonly Card[] = [], sameSubject = false): Weights => {
  const w: Weights = {};
  for (const [k, v] of Object.entries(OUT_OF[from])) w[k as TransitionKind] = (w[k as TransitionKind] ?? 0) + (v as number);
  for (const [k, v] of Object.entries(INTO[to])) w[k as TransitionKind] = (w[k as TransitionKind] ?? 0) + (v as number);
  const textured = look === 'ascii' || look === 'dither' || look === 'pixel' || look === 'halftone';
  if (w.glyph) w.glyph = look === 'ascii' ? w.glyph * 1.5 : 0;
  if (w.glitch) w.glitch *= textured ? 1.6 : 0.6;
  if (w.burn) w.burn *= textured ? 0.7 : 1.3;
  for (const c of cards) for (const k of c.joins ?? []) if (w[k] !== undefined) w[k] = (w[k] as number) * 1.8;
  if (sameSubject) {
    w.match = Math.max(w.match ?? 0, 0.6);
    for (const [k, v] of Object.entries(SAME_SUBJECT)) if (w[k as TransitionKind] !== undefined) w[k as TransitionKind] = (w[k as TransitionKind] as number) * (v as number);
  }
  return w;
};

export const textSeed = (text: string): number => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
};

export const newSeed = (): number => (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;

export const direct = (c: Concept): Direction => {
  if (!c.beats.length) throw new Error('matchcut: direct() needs at least one beat.');
  for (const b of c.beats) if (!ACTIONS.includes(b.action)) throw new Error(`matchcut: beat "${b.id}" has action "${b.action}". Use one of ${ACTIONS.join(', ')}.`);
  const seed = c.seed ?? newSeed();
  const mixed = (seed ^ textSeed(c.prompt)) >>> 0;
  const r = rng(mixed);
  const cards = c.cards ? CARDS.filter((k) => c.cards!.includes(k.id)) : drawCards(mixed, 2);
  const fps = c.fps ?? 30;
  const duration = c.duration ?? 12;
  const look = c.look ?? 'smooth';
  const raw = c.beats.map((b) => PACE[b.action] * (b.weight ?? 1) * (0.82 + r() * 0.36));
  const minRead = c.beats.map((b) => (b.copy ? b.copy.trim().split(/\s+/).length / 3 + 0.6 : 0.5));
  const sum = raw.reduce((s, x) => s + x, 0);
  const secs = raw.map((x, k) => Math.max(minRead[k], (x / sum) * duration));
  const scaleBack = duration / secs.reduce((s, x) => s + x, 0);
  const frames = secs.map((s, k) => Math.max(Math.round(minRead[k] * fps), Math.round(s * scaleBack * fps)));
  const kinds = c.beats.map((b, k) => b.kind ?? (k === c.beats.length - 1 && k > 0 ? 'end' : KIND_FOR[b.action]));
  const hook = kinds.findIndex((kd, k) => kd === 'hook' || (kd !== 'cover' && (c.beats[k].copy || !c.beats[k].kind)));
  if (hook >= 0 && !c.beats[hook].kind && kinds[hook] !== 'end') kinds[hook] = 'hook';
  const before = frames.slice(0, Math.max(0, hook)).reduce((s, x) => s + x, 0);
  const cap = Math.round(HOOK_LEAD * fps);
  if (hook > 0 && before > cap) {
    const after = frames.slice(hook).reduce((s, x) => s + x, 0);
    for (let k = 0; k < hook; k += 1) frames[k] = Math.max(Math.round(minRead[k] * fps), Math.floor((frames[k] * cap) / before));
    const spare = before - frames.slice(0, hook).reduce((s, x) => s + x, 0);
    for (let k = hook; k < frames.length; k += 1) frames[k] += Math.round((spare * frames[k]) / after);
  }
  const used: Partial<Record<TransitionKind, number>> = {};
  const joins: Join[] = [];
  const moves: Record<string, MoveName> = {};
  const beats: Beat[] = [];
  let at = 0;
  c.beats.forEach((b, k) => {
    const moveBias = cards.flatMap((cd) => cd.moves ?? []).filter((m) => MOVES[b.action].includes(m));
    const options = [...MOVES[b.action], ...moveBias];
    const move = b.move ?? options[Math.floor(r() * options.length)];
    moves[b.id] = move;
    let out: TransitionKind | undefined;
    const next = c.beats[k + 1];
    if (next) {
      const w = joinOptions(b.action, next.action, b.look ?? look, cards, !!b.subject && b.subject === next.subject);
      const last = joins.at(-1)?.kind;
      for (const kind of c.avoid ?? []) delete w[kind];
      if (!c.masks) delete w.shape;
      for (const kind of Object.keys(w) as TransitionKind[]) {
        w[kind] = (w[kind] as number) * 0.3 ** (used[kind] ?? 0);
        if (kind === last) w[kind] = 0;
      }
      out = b.out ?? pickWeighted(r, w);
      used[out] = (used[out] ?? 0) + 1;
      const e = (ACTION_ENERGY[b.action] + ACTION_ENERGY[next.action]) / 2;
      const len = Math.round((BASE_FRAMES[out] ?? 12) * (1.25 - 0.5 * e) * (0.85 + r() * 0.3));
      const ramp = out === 'smash' || out === 'warp' || out === 'whip' ? 1.8 + r() * 1.2 : e > 0.7 ? 1 + r() * 0.6 : 1;
      joins.push({ from: b.id, to: next.id, kind: out, frames: len, ramp: Math.round(ramp * 100) / 100, why: WHY[out], options: Object.keys(w).filter((kk) => (w[kk as TransitionKind] as number) > 0) as TransitionKind[] });
    }
    const start = Math.round((at / fps) * 1000) / 1000;
    at += frames[k];
    const dur = Math.round((Math.round((at / fps) * 1000) / 1000 - start) * 1000) / 1000;
    beats.push({
      id: b.id,
      kind: kinds[k],
      start,
      duration: dur,
      name: b.name,
      copy: b.copy,
      source: b.source,
      shows: b.idea,
      sound: b.sound,
      showsBrand: b.showsBrand,
      look: b.look,
      camera: move,
      out,
      carries: out ? WHY[out] : undefined,
      action: b.action,
      energy: ACTION_ENERGY[b.action],
      notes: b.idea,
    });
  });
  const spec: FilmSpec = {
    title: c.title,
    claim: c.claim,
    fps,
    format: c.format ?? 'landscape',
    platforms: c.platforms ?? ['site'],
    beats,
    brand: c.brand,
    url: c.url,
    bpm: c.bpm,
    seed,
  };
  return { spec, seed, cards, joins, moves };
};

export const joinPlan = (d: Direction): Record<string, { kind: TransitionKind; frames: number; ramp: number; seed: number }> =>
  Object.fromEntries(d.joins.map((j, k) => [j.from, { kind: j.kind, frames: j.frames, ramp: j.ramp, seed: (d.seed + k * 977) % 100000 }]));
