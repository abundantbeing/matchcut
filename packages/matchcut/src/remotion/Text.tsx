import type { CSSProperties } from 'react';
import { useCurrentFrame } from 'remotion';
import { clamp01, ease } from '../math/ease.js';
import { decode, splitWords, stagger } from '../type/text.js';

export type DecodeTextProps = { text: string; start?: number; duration?: number; glyphs?: string; seed?: number; style?: CSSProperties };

export const DecodeText = ({ text, start = 0, duration = 24, glyphs, seed, style }: DecodeTextProps) => {
  const frame = useCurrentFrame();
  const shown = decode(text, { frame, start, duration, glyphs, seed });
  return (
    <span style={{ whiteSpace: 'pre', ...style }}>
      {shown}
      <span style={{ visibility: 'hidden' }}>{text.slice(shown.length)}</span>
    </span>
  );
};

export type KineticLineProps = { text: string; start?: number; each?: number; duration?: number; rise?: number; blur?: number; style?: CSSProperties };

export const KineticLine = ({ text, start = 0, each = 3, duration = 14, rise = 0.6, blur = 10, style }: KineticLineProps) => {
  const frame = useCurrentFrame();
  const words = splitWords(text);
  const times = stagger(words.length, frame, start, each, duration, ease.expoOut);
  return (
    <span style={{ display: 'inline-block', ...style }}>
      {words.map((w, k) => {
        const t = times[k].t;
        if (/^\s+$/.test(w)) return <span key={k}>{w}</span>;
        return (
          <span key={k} style={{ display: 'inline-block', whiteSpace: 'pre', opacity: clamp01(t * 1.4), transform: `translateY(${(1 - t) * rise}em)`, filter: blur ? `blur(${(1 - t) * blur}px)` : undefined }}>
            {w}
          </span>
        );
      })}
    </span>
  );
};
