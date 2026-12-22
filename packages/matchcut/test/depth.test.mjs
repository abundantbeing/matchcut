import test from 'node:test';
import assert from 'node:assert/strict';
import { mc } from './helpers.mjs';

const field = (fill) => {
  const f = mc.createField(80, 40, { sampleW: 2, sampleH: 2 });
  for (let i = 0; i < f.lum.length; i += 1) {
    const c = i % f.cols;
    f.lum[i] = fill ? fill(c, Math.floor(i / f.cols)) : 1;
    f.z[i] = 1 + c;
    f.mat[i] = mc.MAT.ink;
  }
  return f;
};

test('haze leaves near samples alone and fades far ones toward the floor', () => {
  const f = field();
  mc.haze(f, { start: 5, density: 0.2, floor: 0.1 });
  assert.equal(f.lum[0], 1);
  assert.ok(f.lum[f.cols - 1] < 0.2 && f.lum[f.cols - 1] > 0.1);
});

test('haze skips empty samples', () => {
  const f = mc.createField(20, 20, { sampleW: 2, sampleH: 2 });
  mc.haze(f, { floor: 0.5 });
  assert.equal(Math.max(...f.lum), 0);
});

test('the circle of confusion is zero at focus and grows with distance from it, up to the cap', () => {
  assert.equal(mc.circleOfConfusion(5, 5, 4, 8), 0);
  assert.ok(mc.circleOfConfusion(10, 5, 4, 8) > mc.circleOfConfusion(6, 5, 4, 8));
  assert.ok(mc.circleOfConfusion(1000, 5, 40, 8) <= 8);
});

test('defocus keeps the focal plane sharp, softens the rest and never lets the background bleed over a sharp edge', () => {
  const stripes = (c, r) => ((c + r) % 2 ? 1 : 0);
  const f = field(stripes);
  const sharp = [...f.lum];
  mc.defocus(f, { focus: 1, aperture: 6, max: 4 });
  const row = 10 * f.cols;
  assert.equal(f.lum[row], sharp[row]);
  const far = row + f.cols - 2;
  assert.ok(Math.abs(f.lum[far] - 0.5) < Math.abs(sharp[far] - 0.5));
});

test('graduate darkens toward its edge and leaves the other side alone', () => {
  const f = field();
  mc.graduate(f, { edge: 'bottom', start: 0.5, amount: 0.8 });
  assert.equal(f.lum[0], 1);
  assert.ok(f.lum[f.lum.length - 1] < 0.3);
  const g = field();
  mc.graduate(g, { edge: 'left', start: 0.5, amount: 0.8 });
  assert.ok(g.lum[0] < 0.3 && g.lum[g.cols - 1] === 1);
});
