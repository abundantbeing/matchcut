import test from 'node:test';
import assert from 'node:assert/strict';
import { brightness, createCanvas, mc } from './helpers.mjs';

const W = 640;
const H = 360;

const draw = (f) => {
  const b = mc.basis(mc.aim([0, 1, -6], [0, 0, 0]), W, H);
  mc.march(f, b, mc.scene([{ sdf: mc.sphere(1.4), mat: mc.MAT.brand }]));
};

for (const look of mc.LOOK_NAMES) {
  test(`${look} paints a lit scene and an empty one`, () => {
    const lit = createCanvas(W, H);
    const dark = createCanvas(W, H);
    const stage = mc.createStage({ width: W, height: H, look: { look } });
    mc.renderFrame(lit.getContext('2d'), stage, 0, draw, false);
    mc.renderFrame(dark.getContext('2d'), stage, 0, () => {}, false);
    assert.ok(brightness(lit) > brightness(dark) + 0.01, `${look} lit ${brightness(lit)} vs empty ${brightness(dark)}`);
  });
}

test('every look keeps the background colour where there is no light', () => {
  for (const look of mc.LOOK_NAMES) {
    const c = createCanvas(64, 64);
    const stage = mc.createStage({ width: 64, height: 64, look: { look }, brand: mc.mergeBrand({ colors: { bg: '#102030' } }) });
    mc.renderFrame(c.getContext('2d'), stage, 0, () => {}, false);
    const px = c.getContext('2d').getImageData(32, 32, 1, 1).data;
    assert.deepEqual([px[0], px[1], px[2]], [0x10, 0x20, 0x30], look);
  }
});

test('glyph table covers printable ASCII with six-sample shapes', () => {
  assert.equal(mc.GLYPH_TABLE.length, 94);
  for (const [ch, shape, ink] of mc.GLYPH_TABLE) {
    assert.equal(typeof ch, 'string');
    assert.equal(shape.length, mc.GLYPH_SUB_X * mc.GLYPH_SUB_Y);
    assert.ok(ink >= 0 && ink <= 1);
  }
});

test('makeLook rejects an unknown look by name', () => {
  assert.throws(() => mc.makeLook({ look: 'nope' }));
});

test('Bayer matrices hold every threshold once', () => {
  for (const size of [2, 4, 8]) {
    const seen = new Set();
    for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) seen.add(mc.bayer(size, x, y));
    assert.equal(seen.size, size * size);
  }
});
