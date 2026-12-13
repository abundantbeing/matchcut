import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mc } from './helpers.mjs';
import * as node from '../dist/node/index.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cli = (...args) => spawnSync(process.execPath, [path.join(root, 'bin', 'matchcut.mjs'), ...args], { encoding: 'utf8' });

test('evenFrames spreads picks over the film and stays inside it', () => {
  const f = node.evenFrames(100, 4);
  assert.deepEqual(f, [13, 38, 63, 88]);
  assert.ok(node.evenFrames(3, 8).every((n) => n >= 0 && n < 3));
});

const scene = () => {
  const shot = (gain) => ({ frames: 30, look: { look: 'smooth' }, draw: (f) => mc.fill(f, { x: 0, y: 0, w: f.width, h: f.height }, gain, mc.MAT.ink, 1), post: false });
  return mc.edit({ width: 160, height: 90, fps: 30, shots: [{ id: 'a', ...shot(0.2) }, { id: 'b', ...shot(0.6) }], transitions: { a: { kind: 'dissolve', frames: 20 } } });
};

test('frameSheet writes one image from a scene without encoding video', async () => {
  const out = path.join(mkdtempSync(path.join(tmpdir(), 'mc-sheet-')), 'deep', 'sheet.png');
  await node.frameSheet(scene(), [0, 30, 59], out, { columns: 3, width: 80 });
  assert.ok(existsSync(out));
});

test('the frames command checks its frame list', () => {
  const r = cli('frames', path.join(root, 'starters', 'scene', 'film.mjs'), '--at', 'soon');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /--at takes frame numbers/);
});
