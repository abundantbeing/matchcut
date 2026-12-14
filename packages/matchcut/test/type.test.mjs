import test from 'node:test';
import assert from 'node:assert/strict';
import { GlobalFonts } from '@napi-rs/canvas';
import { mc, createCanvas, brightness } from './helpers.mjs';

test('decode resolves to the text by the end and is empty before it starts', () => {
  const text = 'Ship the film';
  assert.equal(mc.decode(text, { frame: 0, start: 10, duration: 20 }), '');
  assert.equal(mc.decode(text, { frame: 30, start: 10, duration: 20 }), text);
  const mid = mc.decode(text, { frame: 18, start: 10, duration: 20 });
  assert.ok(mid.length > 0 && mid.length <= text.length);
});

test('decode is deterministic per frame', () => {
  const o = { frame: 14, start: 10, duration: 20 };
  assert.equal(mc.decode('deterministic', o), mc.decode('deterministic', o));
});

test('reading time grows with words', () => {
  assert.ok(mc.readingFrames('one two three four five six seven eight') > mc.readingFrames('one'));
  assert.equal(mc.readingFrames('a', 30, 180, 1.2), 36);
});

test('stagger staggers', () => {
  const s = mc.stagger(4, 8, 0, 4, 8);
  assert.ok(s[0].t > s[1].t && s[1].t > s[2].t);
  assert.equal(s[3].t, 0);
});

test('text masks have ink inside and none at the border', () => {
  if (GlobalFonts.families.length === 0) return;
  const m = mc.maskFromText('MC', { size: 80 });
  let ink = 0;
  for (const a of m.alpha) ink += a;
  assert.ok(ink > 50);
  for (let x = 0; x < m.width; x += 1) assert.equal(m.alpha[x], 0);
});

test('a text mask with two lines is taller than one, and rules add ink between them', () => {
  if (GlobalFonts.families.length === 0) return;
  const one = mc.maskFromText('MC', { size: 60 });
  const two = mc.maskFromText('MC\nMC', { size: 60 });
  const ruled = mc.maskFromText('MC\nMC', { size: 60, rules: 4 });
  const ink = (m) => m.alpha.reduce((s, a) => s + a, 0);
  assert.ok(two.height > one.height * 1.6);
  assert.ok(ink(ruled) > ink(two));
});

GlobalFonts.registerFromPath(new URL('../fonts/SpaceGrotesk-Bold.woff2', import.meta.url).pathname, 'Space Grotesk');

const titleCanvas = (frame, o = {}) => {
  const cv = createCanvas(400, 120);
  const g = cv.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, 400, 120);
  mc.title(g, frame, 'LAUNCH', { x: 200, y: 80, size: 60, font: 'Space Grotesk', weight: 700, align: 'center', at: 10, frames: 12, stagger: 1, ...o });
  return cv;
};

test('title draws nothing before it starts and stays sharp once it settles', () => {
  assert.equal(brightness(titleCanvas(5)), 0);
  const settled = titleCanvas(60);
  assert.ok(brightness(settled) > 0.03);
  const { data } = settled.getContext('2d').getImageData(0, 0, 400, 120);
  let solid = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i - 3] > 250) solid += 1;
  assert.ok(solid > 300);
});

test('title comes into focus: half way in it is softer than settled', () => {
  const peak = (cv) => {
    const { data } = cv.getContext('2d').getImageData(0, 0, 400, 120);
    let solid = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i] > 250) solid += 1;
    return solid;
  };
  assert.ok(peak(titleCanvas(16)) < peak(titleCanvas(60)) * 0.5);
});

test('title centres on x and leaves once it is out', () => {
  const g = createCanvas(10, 10).getContext('2d');
  const layout = mc.titleLayout(g, 'LAUNCH', { x: 200, y: 80, size: 60, font: 'Space Grotesk', align: 'center', at: 0 });
  assert.ok(Math.abs(layout.x + layout.width / 2 - 200) < 0.01);
  assert.equal(layout.glyphs.length, 6);
  assert.equal(brightness(titleCanvas(90, { until: 70, out: 10 })), 0);
});
