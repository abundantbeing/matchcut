import type { ReactNode } from 'react';
import { Sequence, useCurrentFrame } from 'remotion';
import { clamp01 } from '../math/ease.js';
import { beatFrameCount, toFrames, type Beat, type FilmSpec } from '../spec/film.js';

export const beatOf = (spec: FilmSpec, id: string): Beat => {
  const beat = spec.beats.find((b) => b.id === id);
  if (!beat) throw new Error(`matchcut: no beat "${id}" in "${spec.title}"`);
  return beat;
};

export const beatFrames = (spec: FilmSpec, id: string): { from: number; durationInFrames: number } => {
  const b = beatOf(spec, id);
  return { from: toFrames(spec, b.start), durationInFrames: beatFrameCount(spec, b) };
};

export const useBeat = (spec: FilmSpec, id: string) => {
  const frame = useCurrentFrame();
  const { from, durationInFrames } = beatFrames(spec, id);
  const local = frame - from;
  return { local, progress: clamp01(local / durationInFrames), active: local >= 0 && local < durationInFrames, from, durationInFrames };
};

export const BeatSequence = ({ spec, id, children, pad = 0 }: { spec: FilmSpec; id: string; children: ReactNode; pad?: number }) => {
  const { from, durationInFrames } = beatFrames(spec, id);
  return (
    <Sequence from={from - pad} durationInFrames={durationInFrames + pad * 2} name={id}>
      {children}
    </Sequence>
  );
};
