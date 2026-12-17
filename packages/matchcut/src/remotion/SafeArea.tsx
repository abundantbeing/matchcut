import { createContext, useContext, type CSSProperties, type ReactNode } from 'react';
import { AbsoluteFill, useVideoConfig } from 'remotion';
import { clamp } from '../math/ease.js';
import { EDGE_MARGIN, safeRect, type FormatName, type PlatformName } from '../spec/platforms.js';

export type Rect = { x: number; y: number; w: number; h: number };

const SafeContext = createContext<Rect | null>(null);

const formatFor = (width: number, height: number): FormatName => {
  const r = width / height;
  if (r > 1.3) return 'landscape';
  if (r > 0.95) return 'square';
  if (r > 0.7) return 'portrait';
  return 'vertical';
};

export const useSafeRect = (): Rect => {
  const ctx = useContext(SafeContext);
  const { width, height } = useVideoConfig();
  if (ctx) return ctx;
  const m = EDGE_MARGIN;
  return { x: width * m, y: height * m, w: width * (1 - 2 * m), h: height * (1 - 2 * m) };
};

export const SafeArea = ({ platforms = [], margin, children }: { platforms?: PlatformName[]; margin?: number; children: ReactNode }) => {
  const { width, height } = useVideoConfig();
  const rect = safeRect({ name: formatFor(width, height), width, height }, platforms, margin);
  return <SafeContext.Provider value={rect}>{children}</SafeContext.Provider>;
};

export const keepInside = (box: Rect, safe: Rect): Rect => {
  const w = Math.min(box.w, safe.w);
  const h = Math.min(box.h, safe.h);
  return { x: clamp(box.x, safe.x, safe.x + safe.w - w), y: clamp(box.y, safe.y, safe.y + safe.h - h), w, h };
};

export const SafeGuides = ({ color = 'rgba(255,0,80,0.6)' }: { color?: string }) => {
  const r = useSafeRect();
  const style: CSSProperties = { position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h, outline: `2px dashed ${color}` };
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div style={style} />
    </AbsoluteFill>
  );
};
