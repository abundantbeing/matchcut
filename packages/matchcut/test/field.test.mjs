import test from 'node:test';
import assert from 'node:assert/strict';
import { mc } from './helpers.mjs';

const make = () => mc.createField(100, 60, { sampleW: 10, sampleH: 10 });

test('a field covers its frame in samples', () => {
  const f = make();
  assert.equal(f.cols, 10);
  assert.equal(f.rows, 6);
  assert.ok(f.z.every((z) => z === Infinity));
});

test('splat keeps the nearest light', () => {
  const f = make();
  mc.splat(f, 15, 15, 5, 0.4, mc.MAT.brand);
  mc.splat(f, 15, 15, 9, 1, mc.MAT.danger);
  const i = mc.indexAt(f, 15, 15);
  assert.equal(f.mat[i], mc.MAT.brand);
  assert.ok(Math.abs(f.lum[i] - 0.4) < 1e-6);
  mc.splat(f, 15, 15, 2, 0.7, mc.MAT.accent);
  assert.equal(f.mat[i], mc.MAT.accent);
});

test('samples outside the frame are ignored', () => {
  const f = make();
  assert.equal(mc.indexAt(f, -1, 5), -1);
  assert.equal(mc.indexAt(f, 5, 60), -1);
  mc.splat(f, 500, 500, 1, 1, 1);
  mc.blob(f, -400, 20, 30, 1, 1);
  assert.ok(f.lum.every((v) => v === 0));
});

test('clearField resets light, material, depth and labels', () => {
  const f = make();
  mc.blob(f, 50, 30, 20, 1, mc.MAT.ink);
  mc.label(f, 10, 10, 'hi');
  mc.clearField(f);
  assert.ok(f.lum.every((v) => v === 0) && f.mat.every((v) => v === 0) && f.z.every((v) => v === Infinity));
  assert.equal(f.labels.length, 0);
});

test('a 2D shader only brightens and a 3D shader depth tests', () => {
  const f = make();
  mc.splat(f, 5, 5, 1, 0.8, mc.MAT.brand);
  mc.shade(f, () => [0.3, mc.MAT.ink]);
  assert.equal(f.mat[0], mc.MAT.brand);
  mc.shade(f, () => [0.2, mc.MAT.danger, 0.5]);
  assert.equal(f.mat[0], mc.MAT.danger);
});

test('disperse spreads light outward and fades it', () => {
  const f = mc.createField(200, 200, { sampleW: 4, sampleH: 4 });
  mc.line(f, 60, 100, 140, 100, 1, mc.MAT.brand, 2);
  const before = f.lum.reduce((a, b) => a + b, 0);
  const rows = (g) => new Set([...g.lum].flatMap((v, i) => (v > 0 ? [Math.floor(i / g.cols)] : []))).size;
  const rowsBefore = rows(f);
  mc.disperse(f, 0.6, { cx: 100, cy: 140 });
  assert.ok(rows(f) > rowsBefore * 3);
  assert.ok(f.lum.reduce((a, b) => a + b, 0) < before);
  mc.disperse(f, 0);
});

test('a label darkens the light under it so copy always reads', () => {
  const f = make();
  mc.shade(f, () => [1, mc.MAT.brand]);
  mc.label(f, 50, 30, 'copy', { size: 10, align: 'center' });
  mc.knockoutLabels(f, () => 30);
  assert.equal(f.lum[mc.indexAt(f, 50, 30)], 0);
  assert.equal(f.lum[mc.indexAt(f, 5, 5)], 1);
});

test('knockout 0 leaves the light under a label alone', () => {
  const f = make();
  mc.shade(f, () => [1, mc.MAT.brand]);
  mc.label(f, 50, 30, 'copy', { size: 10, align: 'center', knockout: 0 });
  mc.knockoutLabels(f, () => 30);
  assert.ok(f.lum.every((v) => v === 1));
});
