import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import tl from './tl.json';

const W = 1920;
const H = 1080;

export type CoverCard = {
  file: string;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  rx?: number;
  ry?: number;
  rz?: number;
  tz?: number;
  opacity?: number;
  hero?: boolean;
};

export type CoverSpec = {
  tag?: string;
  version?: string;
  title?: string;
  subtitle?: string;
  accent?: string;
  mark?: string;
  pills?: string[];
  badge?: string;
  footer?: string;
  hold?: number;
  cards?: CoverCard[];
};

const BG = tl.look.bg;
const GLOW = tl.look.glow;
const DISPLAY = tl.look.display;
const MONO = tl.look.mono;
const COVER: CoverSpec = (tl as unknown as { cover?: CoverSpec }).cover ?? {};

export const CoverPoster: React.FC = () => {
  const accent = COVER.accent ?? GLOW;
  const title = COVER.title ?? tl.end?.name ?? 'PRODUCT';
  const subtitle = COVER.subtitle ?? tl.end?.fact ?? '';
  const tag = COVER.tag ?? 'STUDIO LAUNCH';
  const version = COVER.version ?? '';
  const pills = COVER.pills ?? [];
  const cards = COVER.cards ?? [];
  const footer = COVER.footer ?? tl.end?.install ?? '';

  return (
    <AbsoluteFill style={{ background: BG, overflow: 'hidden' }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 54% 62% at 72% 48%, ${accent}44 0%, rgba(10,16,38,0.22) 48%, rgba(0,0,0,0) 76%), radial-gradient(ellipse 40% 46% at 18% 36%, ${accent}28 0%, rgba(0,0,0,0) 68%)`,
        }}
      />

      <svg width={W} height={H} style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 0.55 }}>
        <defs>
          <pattern id="mc-cover-grid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M 48 0 L 0 0 0 48" fill="none" stroke="rgba(148,163,184,0.14)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width={W} height={H} fill="url(#mc-cover-grid)" />
      </svg>

      {cards.length > 0 && (
        <div
          style={{
            position: 'absolute',
            right: -56,
            top: 0,
            width: 1080,
            height: H,
            perspective: '1850px',
            perspectiveOrigin: '48% 50%',
          }}
        >
          {cards.map((card, idx) => {
            const cw = card.w ?? (card.hero ? 880 : 780);
            const ch = card.h ?? Math.round(cw * 0.5625);
            const cx = card.x ?? (card.hero ? 116 : idx === 0 ? 250 : 186);
            const cy = card.y ?? (card.hero ? 242 : idx === 0 ? 82 : 532);
            const rx = card.rx ?? (card.hero ? 4.5 : 7);
            const ry = card.ry ?? (card.hero ? -14 : -19);
            const rz = card.rz ?? (card.hero ? 0 : idx === 0 ? 2 : -1.5);
            const tz = card.tz ?? (card.hero ? 42 : idx === 0 ? -130 : -55);
            return (
              <div
                key={`${card.file}-${idx}`}
                style={{
                  position: 'absolute',
                  left: cx,
                  top: cy,
                  width: cw,
                  height: ch,
                  borderRadius: card.hero ? 20 : 16,
                  overflow: 'hidden',
                  border: `${card.hero ? 2 : 1.5}px solid ${card.hero ? accent : 'rgba(148,163,184,0.38)'}`,
                  boxShadow: card.hero
                    ? `0 44px 120px rgba(0,0,0,0.88), 0 0 64px ${accent}44`
                    : '0 32px 90px rgba(0,0,0,0.80)',
                  transform: `rotateY(${ry}deg) rotateX(${rx}deg) rotateZ(${rz}deg) translateZ(${tz}px)`,
                  opacity: card.opacity ?? (card.hero ? 1 : 0.86),
                  background: '#090D16',
                }}
              >
                <Img
                  src={staticFile(card.file)}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
            );
          })}

          {COVER.badge && (
            <div
              style={{
                position: 'absolute',
                left: 96,
                top: 188,
                padding: '10px 18px',
                borderRadius: 12,
                background: 'rgba(8,12,24,0.94)',
                border: `1.5px solid ${accent}`,
                boxShadow: `0 14px 36px rgba(0,0,0,0.68), 0 0 24px ${accent}44`,
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                fontFamily: MONO,
                fontSize: 15,
                fontWeight: 700,
                letterSpacing: '0.1em',
                color: '#F8FAFC',
              }}
            >
              <span
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: '50%',
                  background: '#34D399',
                  boxShadow: '0 0 10px #34D399',
                }}
              />
              <span>{COVER.badge}</span>
            </div>
          )}
        </div>
      )}

      <div
        style={{
          position: 'absolute',
          left: 82,
          top: 0,
          bottom: 0,
          width: cards.length > 0 ? 790 : 1480,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'flex-start',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 12,
            padding: '8px 16px',
            borderRadius: 9,
            background: 'rgba(15,23,44,0.90)',
            border: `1px solid ${accent}88`,
            fontFamily: MONO,
            fontSize: 15,
            fontWeight: 700,
            letterSpacing: '0.18em',
            color: '#DCE9FF',
            marginBottom: 28,
          }}
        >
          <span>{tag}</span>
          {version && (
            <>
              <span style={{ opacity: 0.45 }}>·</span>
              <span style={{ color: '#FFCD42' }}>{version}</span>
            </>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
          {COVER.mark && (
            <div
              style={{
                width: 142,
                height: 142,
                borderRadius: 30,
                background: 'linear-gradient(145deg, #161E31 0%, #0D121D 100%)',
                border: `1.5px solid ${accent}88`,
                boxShadow: `0 24px 66px rgba(0,0,0,0.75), 0 0 38px ${accent}38`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                overflow: 'hidden',
              }}
            >
              <Img src={staticFile(COVER.mark)} style={{ width: 96, height: 96, objectFit: 'contain' }} />
            </div>
          )}

          <div
            style={{
              fontFamily: DISPLAY,
              fontWeight: 760,
              fontSize: cards.length > 0 ? 104 : 132,
              lineHeight: 0.94,
              letterSpacing: '-0.04em',
              color: '#F8FAFC',
              textShadow: '0 8px 36px rgba(0,0,0,0.65)',
            }}
          >
            {title}
          </div>
        </div>

        {subtitle && (
          <div
            style={{
              marginTop: 30,
              fontFamily: DISPLAY,
              fontWeight: 500,
              fontSize: 36,
              lineHeight: 1.24,
              color: '#CBD5E1',
              maxWidth: 740,
            }}
          >
            {subtitle}
          </div>
        )}

        {pills.length > 0 && (
          <div style={{ marginTop: 38, display: 'flex', flexWrap: 'wrap', gap: 12, maxWidth: 760 }}>
            {pills.map((pill, i) => (
              <div
                key={pill}
                style={{
                  padding: '9px 16px',
                  borderRadius: 8,
                  background: i === 0 ? `${accent}33` : 'rgba(15,21,34,0.88)',
                  border: `1px solid ${i === 0 ? accent : '#24314B'}`,
                  fontFamily: MONO,
                  fontSize: 14,
                  fontWeight: 600,
                  letterSpacing: '0.12em',
                  color: i === 0 ? '#FFFFFF' : '#CBD5E1',
                }}
              >
                {pill}
              </div>
            ))}
          </div>
        )}

        {footer && (
          <div
            style={{
              marginTop: 46,
              fontFamily: MONO,
              fontSize: 17,
              fontWeight: 700,
              letterSpacing: '0.18em',
              color: '#FFCD42',
            }}
          >
            {footer}
          </div>
        )}
      </div>

      <AbsoluteFill
        style={{
          background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 64%, rgba(0,0,0,0.40) 100%)',
          pointerEvents: 'none',
        }}
      />
    </AbsoluteFill>
  );
};
