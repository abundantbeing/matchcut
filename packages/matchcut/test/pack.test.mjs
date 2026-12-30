import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

test('the generated Remotion starter typechecks against the built package', (t) => {
  const dir = mkdtempSync(path.join(root, 'test', 'mc-remotion-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const init = spawnSync(process.execPath, [path.join(root, 'bin', 'matchcut.mjs'), 'new', dir, '--remotion'], { encoding: 'utf8' });
  assert.equal(init.status, 0, init.stderr);
  const tsc = fileURLToPath(import.meta.resolve('typescript/bin/tsc'));
  const check = spawnSync(process.execPath, [tsc, '--noEmit'], { cwd: dir, encoding: 'utf8' });
  assert.equal(check.status, 0, check.stdout + check.stderr);
});

test('the npm package ships what a user needs and nothing else', () => {
  const r = spawnSync(npm, ['pack', '--dry-run', '--json', '--ignore-scripts'], { cwd: root, encoding: 'utf8', shell: process.platform === 'win32' });
  assert.equal(r.status, 0, r.stderr);
  const files = JSON.parse(r.stdout)[0].files.map((f) => f.path);
  for (const need of ['README.md', 'LICENSE', 'package.json', 'bin/matchcut.mjs', 'fonts/SpaceMono-Regular.ttf', 'fonts/OFL.txt', 'dist/index.js', 'dist/index.d.ts', 'dist/node/index.js', 'dist/remotion/index.js', 'starters/scene/film.json', 'starters/paint/film.mjs', 'starters/remotion/src/Film.tsx'])
    assert.ok(files.includes(need), `missing ${need}`);
  for (const f of files) {
    assert.ok(!/^(src|test|scripts)\//.test(f), `ships ${f}`);
    assert.ok(!/node_modules|\/out\//.test(f), `ships ${f}`);
  }
});
