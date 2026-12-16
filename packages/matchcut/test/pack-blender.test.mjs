import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

test('npm packs the Blender source without local Python bytecode', (t) => {
  const cache = path.join(root, 'blender', '__pycache__');
  mkdirSync(cache, { recursive: true });
  const bytecode = path.join(cache, 'package-test.cpython.pyc');
  writeFileSync(bytecode, Buffer.from('local test artifact'));
  t.after(() => rmSync(bytecode, { force: true }));
  const r = spawnSync(npm, ['pack', '--dry-run', '--json', '--ignore-scripts'], {
    cwd: root, encoding: 'utf8', shell: process.platform === 'win32',
  });
  assert.equal(r.status, 0, r.stderr);
  const files = JSON.parse(r.stdout)[0].files.map((f) => f.path);
  assert.ok(files.includes('blender/matchcut_studio.py'));
  assert.ok(!files.some((f) => f.includes('/__pycache__/') || f.endsWith('.pyc')), files.filter((f) => f.endsWith('.pyc')).join(', '));
});
