import test from 'node:test';
import assert from 'node:assert/strict';
import { mc, createCanvas, brightness } from './helpers.mjs';
import * as node from '../dist/node/index.js';

const W = 160;
const H = 90;
const level = (gain) => (f) => mc.fill(f, { x: 0, y: 0, w: f.width, h: f.height }, gain, mc.MAT.ink, 1);
const film = (first, second, transitions) =>
  mc.edit({
    width: W,
    height: H,
    fps: 30,
    shots: [
      { id: 'a', frames: 40, look: { look: 'smooth' }, draw: first, post: false },
      { id: 'b', frames: 40, look: { look: 'smooth' }, draw: second, post: false },
      { id: 'c', frames: 40, look: { look: 'smooth' }, draw: first, post: false },
    ],
    transitions,
  });

test('a join between two near-black shots is flat', async () => {
  const [r] = await node.joinReport(film(level(0.02), level(0.03), { a: { kind: 'dissolve', frames: 12 }, b: { kind: 'cut' } }));
  assert.equal(r.verdict, 'flat', r.note);
});

test('a smash from a lit shot into a dark one is strong', async () => {
  const [r] = await node.joinReport(film(level(0.5), () => {}, { a: { kind: 'smash', frames: 12 }, b: { kind: 'cut' } }));
  assert.equal(r.verdict, 'strong', r.note);
});

test('a join that stays white for several frames is washed', async () => {
  const blown = (f, frame) => (frame < 46 ? level(1.2)(f) : level(0.1)(f));
  const [r] = await node.joinReport(film(level(0.1), blown, { a: { kind: 'dissolve', frames: 12 }, b: { kind: 'cut' } }));
  assert.equal(r.verdict, 'washed', r.note);
  assert.ok(r.washed > node.JOIN_WASH_FRAMES);
});

test('a join between two light shots is not washed', async () => {
  const [r] = await node.joinReport(film(level(1.2), level(0.9), { a: { kind: 'dissolve', frames: 12 }, b: { kind: 'cut' } }));
  assert.notEqual(r.verdict, 'washed', r.note);
});

test('hard cuts are scored too, in film order', async () => {
  const rows = await node.joinReport(film(level(0.5), () => {}, { a: { kind: 'smash', frames: 12 }, b: { kind: 'cut' } }));
  assert.deepEqual(rows.map((r) => `${r.from}>${r.to} ${r.kind}`), ['a>b smash', 'b>c cut']);
  assert.equal(rows[1].verdict, 'strong');
});

test('a soft join into an empty shot says to put the subject on screen', async () => {
  const quiet = (f) => mc.fill(f, { x: 0, y: 0, w: f.width / 2, h: f.height }, 0.1, mc.MAT.ink, 1);
  const rows = await node.joinReport(film(quiet, () => {}, { a: { kind: 'dissolve', frames: 16 }, b: { kind: 'cut' } }));
  assert.notEqual(rows[0].verdict, 'strong');
  assert.match(rows[0].note, /subject on screen/);
});

test('headroom shrinks the flash as either shot gets brighter', () => {
  const shot = (gain) => {
    const c = createCanvas(W, H);
    const g = c.getContext('2d');
    g.fillStyle = `rgb(${gain * 255},${gain * 255},${gain * 255})`;
    g.fillRect(0, 0, W, H);
    return c;
  };
  assert.ok(mc.headroom(shot(0), shot(0)) > 0.9);
  assert.ok(mc.headroom(shot(0.5), shot(0)) < 0.5);
  assert.equal(mc.headroom(shot(1), shot(0)), 0);
});

test('a tiled smear leaves no hard seam where the picture wraps', () => {
  const src = createCanvas(W, H);
  const s = src.getContext('2d');
  s.fillStyle = '#fff';
  s.fillRect(0, 0, W, H);
  const out = createCanvas(W, H);
  const g = out.getContext('2d');
  mc.smearTiled(g, src, 0, 0, W * 0.4, 0, 10);
  const { data } = g.getImageData(0, H / 2, W, 1);
  let low = 255;
  for (let x = 0; x < W; x += 1) low = Math.min(low, data[x * 4]);
  assert.ok(low > 200, `a column fell to ${low}`);
  assert.ok(brightness(out) > 0.8);
});

test('a join that blows out to white for even one frame is washed', async () => {
  const blown = (f, frame) => (frame === 40 ? level(1.6)(f) : level(0.1)(f));
  const [r] = await node.joinReport(film(level(0.1), blown, { a: { kind: 'cut' }, b: { kind: 'cut' } }));
  assert.equal(r.verdict, 'washed', r.note);
  assert.match(r.note, /from the subject/);
});

test('the smash flash lights from the subject and keeps the corners of the frame dark', () => {
  const e = film(level(0.3), level(0.3), { a: { kind: 'smash', frames: 12 }, b: { kind: 'cut' } });
  let worst = 0;
  for (let frame = 30; frame < 50; frame += 1) {
    const c = createCanvas(W, H);
    e.paint(c.getContext('2d'), frame);
    const { data } = c.getContext('2d').getImageData(0, 0, 8, 8);
    let s = 0;
    for (let i = 0; i < data.length; i += 4) s += data[i];
    worst = Math.max(worst, s / (data.length / 4) / 255);
  }
  assert.ok(worst < 0.8, `corner reached ${worst.toFixed(2)}`);
});

test('a continue join with no jump reads seamless, and a jump in one take reads jump', async () => {
  const steady = (f) => level(0.3)(f);
  const [s] = await node.joinReport(film(steady, steady, { a: { kind: 'continue' }, b: { kind: 'cut' } }));
  assert.equal(s.verdict, 'seamless', s.note);
  const half = (f) => mc.fill(f, { x: 0, y: 0, w: f.width / 2, h: f.height }, 0.9, mc.MAT.ink, 1);
  const [j] = await node.joinReport(film(steady, half, { a: { kind: 'continue' }, b: { kind: 'cut' } }));
  assert.equal(j.verdict, 'jump', j.note);
});

test('a match cut keeps the frame alike, so it needs to stand out less than other joins', async () => {
  const shape = (w, h) => (f, frame) => {
    mc.fill(f, { x: 0, y: 0, w: f.width, h: f.height }, 0.1 + 0.01 * (frame % 2), mc.MAT.deep, 1);
    mc.fill(f, { x: 80 - w / 2, y: 45 - h / 2, w, h }, 0.5, mc.MAT.ink, 0.5);
  };
  const [r] = await node.joinReport(film(shape(20, 20), shape(30, 12), { a: { kind: 'match' }, b: { kind: 'cut' } }));
  const ratio = r.peak / r.around;
  assert.ok(ratio > node.JOIN_MATCH_STANDOUT && ratio < node.JOIN_STANDOUT, `ratio ${ratio}`);
  assert.equal(r.verdict, 'strong', r.note);
});
