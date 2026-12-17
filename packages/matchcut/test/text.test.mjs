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

const proof = { frame: 5, text: 'CHANGE', previewWidth: 360, minInkHeight: 12 };
const inspect = async (overlay, p = proof, options = {}, layout = {}) =>
  (await node.textAudit({ ...scene(overlay, { frames: 10 }), ...layout, copyProof: [p] }, options)).findings.filter((f) => f.kind === 'copy');

test('ink height at delivery width is not nominal font size or canvas height', async () => {
  const draw = (ctx) => say(ctx, proof.text, 10, 100, 24);
  assert.deepEqual(await inspect(draw, proof, {}, { width: 360, height: 640 }), []);
  const [short] = await inspect(draw);
  assert.equal(short.level, 'error');
  assert.match(short.note, /px ink at 360 px wide, need 12 px/);
  assert.deepEqual(await inspect(draw, { ...proof, previewWidth: 640 }), []);
  const [squeezed] = await inspect((ctx) => {
    ctx.scale(2, 0.4);
    say(ctx, proof.text, 10, 140, 40);
  });
  assert.match(squeezed.note, /px ink/);
});

test('each layout chooses a safe area and tracking budget for the actual line', async () => {
  const draw = (ctx) => {
    ctx.letterSpacing = '-2px';
    say(ctx, proof.text, 80, 90, 40);
  };
  assert.deepEqual(await inspect(draw), []);
  const [f] = await inspect(draw, { ...proof, minTrackingEm: -0.02, safe: { x: 90, y: 0, w: 500, h: H } });
  assert.match(f.note, /safe area/);
  assert.match(f.note, /tracking -0.050 em/);
  assert.deepEqual(await inspect(draw, { ...proof, minTrackingEm: -0.05 }), []);
  const [clipped] = await inspect((ctx) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(100, 0, 360, H);
    ctx.clip();
    draw(ctx);
    ctx.restore();
  });
  assert.match(clipped.note, /clipped/);
});

test('named proofs run at the exact requested frames, never silently passing skipped or flattened lines', async () => {
  const absent = () => {};
  const [missing] = await inspect(absent, proof, { every: 8 }, { windowAt: () => true });
  assert.equal(missing.from, proof.frame);
  assert.match(missing.note, /found 0/);
  assert.deepEqual(await inspect(absent, proof, { to: proof.frame }), []);
  const [duplicate] = await inspect((ctx) => {
    say(ctx, proof.text, 70, 60);
    say(ctx, proof.text, 70, 200);
  });
  assert.match(duplicate.note, /found 2/);
  for (const invalid of [{ frame: 10 }, { previewWidth: 0 }, { minInkHeight: NaN }, { safe: { x: 1, y: 0, w: W, h: H } }])
    await assert.rejects(inspect(absent, { ...proof, ...invalid }), /copyProof/);
});
