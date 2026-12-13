import test from 'node:test';
import assert from 'node:assert/strict';
import { mc } from './helpers.mjs';

test('easing curves start at 0 and end at 1', () => {
  for (const [name, fn] of Object.entries(mc.ease)) {
    assert.ok(Math.abs(fn(0)) < 1e-6, `${name}(0)`);
    assert.ok(Math.abs(fn(1) - 1) < 1e-3, `${name}(1)`);
  }
});

test('at clamps outside its window', () => {
  assert.equal(mc.at(-10, 0, 10), 0);
  assert.equal(mc.at(50, 0, 10), 1);
});

test('hash is deterministic and in [0, 1)', () => {
  for (let k = 0; k < 2000; k += 1) {
    const v = mc.hash(k, 3, 7);
    assert.equal(v, mc.hash(k, 3, 7));
    assert.ok(v >= 0 && v < 1);
  }
});

test('colour helpers round trip and measure contrast', () => {
  assert.equal(mc.toHex(mc.parseHex('#5b8cff')), '#5b8cff');
  assert.equal(mc.toHex(mc.parseHex('#abc')), '#aabbcc');
  assert.throws(() => mc.parseHex('blue'));
  assert.ok(Math.abs(mc.contrast(mc.parseHex('#000000'), mc.parseHex('#ffffff')) - 21) < 0.01);
});

test('rotate and unrotate are inverses', () => {
  const p = [0.3, -1.2, 2.5];
  const r = [0.4, 1.1, -0.7];
  const back = mc.unrotate(mc.rotate(p, r), r);
  for (let k = 0; k < 3; k += 1) assert.ok(Math.abs(back[k] - p[k]) < 1e-9);
});
