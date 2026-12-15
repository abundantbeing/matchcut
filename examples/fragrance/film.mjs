import { fileURLToPath } from 'node:url';
import * as mc from 'matchcut';
import { fontsource, nodeCanvas, plate, useFonts } from 'matchcut/node';

await nodeCanvas();
const here = import.meta.url;
await useFonts([
  fontsource('@fontsource/cormorant-garamond', { weight: 600, family: 'Cormorant', from: here }),
  fontsource('@fontsource/cormorant-garamond', { weight: 500, style: 'italic', family: 'Cormorant Italic', from: here }),
]);

const draft = process.env.MATCHCUT_DRAFT === '1';
const W = draft ? 960 : 1920;
const H = draft ? 540 : 1080;
const fps = 24;
const root = process.env.MATCHCUT_PLATES ?? fileURLToPath(new URL('./plates', here));
const [hero, silhouette, glide, ember, resin] = await Promise.all(['hero', 'silhouette', 'glide', 'ember', 'resin'].map((name) => plate(`${root}/${name}`)));

const cream = '#f4e7d3';
const gold = '#e3b672';
const brand = mc.mergeBrand({ name: 'Maison Ilvare', colors: { bg: '#000000', ink: cream, primary: '#ff8a2a', accent: gold, danger: '#ff5a3a' }, fonts: { display: 'Cormorant' } });

const u = H / 1080;
const L = W * 0.07;
const label = { font: 'Cormorant', weight: 600, tracking: 0.5, color: cream, entrance: 'track', stagger: 0.6, frames: 28 };
const italic = { font: 'Cormorant Italic', weight: 500, style: 'italic', color: cream, entrance: 'focus', frames: 28 };
const look = mc.smooth({ over: true });
const post = { bloom: 0.22, bloomRadius: 18 * u, vignette: 0.28, grain: 0.025 };
const nothing = () => {};

const black = (ctx, alpha = 1) => {
  if (alpha <= 0) return;
  ctx.fillStyle = `rgba(0,0,0,${alpha})`;
  ctx.fillRect(0, 0, W, H);
};
const framed = (ctx, k, cx, cy, draw) => {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(k, k);
  ctx.translate(-cx, -cy);
  draw();
  ctx.restore();
};
const shade = (ctx, k) => {
  if (k <= 0) return;
  const g = ctx.createLinearGradient(0, 0, W * 0.6, 0);
  g.addColorStop(0, `rgba(0,0,0,${0.7 * k})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W * 0.6, H);
};
const floor = (ctx, k) => {
  const g = ctx.createLinearGradient(0, H * 0.5, 0, H);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${0.8 * k})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, H * 0.5, W, H * 0.5);
};
const note = (ctx, frame, kind, name, end) => {
  mc.title(ctx, frame, kind, { ...label, x: L, y: H * 0.74, size: 22 * u, color: gold, at: 6, until: end - 10, out: 10 });
  mc.title(ctx, frame, name, { ...italic, x: L - 4 * u, y: H * 0.74 + 76 * u, size: 92 * u, at: 12, until: end - 8, out: 10 });
};

const HOOK = 72;
const hookShot = {
  id: 'hook',
  frames: HOOK,
  local: true,
  look,
  draw: nothing,
  post,
  underlay: (ctx, frame) => {
    black(ctx);
    framed(ctx, 1 + 0.05 * mc.ease.inOut(frame / HOOK), W * 0.5, H * 0.55, () => ember.draw(ctx, frame, W, H));
  },
  overlay: (ctx, frame) => {
    mc.title(ctx, frame, 'MAISON ILVARE', { ...label, x: W * 0.5, y: H * 0.86, align: 'center', size: 26 * u, at: 14, until: HOOK - 6, out: 10 });
    black(ctx, 1 - mc.clamp01(frame / 8));
  },
};

const CARD = 60;
const dust = Array.from({ length: 90 }, (_, k) => ({ x: mc.hash(k, 1, 3), y: mc.hash(k, 2, 3), r: 0.6 + 2.6 * mc.hash(k, 3, 3) ** 2, drift: 0.02 + 0.05 * mc.hash(k, 4, 3), glint: mc.hash(k, 5, 3) }));
const cardShot = {
  id: 'card',
  frames: CARD,
  local: true,
  look,
  draw: nothing,
  post: { ...post, bloom: 0.4 },
  underlay: (ctx, frame) => {
    black(ctx);
    const g = ctx.createRadialGradient(W * 0.5, H * 0.62, 0, W * 0.5, H * 0.62, W * 0.55);
    g.addColorStop(0, 'rgba(255,122,26,0.16)');
    g.addColorStop(1, 'rgba(255,122,26,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const t = frame / CARD;
    for (const d of dust) {
      const y = ((d.y - d.drift * t + 1) % 1) * H;
      const x = (d.x + 0.01 * Math.sin(6 * t + d.glint * 9)) * W;
      const a = 0.25 + 0.5 * Math.max(0, Math.sin(Math.PI * 2 * (t + d.glint)));
      ctx.fillStyle = `rgba(255,196,130,${a})`;
      ctx.beginPath();
      ctx.arc(x, y, d.r * u, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  overlay: (ctx, frame) => {
    mc.title(ctx, frame, 'Made for the hours', { ...italic, x: W * 0.5, y: H * 0.45, align: 'center', size: 88 * u, at: 4, until: CARD - 6, out: 10 });
    mc.title(ctx, frame, 'after midnight.', { ...italic, x: W * 0.5, y: H * 0.45 + 96 * u, align: 'center', size: 88 * u, at: 16, until: CARD - 4, out: 10, color: gold });
  },
};

const REVEAL = 84;
const revealShot = {
  id: 'reveal',
  frames: REVEAL,
  local: true,
  look,
  draw: nothing,
  post: { ...post, bloom: 0.3 },
  underlay: (ctx, frame) => {
    black(ctx);
    silhouette.draw(ctx, frame, W, H);
  },
  overlay: (ctx, frame) => {
    mc.title(ctx, frame, 'Ambre Nocturne', { ...italic, x: W * 0.685, y: H * 0.54, size: 76 * u, at: 30, frames: 30, until: REVEAL - 6, out: 10 });
  },
};

const NOTE = 72;
const topShot = {
  id: 'top',
  frames: NOTE,
  local: true,
  look,
  draw: nothing,
  post,
  underlay: (ctx, frame) => {
    black(ctx);
    glide.draw(ctx, frame, W, H);
    shade(ctx, 0.6);
    floor(ctx, 1);
  },
  overlay: (ctx, frame) => note(ctx, frame, 'TOP NOTE', 'Bergamot', NOTE),
};
const heartShot = {
  id: 'heart',
  frames: NOTE,
  local: true,
  look,
  draw: nothing,
  post,
  underlay: (ctx, frame) => {
    black(ctx);
    hero.draw(ctx, frame + 6, W, H);
    shade(ctx, 0.6);
    floor(ctx, 1);
  },
  overlay: (ctx, frame) => note(ctx, frame, 'HEART NOTE', 'Smoked oud', NOTE),
};
const baseShot = {
  id: 'base',
  frames: NOTE,
  local: true,
  look,
  draw: nothing,
  post,
  underlay: (ctx, frame) => {
    black(ctx);
    ctx.save();
    ctx.translate(W * 0.22, 0);
    resin.draw(ctx, frame, W, H);
    ctx.restore();
    shade(ctx, 0.6);
    floor(ctx, 1);
  },
  overlay: (ctx, frame) => {
    note(ctx, frame, 'BASE NOTE', 'Amber resin', NOTE);
    black(ctx, mc.clamp01((frame - (NOTE - 10)) / 10));
  },
};

const BREATH = 12;
const breathShot = { id: 'breath', frames: BREATH, local: true, look, draw: nothing, underlay: (ctx) => black(ctx) };

const FROM = 110;
const TAIL = hero.frames - 1 - FROM;
const HOLD = 60;
const LOCK = TAIL + 1 + HOLD;
const lockShot = {
  id: 'lockup',
  frames: LOCK,
  local: true,
  look,
  draw: nothing,
  post,
  underlay: (ctx, frame) => {
    black(ctx);
    const hold = mc.clamp01((frame - TAIL) / HOLD);
    framed(ctx, 1 + 0.035 * mc.ease.out(hold), W / 2, H / 2, () => hero.draw(ctx, Math.min(FROM + frame, hero.frames - 1), W, H));
  },
  overlay: (ctx, frame) => {
    const at = TAIL - 30;
    const lx = W * 0.685;
    mc.title(ctx, frame, 'Ambre', { ...italic, x: lx, y: H * 0.44, size: 104 * u, at });
    mc.title(ctx, frame, 'Nocturne', { ...italic, x: lx, y: H * 0.44 + 92 * u, size: 104 * u, at: at + 8 });
    const rule = mc.ease.out((frame - at - 20) / 22);
    if (rule > 0) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = cream;
      ctx.fillRect(lx + 4 * u, H * 0.44 + 136 * u, 220 * u * rule, Math.max(1, 1.5 * u));
      ctx.restore();
    }
    mc.title(ctx, frame, 'EAU DE PARFUM  ·  50 ML', { ...label, x: lx + 4 * u, y: H * 0.44 + 182 * u, size: 24 * u, tracking: 0.42, stagger: 0.4, frames: 24, at: at + 26, alpha: 0.85 });
    mc.title(ctx, frame, 'MAISON ILVARE', { ...label, x: lx + 4 * u, y: H * 0.44 + 222 * u, size: 24 * u, tracking: 0.42, stagger: 0.4, frames: 24, color: gold, at: at + 34 });
    black(ctx, Math.max(1 - mc.clamp01(frame / 10), mc.clamp01((frame - (LOCK - 14)) / 14)));
  },
};

const film = mc.edit({
  width: W,
  height: H,
  fps,
  brand,
  shots: [hookShot, cardShot, revealShot, topShot, heartShot, baseShot, breathShot, lockShot],
  transitions: {
    card: { kind: 'dissolve', frames: 16 },
    reveal: { kind: 'dissolve', frames: 14 },
    top: { kind: 'dissolve', frames: 12 },
    heart: { kind: 'burn', frames: 14 },
  },
});

export default film;
