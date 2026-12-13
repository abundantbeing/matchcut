import test from 'node:test';
import assert from 'node:assert/strict';
import { mc, createCanvas, brightness } from './helpers.mjs';

const W = 160;
const H = 90;
const lit = (f) => mc.fill(f, { x: 0, y: 0, w: f.width, h: f.height }, 1.2, mc.MAT.ink, 1);
const dark = () => {};
const shots = () => [
  { id: 'a', frames: 30, look: { look: 'smooth' }, draw: lit, post: false },
  { id: 'b', frames: 30, look: { look: 'smooth' }, draw: dark, post: false },
];
const shade = (e, frame) => {
  const c = createCanvas(W, H);
  e.paint(c.getContext('2d'), frame);
  return brightness(c);
};
const mask = { width: 2, height: 2, alpha: new Float32Array(4).fill(1) };

for (const kind of mc.TRANSITION_KINDS.filter((k) => k !== 'cut')) {
  test(`a ${kind} carries the first shot into the second`, () => {
    const e = mc.edit({ width: W, height: H, fps: 30, shots: shots(), transitions: { a: { kind, frames: 16, mask } } });
    const w = e.windows[0];
    assert.equal(w.to - w.from, 16);
    const before = shade(e, w.from - 1);
    const middle = shade(e, Math.round((w.from + w.to) / 2));
    const after = shade(e, w.to);
    assert.ok(before > after + 0.2, `${kind}: shot a (${before.toFixed(2)}) should be brighter than shot b (${after.toFixed(2)})`);
    assert.ok(middle < before - 0.02 && middle > after + 0.02, `${kind}: halfway (${middle.toFixed(2)}) should hold some of both shots`);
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
