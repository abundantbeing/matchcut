import test from 'node:test';
import assert from 'node:assert/strict';
import { mc, createCanvas } from './helpers.mjs';

const W = 96;
const H = 64;
const inks = { rail: { color: '#1d2a4d' }, signal: { color: '#e2442f', offset: [3, -2] } };

const printed = (paint, o = {}) => {
  const p = mc.press({ width: W, height: H, paper: '#efe9da', inks, ...o });
  p.start();
  paint(p.pens);
  const c = createCanvas(W, H);
  const ctx = c.getContext('2d');
  p.print(ctx);
  return (x, y) => [...ctx.getImageData(x, y, 1, 1).data.slice(0, 3)];
};

test('press leaves bare paper where no ink is laid', () => {
  const at = printed(() => {}, { texture: 0 });
  assert.deepEqual(at(10, 10), [0xef, 0xe9, 0xda]);
  assert.deepEqual(at(80, 50), [0xef, 0xe9, 0xda]);
});

test('press darkens paper toward the ink where a plate is inked', () => {
  const at = printed((pens) => pens.rail.fillRect(0, 0, W, H), { texture: 0 });
  const [r, g, b] = at(40, 30);
  assert.ok(r < 0x40 && g < 0x50 && b < 0x70, `rail ink printed as ${r},${g},${b}`);
});

test('press multiplies overprinted inks, so two inks are darker than either', () => {
  const rail = printed((pens) => pens.rail.fillRect(0, 0, W, H), { texture: 0 })(40, 30);
  const both = printed((pens) => { pens.rail.fillRect(0, 0, W, H); pens.signal.fillRect(0, 0, W, H); }, { texture: 0 })(40, 30);
  assert.ok(both.every((v, k) => v <= rail[k]));
});

test('press shifts each plate by its own offset, so the inks sit out of register', () => {
  const at = printed((pens) => pens.signal.fillRect(20, 20, 10, 10), { texture: 0 });
  assert.deepEqual(at(21, 21), [0xef, 0xe9, 0xda]);
  assert.notDeepEqual(at(24, 18), [0xef, 0xe9, 0xda]);
});

test('press paper texture is the same on every call with the same seed', () => {
  const a = printed(() => {})(33, 17);
  const b = printed(() => {})(33, 17);
  assert.deepEqual(a, b);
  assert.notDeepEqual(printed(() => {}, { seed: 99 })(33, 17), a);
});

test('press refuses a press with no ink', () => {
  assert.throws(() => mc.press({ width: W, height: H, paper: '#ffffff', inks: {} }), /at least one ink/);
});
