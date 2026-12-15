import { fileURLToPath } from 'node:url';
import * as mc from 'matchcut';
import { fontsource, nodeCanvas, plate, useFonts } from 'matchcut/node';

await nodeCanvas();
const here = import.meta.url;
await useFonts([
  fontsource('@fontsource/inter-tight', { weight: 600, family: 'Inter Tight', from: here }),
  fontsource('@fontsource/inter-tight', { weight: 300, family: 'Inter Tight Light', from: here }),
]);

const draft = process.env.MATCHCUT_DRAFT === '1';
const W = draft ? 960 : 1920;
const H = draft ? 540 : 1080;
const fps = 24;
const root = process.env.MATCHCUT_PLATES ?? fileURLToPath(new URL('./plates', here));
const [hero, pulse, core, inward, run] = await Promise.all(['hero', 'pulse', 'core', 'inward', 'run'].map((name) => plate(`${root}/${name}`)));

const ice = '#e8f6ff';
const cyan = '#59d8ff';
const brand = mc.mergeBrand({ name: 'Arca', colors: { bg: '#000000', ink: ice, primary: cyan, accent: '#c8ccd2', danger: '#ff5a3a' }, fonts: { display: 'Inter Tight' } });

const u = H / 1080;
const L = W * 0.065;
const label = { font: 'Inter Tight', weight: 600, tracking: 0.42, color: ice, entrance: 'track', stagger: 0.5 };
const head = { font: 'Inter Tight', weight: 600, tracking: -0.03, color: ice, entrance: 'rise', stagger: 0.9, frames: 18 };
const light = { font: 'Inter Tight Light', weight: 300, color: ice, entrance: 'focus', stagger: 0.25, frames: 22, alpha: 0.85 };
const look = mc.smooth({ over: true });
const post = { bloom: 0.3, bloomRadius: 16 * u, vignette: 0.3, grain: 0.02 };
const nothing = () => {};

const black = (ctx, alpha = 1) => {
  if (alpha <= 0) return;
  ctx.fillStyle = `rgba(0,0,0,${alpha})`;
  ctx.fillRect(0, 0, W, H);
};
const shade = (ctx, k, reach = 0.55) => {
  if (k <= 0) return;
  const g = ctx.createLinearGradient(0, 0, W * reach, 0);
  g.addColorStop(0, `rgba(0,0,0,${0.72 * k})`);
  g.addColorStop(0.55, `rgba(0,0,0,${0.4 * k})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W * reach, H);
};
const floor = (ctx, k) => {
  if (k <= 0) return;
  const g = ctx.createLinearGradient(0, H * 0.5, 0, H);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${0.75 * k})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, H * 0.5, W, H * 0.5);
};
const push = (ctx, k, cx, cy, draw) => {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(k, k);
  ctx.translate(-cx, -cy);
  draw();
  ctx.restore();
};
const mark = (ctx, frame, at) => mc.title(ctx, frame, 'ARCA', { ...label, x: W - L, y: H * 0.1, align: 'right', size: 22 * u, at, frames: 24, alpha: 0.9 });

const PULSE = 84;
const pulseShot = {
  id: 'pulse',
  frames: PULSE,
  local: true,
  look,
  draw: nothing,
  post,
  underlay: (ctx, frame) => {
    black(ctx);
    push(ctx, 1 + 0.04 * mc.ease.inOut(frame / PULSE), W * 0.5, H * 0.5, () => pulse.draw(ctx, frame, W, H));
    floor(ctx, mc.clamp01((frame - 24) / 14));
  },
  overlay: (ctx, frame) => {
    mark(ctx, frame, 8);
    mc.title(ctx, frame, 'Every answer your AI ever gave you', { ...light, x: L, y: H * 0.82, size: 50 * u, at: 30, until: PULSE - 8, out: 8 });
    black(ctx, 1 - mc.clamp01(frame / 14));
  },
};

const AWAY = 66;
const motes = Array.from({ length: 220 }, (_, k) => ({ x: mc.hash(k, 1, 5), speed: 0.55 + 0.9 * mc.hash(k, 2, 5), delay: mc.hash(k, 3, 5), size: 1 + 2.4 * mc.hash(k, 4, 5) }));
const awayShot = {
  id: 'away',
  frames: AWAY,
  local: true,
  look,
  draw: nothing,
  post: { ...post, bloom: 0.5 },
  underlay: (ctx, frame) => {
    black(ctx);
    const t = 0.3 + 0.7 * (frame / AWAY);
    const sx = W * 0.74;
    const sy = -H * 0.1;
    ctx.lineCap = 'round';
    for (const m of motes) {
      const k = mc.clamp01((t - m.delay * 0.42) * m.speed * 1.7);
      if (k <= 0 || k >= 1) continue;
      const x0 = W * (0.04 + 0.92 * m.x);
      const y0 = H * 1.04;
      const e = mc.ease.in(k);
      const p = mc.ease.in(Math.max(0, k - 0.1));
      ctx.strokeStyle = `rgba(89,216,255,${0.6 * Math.sin(Math.PI * k)})`;
      ctx.lineWidth = m.size * u;
      ctx.beginPath();
      ctx.moveTo(x0 + (sx - x0) * p, y0 + (sy - y0) * p);
      ctx.lineTo(x0 + (sx - x0) * e, y0 + (sy - y0) * e);
      ctx.stroke();
    }
  },
  overlay: (ctx, frame) => {
    mc.title(ctx, frame, 'came from somewhere else.', { ...head, x: L, y: H * 0.5, size: 84 * u, at: 4, until: AWAY - 10, out: 10 });
    mark(ctx, frame, -40);
  },
};

const HERO = 186;
const heroShot = {
  id: 'hero',
  frames: HERO,
  local: true,
  look,
  draw: nothing,
  post,
  underlay: (ctx, frame) => {
    black(ctx);
    hero.draw(ctx, frame, W, H);
    shade(ctx, Math.max(mc.clamp01((frame - 14) / 12) * (1 - mc.clamp01((frame - 102) / 12)), mc.clamp01((frame - 110) / 12) * (1 - mc.clamp01((frame - 172) / 10))));
  },
  overlay: (ctx, frame) => {
    mc.title(ctx, frame, 'Now it lives', { ...head, x: L, y: H * 0.2, size: 84 * u, at: 18, until: 100, out: 10 });
    mc.title(ctx, frame, 'right here.', { ...head, x: L, y: H * 0.2 + 96 * u, size: 84 * u, at: 30, until: 102, out: 10, color: cyan });
    mc.title(ctx, frame, 'Eight cores.', { ...head, x: L, y: H * 0.2, size: 84 * u, at: 122, until: 168, out: 10 });
    mc.title(ctx, frame, 'One chip.', { ...head, x: L, y: H * 0.2 + 96 * u, size: 84 * u, at: 134, until: 170, out: 10, color: cyan });
  },
};

const CORE = 72;
const coreShot = {
  id: 'core',
  frames: CORE,
  local: true,
  look,
  draw: nothing,
  post: { ...post, bloom: 0.4 },
  underlay: (ctx, frame) => {
    black(ctx);
    core.draw(ctx, frame, W, H);
    shade(ctx, 1.25, 0.66);
  },
  overlay: (ctx, frame) => {
    const n = Math.round(45 * mc.ease.out(mc.clamp01((frame - 6) / 34)));
    ctx.save();
    ctx.globalAlpha = mc.clamp01((frame - 4) / 6) * (1 - mc.clamp01((frame - (CORE - 8)) / 8));
    ctx.fillStyle = ice;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = `600 ${300 * u}px "Inter Tight"`;
    ctx.fillText(String(n), L - 12 * u, H * 0.42);
    ctx.restore();
    mc.title(ctx, frame, 'TRILLION OPERATIONS A SECOND', { ...label, x: L, y: H * 0.42 + 190 * u, size: 28 * u, color: cyan, at: 20, until: CORE - 8, out: 8 });
  },
};

const INWARD = 60;
const inwardShot = {
  id: 'inward',
  frames: INWARD,
  local: true,
  look,
  draw: nothing,
  post: { ...post, bloom: 0.4 },
  underlay: (ctx, frame) => {
    black(ctx);
    inward.draw(ctx, frame + 8, W, H);
    shade(ctx, 1.2, 0.62);
  },
  overlay: (ctx, frame) => {
    mc.title(ctx, frame, 'Nothing leaves', { ...head, x: L, y: H * 0.4, size: 84 * u, at: 2, frames: 14, until: INWARD - 8, out: 8 });
    mc.title(ctx, frame, 'the chip.', { ...head, x: L, y: H * 0.4 + 96 * u, size: 84 * u, at: 10, frames: 14, until: INWARD - 8, out: 8, color: cyan });
  },
};

const RUN = 84;
const runShot = {
  id: 'run',
  frames: RUN,
  local: true,
  look,
  draw: nothing,
  post,
  underlay: (ctx, frame) => {
    black(ctx);
    run.draw(ctx, frame, W, H);
    floor(ctx, 0.8);
  },
  overlay: (ctx, frame) => {
    mc.title(ctx, frame, 'All day on one charge.', { ...light, x: W * 0.5, y: H * 0.14, align: 'center', size: 58 * u, at: 14, until: RUN - 10, out: 10 });
    black(ctx, mc.clamp01((frame - (RUN - 10)) / 10));
  },
};

const BREATH = 12;
const breathShot = { id: 'breath', frames: BREATH, local: true, look, draw: nothing, underlay: (ctx) => black(ctx) };

const TAIL = hero.frames - 1 - HERO;
const HOLD = 78;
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
    push(ctx, 1 + 0.03 * mc.ease.out(hold), W * 0.4, H * 0.62, () => hero.draw(ctx, Math.min(HERO + frame, hero.frames - 1), W, H));
    shade(ctx, mc.clamp01((frame + 4) / 14));
  },
  overlay: (ctx, frame) => {
    mc.title(ctx, frame, 'ARCA A1', { ...head, x: L, y: H * 0.2, size: 132 * u, tracking: -0.02, at: 6, frames: 22 });
    mc.title(ctx, frame, 'The 3 nm chip built for AI that runs on device.', { ...light, x: L + 4 * u, y: H * 0.2 + 74 * u, size: 34 * u, at: 20 });
    mc.title(ctx, frame, 'SHIPS SPRING 2027', { ...label, x: L + 4 * u, y: H * 0.2 + 136 * u, size: 24 * u, color: cyan, at: 32, frames: 22 });
    mark(ctx, frame, 40);
    black(ctx, Math.max(1 - mc.clamp01(frame / 8), mc.clamp01((frame - (LOCK - 14)) / 14)));
  },
};

const film = mc.edit({
  width: W,
  height: H,
  fps,
  brand,
  shots: [pulseShot, awayShot, heroShot, coreShot, inwardShot, runShot, breathShot, lockShot],
  transitions: {
    away: { kind: 'dissolve', frames: 12 },
    hero: { kind: 'zoom', frames: 12, at: [0.42, 0.5] },
    core: { kind: 'whip', frames: 8, angle: 0 },
  },
});

export default film;
