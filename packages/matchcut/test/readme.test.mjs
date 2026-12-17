import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as node from '../dist/node/index.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readme = readFileSync(path.join(root, 'README.md'), 'utf8');
const hasFfmpeg = node.has('ffmpeg') && node.has('ffprobe');

test('the README scene runs as written', { skip: !hasFfmpeg }, () => {
  const block = readme.match(/## A scene in 20 lines\s+```js\n([\s\S]*?)```/);
  assert.ok(block, 'README has the scene example');
  const lines = block[1].trimEnd().split('\n').length;
  assert.ok(lines <= 26, `the example is ${lines} lines`);
  const dir = mkdtempSync(path.join(tmpdir(), 'mc-readme-'));
  const code = block[1]
    .replace("from 'matchcut/node'", `from '${pathToFileURL(path.join(root, 'dist/node/index.js')).href}'`)
    .replace("from 'matchcut'", `from '${pathToFileURL(path.join(root, 'dist/index.js')).href}'`)
    .replace('frames: 90', 'frames: 12')
    .replace('stills: [45]', 'stills: [6]');
  writeFileSync(path.join(dir, 'scene.mjs'), code);
  const r = spawnSync(process.execPath, ['scene.mjs'], { cwd: dir, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.ok(existsSync(path.join(dir, 'hello.mp4')));
  assert.equal(node.videoInfo(path.join(dir, 'hello.mp4')).width, 1280);
});

test('every command the README lists is a real command', () => {
  const help = spawnSync(process.execPath, [path.join(root, 'bin', 'matchcut.mjs'), '--help'], { encoding: 'utf8' }).stdout;
  for (const m of readme.matchAll(/\| `matchcut (\w+)/g)) assert.match(help, new RegExp(`\\n  ${m[1]}\\b`), m[1]);
});
