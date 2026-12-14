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
const amber = await plate(process.env.MATCHCUT_PLATE ?? fileURLToPath(new URL('./plates/amber', here)));
const HOLD = 48;
const frames = amber.frames + HOLD;
const last = amber.frames - 1;

const cream = '#f4e7d3';
const brand = mc.mergeBrand({ name: 'Maison Ilvare', colors: { bg: '#000000', ink: cream, primary: '#ff8a2a', accent: '#e3b672', danger: '#ff5a3a' }, fonts: { display: 'Cormorant' } });

const underlay = (ctx, frame) => {
  const hold = mc.clamp01((frame - last) / HOLD);
  const push = 1 + 0.035 * mc.ease.out(hold);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(push, push);
  ctx.translate(-W / 2, -H / 2);
  amber.draw(ctx, Math.min(frame, last), W, H);
  ctx.restore();
};

const u = H / 1080;
const overlay = (ctx, frame) => {
  mc.title(ctx, frame, 'MAISON ILVARE', { x: W * 0.07, y: H * 0.88, size: 28 * u, font: 'Cormorant', weight: 600, tracking: 0.55, color: cream, entrance: 'track', at: 14, frames: 30, stagger: 0.6, until: 78, out: 16 });
  mc.title(ctx, frame, 'Ambre', { x: W * 0.075, y: H * 0.5, size: 150 * u, font: 'Cormorant Italic', weight: 500, style: 'italic', color: cream, entrance: 'focus', at: 98, frames: 26, until: 146, out: 12 });
  mc.title(ctx, frame, 'Nocturne', { x: W * 0.11, y: H * 0.5 + 132 * u, size: 150 * u, font: 'Cormorant Italic', weight: 500, style: 'italic', color: cream, entrance: 'focus', at: 108, frames: 26, until: 148, out: 12 });
  const lx = W * 0.685;
  mc.title(ctx, frame, 'Ambre', { x: lx, y: H * 0.44, size: 104 * u, font: 'Cormorant Italic', weight: 500, style: 'italic', color: cream, entrance: 'focus', at: 186, frames: 28 });
  mc.title(ctx, frame, 'Nocturne', { x: lx, y: H * 0.44 + 92 * u, size: 104 * u, font: 'Cormorant Italic', weight: 500, style: 'italic', color: cream, entrance: 'focus', at: 194, frames: 28 });
  const rule = mc.ease.out((frame - 206) / 22);
  if (rule > 0) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = cream;
    ctx.fillRect(lx + 4 * u, H * 0.44 + 136 * u, 220 * u * rule, Math.max(1, 1.5 * u));
    ctx.restore();
  }
  mc.title(ctx, frame, 'EAU DE PARFUM  ·  50 ML', { x: lx + 4 * u, y: H * 0.44 + 182 * u, size: 24 * u, font: 'Cormorant', weight: 600, tracking: 0.42, color: cream, entrance: 'track', at: 212, frames: 24, stagger: 0.4, alpha: 0.85 });
  mc.title(ctx, frame, 'MAISON ILVARE', { x: lx + 4 * u, y: H * 0.44 + 222 * u, size: 24 * u, font: 'Cormorant', weight: 600, tracking: 0.42, color: '#e3b672', entrance: 'track', at: 220, frames: 24, stagger: 0.4 });
  const fade = mc.clamp01((frame - (frames - 14)) / 14);
  const open = 1 - mc.clamp01(frame / 10);
  const black = Math.max(fade, open);
  if (black > 0) {
    ctx.fillStyle = `rgba(0,0,0,${black})`;
    ctx.fillRect(0, 0, W, H);
  }
};

const film = mc.edit({
  width: W,
  height: H,
  fps,
  brand,
  shots: [{ id: 'amber', frames, look: mc.smooth({ over: true }), draw: () => {}, underlay, overlay, post: { bloom: 0.22, bloomRadius: 18 * u, vignette: 0.25, grain: 0.025 } }],
});

export default film;
