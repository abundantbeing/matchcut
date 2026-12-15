import test from 'node:test';
import assert from 'node:assert/strict';
import { mc } from './helpers.mjs';
import * as node from '../dist/node/index.js';

const W = 640;
const H = 360;

const scene = (overlay, o = {}) => ({
  width: W,
  height: H,
  fps: 24,
  frames: o.frames ?? 48,
  look: { look: o.look ?? 'smooth' },
  post: false,
  draw: o.draw ?? (() => {}),
  overlay,
});

const say = (ctx, text, x, y, size = 40) => {
  ctx.fillStyle = '#ffffff';
  ctx.font = `${size}px "Space Grotesk"`;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
};

test('two lines held on top of each other are an error', async () => {
  const r = await node.textAudit(scene((ctx) => {
    say(ctx, 'Your focus time', 40, 120);
    say(ctx, 'TUE 17', 60, 128, 30);
  }));
  const hit = r.findings.find((f) => f.kind === 'overlap');
  assert.equal(hit?.level, 'error');
  assert.deepEqual(hit.texts, ['TUE 17', 'Your focus time']);
});

test('a line that crosses another for one sampled frame is only a warning', async () => {
  const r = await node.textAudit(scene((ctx, frame) => {
    say(ctx, 'Plans change', 40, 120);
    say(ctx, 'Retro', frame === 20 ? 60 : 420, 120, 30);
  }), { every: 4 });
  assert.deepEqual(r.findings.filter((f) => f.kind === 'overlap').map((f) => f.level), ['warn']);
});

test('a card drawn over a line hides it, so the two do not clash', async () => {
  const r = await node.textAudit(scene((ctx) => {
    say(ctx, 'Lunch with Sam', 40, 120, 30);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect?.(30, 90, 320, 60, 10) ?? ctx.rect(30, 90, 320, 60);
    ctx.fill();
    ctx.fillStyle = '#111111';
    say(ctx, 'Deep work', 50, 122, 30);
  }));
  assert.deepEqual(r.findings.filter((f) => f.kind === 'overlap'), []);
});

test('letters drawn one at a time read as one line, not as letters clashing', async () => {
  const r = await node.textAudit(scene((ctx) => {
    ctx.font = '48px "Space Grotesk"';
    let x = 60;
    for (const ch of 'Autoplan') {
      say(ctx, ch, x, 180, 48);
      x += ctx.measureText(ch).width - 1;
    }
  }));
  assert.deepEqual(r.findings.filter((f) => f.kind === 'overlap'), []);
  assert.equal(r.boxes.get(0)?.[0]?.text, 'Autoplan');
});

test('copy held off the frame is an error, a word in a zoomed world is framing', async () => {
  const held = await node.textAudit(scene((ctx) => say(ctx, 'Every task finds its time.', 420, 180)));
  assert.equal(held.findings.find((f) => f.kind === 'off-frame')?.level, 'error');
  const zoomed = await node.textAudit(scene((ctx) => {
    ctx.save();
    ctx.scale(3, 3);
    say(ctx, 'Deep work', 160, 60, 20);
    ctx.restore();
  }));
  assert.deepEqual(zoomed.findings.filter((f) => f.kind === 'off-frame'), []);
});

test('the glyphs a look paints are picture, not text', async () => {
  const draw = (f) => mc.march(f, mc.basis(mc.aim([0, 1, -6], [0, 0, 0]), W, H), mc.scene([{ sdf: mc.sphere(1.6), mat: mc.MAT.brand }]));
  const r = await node.textAudit(scene(() => {}, { look: 'ascii', draw }));
  assert.equal(r.boxes.get(0)?.length, 0);
});

test('lines under small size are summed up once as a warning', async () => {
  const r = await node.textAudit(scene((ctx) => {
    say(ctx, '9:00 to 10:00', 40, 60, 7);
    say(ctx, '10:00 to 11:00', 40, 300, 7);
  }));
  const small = r.findings.filter((f) => f.kind === 'small');
  assert.equal(small.length, 1);
  assert.equal(small[0].level, 'warn');
  assert.deepEqual(small[0].texts, ['9:00 to 10:00', '10:00 to 11:00']);
});
