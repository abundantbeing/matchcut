import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';

const W = 1920;
const H = 1080;

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const inOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
export const outExpo = (k: number) => (k >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp(k)));
export const outQuart = (k: number) => 1 - Math.pow(1 - clamp(k), 4);
export const prog = (T: number, from: number, dur: number) => clamp((T - from) / Math.max(0.0001, dur));
export const bump = (T: number, at: number, half: number) => clamp(1 - Math.abs(T - at) / Math.max(0.001, half));

export type StagePose = {
  tiltY?: number;
  tiltX?: number;
  scale?: number;
  whipDir?: -1 | 0 | 1;
};

export const Stage3D: React.FC<{
  bg?: string;
  accent?: string;
  tiltY?: number;
  tiltX?: number;
  scale?: number;
  enterP?: number;
  whipX?: number;
  blur?: number;
  children: React.ReactNode;
}> = ({
  bg = '#050811',
  accent = '#3B82F6',
  tiltY = 0,
  tiltX = 0,
  scale = 1,
  enterP = 1,
  whipX = 0,
  blur = 0,
  children,
}) => {
  const is3D = Math.abs(tiltY) > 0.15 || Math.abs(tiltX) > 0.15 || scale < 0.995;
  return (
    <AbsoluteFill style={{ background: bg, overflow: 'hidden' }}>
      {is3D && (
        <>
          <AbsoluteFill
            style={{
              background: `radial-gradient(ellipse 70% 60% at 50% 50%, ${accent}2E 0%, rgba(5,8,17,0) 74%)`,
            }}
          />
          <svg width={W} height={H} style={{ position: 'absolute', inset: 0, opacity: 0.35 }}>
            <defs>
              <pattern id="mc-stage-grid" width="48" height="48" patternUnits="userSpaceOnUse">
                <path d="M 48 0 L 0 0 0 48" fill="none" stroke="rgba(148,163,184,0.16)" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width={W} height={H} fill="url(#mc-stage-grid)" />
          </svg>
        </>
      )}
      <AbsoluteFill
        style={{
          perspective: '1900px',
          perspectiveOrigin: '50% 50%',
          filter: blur > 0.35 ? `blur(${blur.toFixed(1)}px)` : undefined,
        }}
      >
        <AbsoluteFill
          style={{
            transform: `translateX(${whipX.toFixed(1)}px) scale(${(scale * (0.95 + 0.05 * enterP)).toFixed(4)}) rotateY(${tiltY.toFixed(2)}deg) rotateX(${tiltX.toFixed(2)}deg)`,
            transformOrigin: '50% 50%',
            borderRadius: is3D ? 18 : 0,
            overflow: 'hidden',
            boxShadow: is3D
              ? `0 40px 120px rgba(0,0,0,0.82), 0 0 0 1.5px ${accent}58, 0 0 54px ${accent}2A`
              : 'none',
          }}
        >
          {children}
        </AbsoluteFill>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export type UiSpotlightSpec = {
  shotId: string;
  from: number;
  to: number;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  color?: string;
  radius?: number;
  labelPos?: 'top-right' | 'top-left' | 'bottom-right';
};

export const UiSpotlight: React.FC<{
  spec: UiSpotlightSpec;
  T: number;
  rect: { x: number; y: number; w: number; h: number };
  monoFont: string;
}> = ({ spec, T, rect, monoFont }) => {
  if (T < spec.from || T >= spec.to) return null;
  const t = T - spec.from;
  const dur = spec.to - spec.from;
  const aIn = outExpo(prog(t, 0, 0.28));
  const aOut = 1 - prog(t, dur - 0.24, 0.24);
  const op = Math.min(aIn, aOut);
  const col = spec.color ?? '#60A5FA';
  const r = spec.radius ?? 12;
  const sheen = prog(t, 0.05, 0.66);
  const pulse = bump(t, 0.16, 0.32);
  const pos = spec.labelPos ?? 'top-right';
  const badgeStyle: React.CSSProperties =
    pos === 'bottom-right'
      ? { right: 12, bottom: -36 }
      : pos === 'top-left'
      ? { left: 12, top: -36 }
      : { right: 12, top: -36 };

  return (
    <div
      style={{
        position: 'absolute',
        left: rect.x,
        top: rect.y,
        width: rect.w,
        height: rect.h,
        borderRadius: r,
        border: `2px solid ${col}`,
        boxShadow: `0 0 0 1px rgba(5,8,17,0.7), 0 0 ${(22 + 22 * pulse).toFixed(0)}px ${col}66, inset 0 0 24px ${col}1E`,
        background: `linear-gradient(135deg, ${col}18 0%, ${col}06 55%, transparent 100%)`,
        opacity: op,
        pointerEvents: 'none',
      }}
    >
      {sheen > 0.01 && sheen < 0.99 && (
        <div style={{ position: 'absolute', inset: 0, borderRadius: r, overflow: 'hidden' }}>
          <div
            style={{
              position: 'absolute',
              top: '-25%',
              left: `${lerp(-35, 125, sheen).toFixed(1)}%`,
              width: '28%',
              height: '150%',
              transform: 'rotate(20deg)',
              background: `linear-gradient(90deg, transparent 0%, ${col}33 50%, transparent 100%)`,
            }}
          />
        </div>
      )}
      <div
        style={{
          position: 'absolute',
          ...badgeStyle,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          padding: '5px 12px',
          borderRadius: 7,
          background: '#050912',
          border: `1.5px solid ${col}`,
          fontFamily: monoFont,
          fontSize: 12.5,
          fontWeight: 700,
          letterSpacing: '0.13em',
          textTransform: 'uppercase',
          color: '#FFFFFF',
          whiteSpace: 'nowrap',
          boxShadow: '0 8px 24px rgba(0,0,0,0.72)',
          transform: `translateY(${((1 - aIn) * 6).toFixed(1)}px)`,
        }}
      >
        <span
          style={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            background: col,
            boxShadow: `0 0 8px ${col}`,
          }}
        />
        <span>{spec.label}</span>
      </div>
    </div>
  );
};

export type KineticSpec = {
  from: number;
  to: number;
  theme: 'dark' | 'accent' | 'paper';
  lines: string[];
  accentWord?: string;
  bigNumber?: string;
};

export const KineticCard: React.FC<{
  spec: KineticSpec;
  T: number;
  displayFont: string;
  accentColor?: string;
}> = ({ spec, T, displayFont, accentColor = '#2563EB' }) => {
  if (T < spec.from || T >= spec.to) return null;
  const dur = spec.to - spec.from;
  const t = T - spec.from;
  const leave = inOut(prog(t, dur - 0.20, 0.20));
  const bg = spec.theme === 'accent' ? accentColor : spec.theme === 'paper' ? '#F4F6FA' : '#060913';
  const fg = spec.theme === 'paper' ? '#090D16' : '#F8FAFC';
  const hi = spec.theme === 'accent' ? '#FFCD42' : spec.theme === 'paper' ? accentColor : '#7FB0FF';
  const gridCol =
    spec.theme === 'accent'
      ? 'rgba(255,255,255,0.10)'
      : spec.theme === 'paper'
      ? 'rgba(15,23,42,0.06)'
      : 'rgba(148,163,184,0.12)';

  const zoom = lerp(0.96, 1.045, prog(t, 0, dur)) + leave * 0.26;
  const blur = leave * 12;

  return (
    <AbsoluteFill style={{ background: bg, overflow: 'hidden', opacity: 1 - Math.pow(leave, 1.5) }}>
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <pattern id={`mc-kg-${spec.theme}`} width="56" height="56" patternUnits="userSpaceOnUse">
            <path d="M 56 0 L 0 0 0 56" fill="none" stroke={gridCol} strokeWidth="1" />
          </pattern>
        </defs>
        <rect width={W} height={H} fill={`url(#mc-kg-${spec.theme})`} />
      </svg>

      {spec.bigNumber && (
        <div
          style={{
            position: 'absolute',
            right: 84,
            bottom: -70,
            fontFamily: displayFont,
            fontWeight: 780,
            fontSize: 420,
            lineHeight: 0.85,
            letterSpacing: '-0.05em',
            color: spec.theme === 'paper' ? `${accentColor}16` : 'rgba(255,255,255,0.08)',
            transform: `translateY(${((1 - outExpo(prog(t, 0, 0.42))) * 76).toFixed(1)}px)`,
            pointerEvents: 'none',
          }}
        >
          {spec.bigNumber}
        </div>
      )}

      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          transform: `scale(${zoom.toFixed(4)})`,
          filter: blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : undefined,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, padding: '0 100px' }}>
          {spec.lines.map((line, li) => {
            const k = outExpo(prog(t, 0.05 + li * 0.12, 0.32));
            const words = line.split(' ');
            return (
              <div key={li} style={{ overflow: 'hidden', padding: '4px 12px' }}>
                <div
                  style={{
                    fontFamily: displayFont,
                    fontWeight: 760,
                    fontSize: spec.lines.length > 1 ? 142 : 164,
                    lineHeight: 0.96,
                    letterSpacing: '-0.038em',
                    textAlign: 'center',
                    color: fg,
                    transform: `translateY(${((1 - k) * 140).toFixed(1)}px)`,
                    opacity: clamp(k * 1.5),
                  }}
                >
                  {words.map((w, wi) => {
                    const isAcc =
                      spec.accentWord &&
                      w.replace(/[.,!?]/g, '').toLowerCase() === spec.accentWord.toLowerCase();
                    return (
                      <span
                        key={wi}
                        style={{
                          color: isAcc ? hi : fg,
                          marginRight: wi < words.length - 1 ? '0.24em' : 0,
                        }}
                      >
                        {w}
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })}
          <div
            style={{
              marginTop: 18,
              width: 320 * outExpo(prog(t, 0.14, 0.40)),
              height: 4,
              borderRadius: 2,
              background: hi,
            }}
          />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export type CascadeCard = {
  file: string;
  label: string;
  x: number;
  y: number;
  z: number;
  ry: number;
  rx: number;
  rz: number;
  delay: number;
  hero?: boolean;
};

export const DepthCascade3D: React.FC<{
  T: number;
  from: number;
  to: number;
  cards: CascadeCard[];
  monoFont: string;
  bg?: string;
  accent?: string;
}> = ({ T, from, to, cards, monoFont, bg = '#050811', accent = '#3B82F6' }) => {
  if (T < from || T >= to) return null;
  const dur = to - from;
  const t = T - from;
  const fan = outExpo(prog(t, 0, 0.86));
  const rec = inOut(prog(t, dur - 0.80, 0.80));
  const camRotY = lerp(-10, 9, prog(t, 0, dur));
  const camRotX = lerp(8, -2, prog(t, 0, dur)) + rec * 10;

  return (
    <AbsoluteFill style={{ background: bg, overflow: 'hidden', opacity: 1 - Math.pow(rec, 1.35) }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 64% 58% at 50% 50%, ${accent}44 0%, rgba(5,8,17,0) 76%)`,
        }}
      />
      <AbsoluteFill
        style={{
          perspective: '1700px',
          perspectiveOrigin: '50% 50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          filter: rec > 0.05 ? `blur(${(rec * 10).toFixed(1)}px)` : undefined,
        }}
      >
        <div
          style={{
            position: 'relative',
            width: 0,
            height: 0,
            transformStyle: 'preserve-3d',
            transform: `rotateY(${camRotY.toFixed(2)}deg) rotateX(${camRotX.toFixed(2)}deg) scale(${(0.92 + 0.14 * fan - rec * 0.24).toFixed(4)})`,
          }}
        >
          {cards.map((card) => {
            const k = outExpo(prog(t, card.delay, 0.56));
            const spread = card.hero ? 0 : fan * (1 - rec * 0.35);
            const tx = card.x * spread;
            const ty = card.y * spread;
            const tz = card.hero ? lerp(-220, 72, k) - rec * 260 : card.z * fan - rec * 180;
            const cw = card.hero ? 760 : 540;
            const ch = Math.round(cw * 0.5625);
            return (
              <div
                key={card.label}
                style={{
                  position: 'absolute',
                  left: -cw / 2,
                  top: -ch / 2,
                  width: cw,
                  height: ch,
                  borderRadius: 16,
                  overflow: 'hidden',
                  background: '#0B0E14',
                  border: `${card.hero ? 2.2 : 1.5}px solid ${card.hero ? accent : 'rgba(148,163,184,0.38)'}`,
                  boxShadow: card.hero
                    ? `0 40px 110px rgba(0,0,0,0.88), 0 0 60px ${accent}44`
                    : '0 26px 70px rgba(0,0,0,0.75)',
                  opacity: clamp(k * 1.5),
                  transform: `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, ${tz.toFixed(1)}px) rotateY(${card.ry.toFixed(1)}deg) rotateX(${card.rx.toFixed(1)}deg) rotateZ(${card.rz.toFixed(1)}deg)`,
                }}
              >
                <Img src={staticFile(card.file)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                <div
                  style={{
                    position: 'absolute',
                    left: 14,
                    bottom: 14,
                    padding: '5px 12px',
                    borderRadius: 7,
                    background: 'rgba(6,10,20,0.92)',
                    border: `1px solid ${card.hero ? '#FFCD42' : accent}`,
                    fontFamily: monoFont,
                    fontSize: 12.5,
                    fontWeight: 700,
                    letterSpacing: '0.14em',
                    color: card.hero ? '#FFCD42' : '#DCE9FF',
                  }}
                >
                  {card.label}
                </div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const OpticalBloom: React.FC<{ T: number; hits: number[]; color?: string }> = ({
  T,
  hits,
  color = '#60A5FA',
}) => {
  let a = 0;
  for (const h of hits) {
    a = Math.max(a, Math.pow(bump(T, h, 0.15), 2.0));
  }
  if (a <= 0.01) return null;
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse 75% 75% at 50% 50%, rgba(255,255,255,0.65) 0%, ${color}55 38%, rgba(0,0,0,0) 76%)`,
        opacity: a * 0.56,
        mixBlendMode: 'screen',
        pointerEvents: 'none',
      }}
    />
  );
};
