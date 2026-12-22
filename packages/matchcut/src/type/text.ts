import { clamp01, ease, type Ease } from '../math/ease.js';
import { hash } from '../math/hash.js';

export const SCRAMBLE_GLYPHS = '!<>-_\\/[]{}=+*^?#ABCDEFGHJKLMNPQRSTUVWXYZ0123456789';

export type DecodeOptions = { frame: number; start: number; duration: number; glyphs?: string; seed?: number; rate?: number };

export const decode = (text: string, o: DecodeOptions): string => {
  const glyphs = o.glyphs ?? SCRAMBLE_GLYPHS;
  const seed = o.seed ?? 1;
  const rate = o.rate ?? 2;
  const t = clamp01((o.frame - o.start) / Math.max(1, o.duration));
  if (t <= 0) return '';
  let out = '';
  const shown = Math.ceil(text.length * Math.min(1, t * 1.6));
  for (let k = 0; k < shown; k += 1) {
    const ch = text[k];
    const lock = (k + 1) / text.length;
    if (ch === ' ' || t >= lock) out += ch;
    else out += glyphs[Math.floor(hash(k, Math.floor(o.frame / rate), seed) * glyphs.length)];
  }
  return out;
};

export const typewriter = (text: string, frame: number, start: number, charsPerSecond = 28, fps = 30): string => {
  const n = Math.floor(((frame - start) / fps) * charsPerSecond);
  return text.slice(0, Math.max(0, Math.min(text.length, n)));
};

export const readingFrames = (text: string, fps = 30, wordsPerMinute = 180, minSeconds = 1.2): number => {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.ceil(Math.max(minSeconds, (words / wordsPerMinute) * 60 + 0.4) * fps);
};

export type Stagger = { index: number; t: number };

export const stagger = (count: number, frame: number, start: number, each: number, duration: number, curve: Ease = ease.out): Stagger[] =>
  Array.from({ length: count }, (_, index) => ({ index, t: curve(clamp01((frame - start - index * each) / Math.max(1, duration))) }));

export const splitWords = (text: string): string[] => text.split(/(\s+)/).filter((w) => w.length > 0);

export const splitGraphemes = (text: string): string[] => {
  const Seg = (Intl as unknown as { Segmenter?: new (l?: string, o?: { granularity: string }) => { segment: (s: string) => Iterable<{ segment: string }> } }).Segmenter;
  if (!Seg) return Array.from(text);
  return Array.from(new Seg(undefined, { granularity: 'grapheme' }).segment(text), (s) => s.segment);
};
