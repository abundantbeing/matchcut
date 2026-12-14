import test from 'node:test';
import assert from 'node:assert/strict';
import { mc, createCanvas } from './helpers.mjs';

const field = () => mc.createField(1920, 1080, { sampleW: 8, sampleH: 8 });

test('the type scale grows with the frame and copy starts at headline size', () => {
  const s = mc.typeScale(1080);
  assert.ok(s.display > s.title && s.title > s.head && s.head > s.body && s.body > s.small && s.small > s.micro);
  assert.equal(mc.typeScale(2160).head, Math.round(2160 * mc.MIN_COPY_RATIO));
  assert.equal(mc.MIN_COPY_RATIO, mc.TYPE_RATIOS.head);
});

test('text sets headline roles in the display font and the rest in mono', () => {
  const f = field();
  mc.text(f, 0, 0, 'Big', { role: 'title' });
  mc.text(f, 0, 0, 'small', { role: 'small' });
  assert.deepEqual(f.labels.map((l) => [l.font, l.weight]), [['display', 700], ['mono', 400]]);
  assert.equal(f.labels[0].size, mc.typeScale(1080).title);
});

test('a terminal types each line in time and reports where the cursor is', () => {
  const lines = [{ text: 'npx matchcut new', prompt: true }, { text: 'created film.json' }];
  const at = (frame) => {
    const f = field();
    return { state: mc.terminal(f, 100, 200, lines, { frame, start: 0, cps: 30, fps: 30 }), labels: f.labels.map((l) => l.text) };
  };
  assert.deepEqual(at(-1).labels, []);
  assert.equal(at(5).labels[0], '$ npx m');
  assert.equal(at(5).state.done, false);
  const end = at(60);
  assert.deepEqual(end.labels, ['$ npx matchcut new', 'created film.json']);
  assert.equal(end.state.done, true);
  assert.ok(at(5).state.cursor[0] > 100);
});

test('a checklist passes one item at a time', () => {
  const items = ['cover', 'flashing', 'loudness'].map((name) => ({ name }));
  const passed = (frame) => mc.checklist(field(), 0, 0, items, { frame, start: 0, every: 6 });
  assert.equal(passed(-1), 0);
  assert.equal(passed(6), 1);
  assert.equal(passed(40), 3);
});

test('a timecode and a counter read as a viewer expects', () => {
  assert.equal(mc.timecode(95, 30), '00:03:05');
  assert.equal(mc.counter(0, 100, 0), '0');
  assert.equal(mc.counter(0, 100, 1), '100');
});

test('a type system sets one entrance for every caption and staggers the words', () => {
  const type = mc.typeSystem({ fps: 30, entrance: 'rise', duration: 0.5, stagger: 0.1 });
  const f = mc.createField(320, 180, { sampleW: 4, sampleH: 4 });
  type.caption(f, 10, 160, 90, 'one two three', { at: 0 });
  type.caption(f, 10, 160, 120, 'four', { at: 0, role: 'body' });
  assert.deepEqual(f.labels.map((l) => l.entrance), ['rise', 'rise']);
  const [r] = f.labels;
  assert.ok(r.reveal[0] > r.reveal[1] && r.reveal[1] > r.reveal[2]);
  assert.equal(r.knockout, 0);
});

test('a type system draws nothing before its cue and fades words out after until', () => {
  const type = mc.typeSystem({ fps: 30, duration: 0.5, exit: 0.6 });
  const f = mc.createField(320, 180, { sampleW: 4, sampleH: 4 });
  type.caption(f, 4, 160, 90, 'later', { at: 5 });
  assert.equal(f.labels.length, 0);
  type.caption(f, 60, 160, 90, 'gone', { at: 0, until: 30 });
  assert.equal(f.labels.length, 0);
});

test('settled and holdFrames grow with the number of words', () => {
  const type = mc.typeSystem({ fps: 30, duration: 0.5, stagger: 0.1 });
  assert.ok(type.settled('a b c d', 0) > type.settled('a', 0));
  assert.ok(type.holdFrames('a b c d') > type.holdFrames('a'));
});

test('a word between stars is the accent: the stars go and the word keeps its place', () => {
  assert.deepEqual(mc.accented('Write your invite *once*.'), { text: 'Write your invite once.', accents: [3] });
  assert.deepEqual(mc.accented('no stars here'), { text: 'no stars here', accents: [] });
  const type = mc.typeSystem({ fps: 30 });
  const f = mc.createField(320, 180, { sampleW: 4, sampleH: 4 });
  type.caption(f, 30, 160, 90, 'the *same* three letters', { at: 0 });
  type.caption(f, 30, 160, 120, 'plain line', { at: 0 });
  assert.equal(f.labels[0].text, 'the same three letters');
  assert.deepEqual(f.labels[0].accents, [1]);
  assert.equal(f.labels[0].accentMat, mc.MAT.accent);
  assert.equal(f.labels[1].accents, undefined);
});

test('the accent word is drawn in the accent colour and the rest in ink', () => {
  const brand = { ...mc.neutralBrand, colors: { ...mc.neutralBrand.colors, bg: '#000000', ink: '#ffffff', accent: '#ff2020' } };
  const pal = mc.palette(brand);
  const W = 400;
  const H = 120;
  const f = mc.createField(W, H, { sampleW: 4, sampleH: 4 });
  f.labels.push({ x: 20, y: 60, text: 'MM MM', mat: mc.MAT.ink, size: 60, align: 'left', alpha: 1, knockout: 0, font: 'display', weight: 700, accents: [1], accentMat: mc.MAT.accent });
  const c = createCanvas(W, H);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  mc.drawLabels(ctx, f, pal, 'sans-serif');
  const px = ctx.getImageData(0, 0, W, H).data;
  const half = (x0, x1) => {
    let red = 0;
    let white = 0;
    for (let y = 0; y < H; y += 1)
      for (let x = x0; x < x1; x += 1) {
        const i = (y * W + x) * 4;
        if (px[i] > 150 && px[i + 1] < 90) red += 1;
        else if (px[i] > 150 && px[i + 1] > 150) white += 1;
      }
    return { red, white };
  };
  const left = half(0, 140);
  const right = half(165, W);
  assert.ok(left.white > 200 && left.red < 10, JSON.stringify(left));
  assert.ok(right.red > 200 && right.white < 10, JSON.stringify(right));
});

test('a counter can group thousands so a big number reads at a glance', () => {
  assert.equal(mc.counter(0, 1847, 1, 0, ','), '1,847');
  assert.equal(mc.counter(0, 8000000, 1, 0, ' '), '8 000 000');
  assert.equal(mc.counter(0, -12345.5, 1, 1, ','), '-12,345.5');
  assert.equal(mc.counter(0, 999, 1, 0, ','), '999');
  assert.equal(mc.counter(0, 1847, 1), '1847');
});

test('a traced path draws only as far as t and returns where its head is', () => {
  const lit = (f) => f.lum.reduce((n, v) => n + (v > 0 ? 1 : 0), 0);
  const path = [[10, 50], [110, 50], [110, 150]];
  const half = mc.createField(200, 200, { sampleW: 2, sampleH: 2 });
  const head = mc.tracePath(half, path, 0.5);
  assert.deepEqual(head.map(Math.round), [110, 50]);
  const whole = mc.createField(200, 200, { sampleW: 2, sampleH: 2 });
  assert.deepEqual(mc.tracePath(whole, path, 1).map(Math.round), [110, 150]);
  assert.ok(lit(whole) > lit(half) * 1.6, `${lit(whole)} vs ${lit(half)}`);
  const none = mc.createField(200, 200, { sampleW: 2, sampleH: 2 });
  mc.tracePath(none, path, 0);
  assert.equal(lit(none), 0);
  assert.equal(mc.tracePath(none, [[0, 0]], 1), null);
});

test('inkPath strokes a crisp line on a canvas as far as t and returns the head', () => {
  const c = createCanvas(200, 40);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, 200, 40);
  const head = mc.inkPath(ctx, [[10, 20], [190, 20]], 0.5, { width: 4, color: '#000' });
  assert.deepEqual(head, [100, 20]);
  const px = (x) => ctx.getImageData(x, 20, 1, 1).data[0];
  assert.ok(px(50) < 30);
  assert.ok(px(150) > 240);
  assert.equal(mc.inkPath(ctx, [[0, 0]], 1), null);
});
