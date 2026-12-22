import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as node from '../dist/node/index.js';

const fakeFont = (files) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'mc-font-'));
  const pkg = path.join(dir, 'node_modules', '@fontsource', 'old-standard-tt');
  mkdirSync(path.join(pkg, 'files'), { recursive: true });
  writeFileSync(path.join(pkg, 'package.json'), JSON.stringify({ name: '@fontsource/old-standard-tt', version: '1.0.0' }));
  for (const f of files) writeFileSync(path.join(pkg, 'files', f), '');
  return pathToFileURL(path.join(dir, 'film.mjs')).href;
};

test('fontsource finds the latin file at the weight asked for and names the family', () => {
  const from = fakeFont(['old-standard-tt-latin-700-normal.woff2', 'old-standard-tt-cyrillic-700-normal.woff2']);
  const f = node.fontsource('@fontsource/old-standard-tt', { weight: 700, from });
  assert.match(f.path, /old-standard-tt-latin-700-normal\.woff2$/);
  assert.equal(f.family, 'Old Standard Tt');
});

test('fontsource falls back to the only subset a script font has', () => {
  const from = fakeFont(['old-standard-tt-egyptian-hieroglyphs-400-normal.woff2']);
  assert.match(node.fontsource('@fontsource/old-standard-tt', { from }).path, /egyptian-hieroglyphs-400/);
});

test('fontsource says what to install, and which weights and subsets exist', () => {
  assert.throws(() => node.fontsource('cinzel'), /Fontsource package/);
  assert.throws(() => node.fontsource('@fontsource/not-a-font-at-all', { from: fakeFont([]) }), /npm install @fontsource\/not-a-font-at-all/);
  const from = fakeFont(['old-standard-tt-latin-400-normal.woff2']);
  assert.throws(() => node.fontsource('@fontsource/old-standard-tt', { weight: 900, from }), /It has: none/);
  assert.throws(() => node.fontsource('@fontsource/old-standard-tt', { subset: 'greek', from }), /It has: latin-400-normal/);
});
