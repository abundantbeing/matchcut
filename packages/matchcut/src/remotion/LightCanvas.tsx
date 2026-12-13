import { useLayoutEffect, useMemo, useRef, type CSSProperties } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import type { Brand, Palette } from '../brand/brand.js';
import type { Look, LookSpec } from '../looks/index.js';
import type { PostOptions } from '../post/post.js';
import { createStage, renderFrame, type Draw } from '../render/stage.js';

export type LightCanvasProps = {
  draw: Draw;
  look: LookSpec | Look;
  brand?: Brand;
  palette?: Palette;
  post?: PostOptions | false;
  width?: number;
  height?: number;
  frameOffset?: number;
  style?: CSSProperties;
};

export const LightCanvas = ({ draw, look, brand, palette, post, width, height, frameOffset = 0, style }: LightCanvasProps) => {
  const frame = useCurrentFrame();
  const video = useVideoConfig();
  const w = width ?? video.width;
  const h = height ?? video.height;
  const ref = useRef<HTMLCanvasElement>(null);
  const lookKey = JSON.stringify('paint' in look ? look.name : look);
  const stage = useMemo(() => createStage({ width: w, height: h, look, brand, palette }), [w, h, lookKey, brand, palette]);
  useLayoutEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    renderFrame(ctx, stage, frame + frameOffset, draw, post ?? {});
  }, [stage, frame, frameOffset, draw, post]);
  return <canvas ref={ref} width={w} height={h} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', ...style }} />;
};
