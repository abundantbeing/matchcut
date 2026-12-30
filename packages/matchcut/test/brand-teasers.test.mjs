import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as node from '../dist/node/index.js';

const teasers = ['night-rail', 'oddmorning'];
const canProbe = node.has('ffmpeg') && node.has('ffprobe');

for (const name of teasers) {
  const dir = new URL(`../../../examples/${name}/`, import.meta.url);
  const review = fileURLToPath(new URL('review.mp4', dir));

  test(`${name} ships a small review, a poster and the design system it was made from`, () => {
    assert.ok(statSync(review).size <= 2500000);
    const poster = readFileSync(new URL('poster.webp', dir));
    assert.equal(poster.subarray(8, 12).toString('ascii'), 'WEBP');
    for (const file of ['DESIGN.md', 'brand.md', 'world.md', 'times.json']) assert.ok(statSync(new URL(file, dir)).size > 0, file);
  });

  test(`${name} review passes qa with its sound and keeps the brand's ground`, { skip: !canProbe }, () => {
    const brand = JSON.parse(readFileSync(new URL('brand.json', dir), 'utf8'));
    const r = node.qa({ file: review, requireAudio: true, palette: { colors: brand.colors, shares: brand.shares } });
    for (const c of r.checks.filter((c) => c.name !== 'palette')) assert.ok(c.pass, `${c.name}: ${c.detail}`);
    const top = Object.entries(r.shares).sort((a, b) => b[1] - a[1])[0][0];
    assert.equal(top, 'bg');
  });
}
