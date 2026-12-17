import type { CSSProperties, ReactNode } from 'react';
import type { Palette } from '../brand/brand.js';
import { css } from '../math/color.js';
import { ease, clamp01 } from '../math/ease.js';
import { keepInside, useSafeRect, type Rect } from './SafeArea.js';

export type GlassPanelProps = {
  box: Rect;
  palette: Palette;
  progress?: number;
  title?: string;
  children?: ReactNode;
  tone?: 'brand' | 'accent' | 'danger';
  style?: CSSProperties;
};

export const GlassPanel = ({ box, palette, progress = 1, title, children, tone = 'brand', style }: GlassPanelProps) => {
  const safe = useSafeRect();
  const r = keepInside(box, safe);
  const t = ease.out(clamp01(progress));
  const edge = tone === 'danger' ? palette.danger : tone === 'accent' ? palette.accent : palette.primary;
  return (
    <div
      style={{
        position: 'absolute',
        left: r.x,
        top: r.y,
        width: r.w,
        height: r.h,
        opacity: t,
        transform: `translateY(${(1 - t) * 24}px) scale(${0.96 + 0.04 * t})`,
        background: css(palette.bg, 0.55),
        backdropFilter: 'blur(14px)',
        border: `1px solid ${css(edge, 0.55)}`,
        boxShadow: `0 0 0 1px ${css(edge, 0.12)} inset, 0 24px 80px ${css(palette.bg, 0.6)}`,
        borderRadius: 14,
        color: css(palette.ink),
        overflow: 'hidden',
        ...style,
      }}
    >
      {title ? (
        <div style={{ padding: '14px 18px', fontSize: 15, letterSpacing: '0.12em', textTransform: 'uppercase', color: css(edge), borderBottom: `1px solid ${css(edge, 0.25)}` }}>{title}</div>
      ) : null}
      <div style={{ padding: 18 }}>{children}</div>
    </div>
  );
};
