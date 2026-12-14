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
const arca = await plate(process.env.MATCHCUT_PLATE ?? fileURLToPath(new URL('./plates/arca', here)));
const HOLD = 54;
const frames = arca.frames + HOLD;
const last = arca.frames - 1;

const ice = '#e8f6ff';
const cyan = '#59d8ff';
const brand = mc.mergeBrand({ name: 'Arca', colors: { bg: '#000000', ink: ice, primary: cyan, accent: '#c8ccd2', danger: '#ff5a3a' }, fonts: { display: 'Inter Tight' } });

const underlay = (ctx, frame) => {
  const hold = mc.clamp01((frame - last) / HOLD);
  const push = 1 + 0.03 * mc.ease.out(hold);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W * 0.4, H * 0.62);
  ctx.scale(push, push);
  ctx.translate(-W * 0.4, -H * 0.62);
  arca.draw(ctx, Math.min(frame, last), W, H);
  ctx.restore();
  const copy = Math.max(mc.clamp01((frame - 110) / 12) * (1 - mc.clamp01((frame - 168) / 10)), mc.clamp01((frame - 190) / 14));
  if (copy > 0) {
    const g = ctx.createLinearGradient(0, 0, W * 0.55, 0);
    g.addColorStop(0, `rgba(0,0,0,${0.72 * copy})`);
    g.addColorStop(0.55, `rgba(0,0,0,${0.4 * copy})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W * 0.55, H);
  }
};

const u = H / 1080;
const L = W * 0.065;
const label = { font: 'Inter Tight', weight: 600, tracking: 0.42, color: ice, entrance: 'track', stagger: 0.5 };
const head = { font: 'Inter Tight', weight: 600, tracking: -0.03, color: ice, entrance: 'rise', stagger: 0.9, frames: 18 };
const overlay = (ctx, frame) => {
  mc.title(ctx, frame, 'INTRODUCING', { ...label, x: W - L, y: H * 0.12, align: 'right', size: 22 * u, at: 16, frames: 26, until: 84, out: 14, alpha: 0.9 });
  mc.title(ctx, frame, 'Eight cores.', { ...head, x: L, y: H * 0.2, size: 84 * u, at: 122, until: 168, out: 10 });
  mc.title(ctx, frame, 'One chip.', { ...head, x: L, y: H * 0.2 + 96 * u, size: 84 * u, at: 134, until: 170, out: 10, color: cyan });
  mc.title(ctx, frame, 'ARCA A1', { ...head, x: L, y: H * 0.2, size: 132 * u, tracking: -0.02, at: 200, frames: 22 });
  mc.title(ctx, frame, 'The 3 nm chip built for AI that runs on device.', { font: 'Inter Tight Light', weight: 300, x: L + 4 * u, y: H * 0.2 + 70 * u, size: 30 * u, color: ice, entrance: 'focus', at: 214, frames: 22, stagger: 0.25, alpha: 0.85 });
  mc.title(ctx, frame, 'SHIPS SPRING 2027', { ...label, x: L + 4 * u, y: H * 0.2 + 128 * u, size: 22 * u, color: cyan, at: 226, frames: 22 });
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
  shots: [{ id: 'arca', frames, look: mc.smooth({ over: true }), draw: () => {}, underlay, overlay, post: { bloom: 0.3, bloomRadius: 16 * u, vignette: 0.3, grain: 0.02 } }],
});

export default film;
