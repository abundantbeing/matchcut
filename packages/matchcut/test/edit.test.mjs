import test from 'node:test';
import assert from 'node:assert/strict';
import { mc, createCanvas, brightness } from './helpers.mjs';

const W = 160;
const H = 90;
const lit = (f) => mc.fill(f, { x: 0, y: 0, w: f.width, h: f.height }, 0.5, mc.MAT.ink, 1);
const white = (f) => mc.fill(f, { x: 0, y: 0, w: f.width, h: f.height }, 1.2, mc.MAT.ink, 1);
const dark = () => {};
const shots = (first = lit) => [
  { id: 'a', frames: 30, look: { look: 'smooth' }, draw: first, post: false },
  { id: 'b', frames: 30, look: { look: 'smooth' }, draw: dark, post: false },
];
const shade = (e, frame) => {
  const c = createCanvas(W, H);
  e.paint(c.getContext('2d'), frame);
  return brightness(c);
};
const mask = { width: 2, height: 2, alpha: new Float32Array(4).fill(1) };

const HARD = ['cut', 'continue', 'match', 'smash', 'warp', 'burn'];

for (const kind of mc.TRANSITION_KINDS.filter((k) => !HARD.includes(k))) {
  test(`a ${kind} carries the first shot into the second`, () => {
    const e = mc.edit({ width: W, height: H, fps: 30, shots: shots(), transitions: { a: { kind, frames: 16, mask } } });
    const w = e.windows[0];
    assert.equal(w.to - w.from, 16);
    const before = shade(e, w.from - 1);
    const after = shade(e, w.to);
    assert.ok(before > after + 0.2, `${kind}: shot a (${before.toFixed(2)}) should be brighter than shot b (${after.toFixed(2)})`);
    const inside = Array.from({ length: w.to - w.from }, (_, k) => shade(e, w.from + k));
    assert.ok(inside.some((m) => m < before - 0.02 && m > after + 0.02), `${kind}: some frame of the join (${inside.map((m) => m.toFixed(2)).join(' ')}) should hold some of both shots`);
  });
}

for (const kind of HARD.filter((k) => k !== 'cut' && k !== 'continue')) {
  test(`a ${kind} switches shots on one hard frame inside its window`, () => {
    const e = mc.edit({ width: W, height: H, fps: 30, shots: shots(), transitions: { a: { kind, frames: 16 } } });
    const w = e.windows[0];
    const inside = Array.from({ length: w.to - w.from }, (_, k) => shade(e, w.from + k));
    const jumps = inside.slice(1).filter((m, k) => Math.abs(m - inside[k]) > 0.25);
    assert.equal(jumps.length, 1, `${kind} should switch shots on one frame: ${inside.map((m) => m.toFixed(2)).join(' ')}`);
    assert.ok(inside[0] > 0.3 && inside.at(-1) < 0.1, `${kind} should start on shot a and end on shot b`);
  });
}

for (const kind of ['smash', 'warp', 'burn']) {
  test(`a ${kind} adds no flash over a shot that is already white`, () => {
    const e = mc.edit({ width: W, height: H, fps: 30, shots: shots(white), transitions: { a: { kind, frames: 16 } } });
    const w = e.windows[0];
    const before = shade(e, w.from - 1);
    const inside = Array.from({ length: w.to - w.from }, (_, k) => shade(e, w.from + k));
    assert.ok(Math.max(...inside) <= before + 0.05, `${kind}: ${inside.map((m) => m.toFixed(2)).join(' ')} should stay at or under ${before.toFixed(2)}`);
  });
}

test('a cut changes shot on the frame the next beat starts', () => {
  const e = mc.edit({ width: W, height: H, fps: 30, shots: shots(), transitions: { a: { kind: 'cut' } } });
  assert.equal(e.shotAt(29).shot.id, 'a');
  assert.equal(e.shotAt(30).shot.id, 'b');
  assert.equal(e.windows.length, 0);
});

test('edit refuses shots and transitions that cannot play', () => {
  assert.throws(() => mc.edit({ width: W, height: H, shots: [] }), /at least one shot/);
  assert.throws(() => mc.edit({ width: W, height: H, shots: [...shots(), shots()[0]] }), /two shots are called "a"/);
  assert.throws(() => mc.edit({ width: W, height: H, shots: shots(), transitions: { c: { kind: 'iris' } } }), /no shot has that id/);
  assert.throws(() => mc.edit({ width: W, height: H, shots: shots(), transitions: { b: { kind: 'iris' } } }), /last shot/);
  assert.throws(() => mc.edit({ width: W, height: H, shots: shots(), transitions: { a: { kind: 'spin' } } }), /unknown transition/);
  const e = mc.edit({ width: W, height: H, shots: shots(), transitions: { a: { kind: 'shape' } } });
  assert.throws(() => shade(e, e.windows[0].from + 4), /needs a mask/);
});

test('filmEdit times shots from the beats and joins them with each beat\'s out', () => {
  const spec = {
    title: 't',
    platform: 'x',
    format: 'landscape',
    fps: 30,
    brand: mc.mergeBrand({ name: 't' }),
    beats: [
      { id: 'one', kind: 'cover', start: 0, duration: 1, out: 'dissolve' },
      { id: 'two', kind: 'cta', start: 1, duration: 1 },
    ],
  };
  const plan = { one: { look: { look: 'smooth' }, draw: lit }, two: { look: { look: 'smooth' }, draw: dark } };
  const e = mc.filmEdit(spec, plan);
  assert.equal(e.frames, 60);
  assert.equal(e.starts.two, 30);
  assert.equal(e.windows[0].transition.kind, 'dissolve');
  assert.throws(() => mc.filmEdit(spec, { one: plan.one }), /no shot for beat "two"/);
  assert.throws(() => mc.filmEdit(spec, { ...plan, three: plan.one }), /match no beat/);
});

const pale = (f) => mc.fill(f, { x: 0, y: 0, w: f.width, h: f.height }, 0.82, mc.MAT.ink, 1);

for (const kind of mc.TRANSITION_KINDS.filter((k) => k !== 'cut' && k !== 'continue')) {
  test(`a ${kind} out of a light shot never blows it out to white`, () => {
    const e = mc.edit({ width: W, height: H, fps: 30, shots: shots(pale), transitions: { a: { kind, frames: 16, flash: 1, mask } } });
    const w = e.windows[0];
    const before = shade(e, w.from - 1);
    const inside = Array.from({ length: w.to - w.from }, (_, k) => shade(e, w.from + k));
    assert.ok(Math.max(...inside) <= before + 0.08, `${kind}: ${inside.map((m) => m.toFixed(2)).join(' ')} should stay near ${before.toFixed(2)}`);
  });
}

for (const kind of ['shockwave', 'warp', 'match', 'glitch', 'burn']) {
  test(`a ${kind} between two empty shots never lifts the blacks to grey`, () => {
    const e = mc.edit({ width: W, height: H, fps: 30, shots: shots(dark), transitions: { a: { kind, frames: 16, flash: 1 } } });
    const w = e.windows[0];
    const base = shade(e, w.from - 1);
    for (let f = w.from; f < w.to; f += 1) assert.ok(shade(e, f) < base + 0.03, `${kind} frame ${f}: ${shade(e, f).toFixed(3)} over ${base.toFixed(3)}`);
  });
}

test('a continue join is one take: no window, a cut marked continue, and the next shot from its first frame', () => {
  const e = mc.edit({ width: W, height: H, fps: 30, shots: shots(pale), transitions: { a: { kind: 'continue' } } });
  assert.equal(e.windows.length, 0);
  assert.equal(e.cuts.length, 1);
  assert.equal(e.cuts[0].kind, 'continue');
});

test('an underlay shows through a smooth look painted over it', () => {
  const under = (ctx) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
  };
  const film = (over) => mc.edit({ width: W, height: H, fps: 30, shots: [{ id: 'a', frames: 10, look: { look: 'smooth', over }, draw: dark, underlay: under, post: false }] });
  assert.ok(shade(film(true), 0) > 0.9);
  assert.ok(shade(film(false), 0) < 0.1);
});

test('a local shot gets frames counted from its own start, and other shots keep the film frame', () => {
  const seen = { a: [], b: [] };
  const log = (id) => (ctx, frame) => seen[id].push(frame);
  const e = mc.edit({
    width: W,
    height: H,
    fps: 30,
    shots: [
      { id: 'a', frames: 30, look: { look: 'smooth' }, draw: dark, post: false, overlay: log('a') },
      { id: 'b', frames: 30, look: { look: 'smooth' }, draw: dark, post: false, overlay: log('b'), local: true },
    ],
  });
  const c = createCanvas(W, H);
  e.paint(c.getContext('2d'), 12);
  e.paint(c.getContext('2d'), 30);
  e.paint(c.getContext('2d'), 47);
  assert.deepEqual(seen.a, [12]);
  assert.deepEqual(seen.b, [0, 17]);
});
