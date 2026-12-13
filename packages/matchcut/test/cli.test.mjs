import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cli = (...args) => spawnSync(process.execPath, [path.join(root, 'bin', 'matchcut.mjs'), ...args], { encoding: 'utf8' });

test('help lists every command', () => {
  const r = cli('--help');
  assert.equal(r.status, 0);
  for (const c of ['doctor', 'new', 'brand', 'check', 'score', 'render', 'looks', 'sheet', 'qa', 'master']) assert.match(r.stdout, new RegExp(`\\n  ${c}\\b`));
});

test('an unknown command fails with a hint', () => {
  const r = cli('nope');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /unknown command "nope"/);
});

test('check passes the starter film spec', () => {
  const r = cli('check', path.join(root, 'starters', 'scene', 'film.json'));
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /14\.0 s, 5 beats/);
});

test('new copies the starter and names the project after its folder', () => {
  const dir = path.join(mkdtempSync(path.join(tmpdir(), 'mc-')), 'My Film');
  const r = cli('new', dir);
  assert.equal(r.status, 0, r.stderr);
  const pkg = JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8'));
  assert.equal(pkg.name, 'my-film');
  assert.ok(pkg.dependencies.matchcut);
  assert.ok(existsSync(path.join(dir, 'film.mjs')) && existsSync(path.join(dir, 'film.json')) && existsSync(path.join(dir, 'brand.json')));
  assert.equal(cli('new', dir).status, 1);
});

test('new --remotion layers the Remotion entry, pins its packages and ships the font', () => {
  const dir = path.join(mkdtempSync(path.join(tmpdir(), 'mc-')), 'film');
  assert.equal(cli('new', dir, '--remotion').status, 0);
  const pkg = JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8'));
  assert.equal(pkg.dependencies.remotion, '4.0.549');
  assert.equal(pkg.dependencies['@remotion/cli'], '4.0.549');
  assert.ok(pkg.scripts.studio && pkg.scripts.render);
  for (const f of ['src/index.ts', 'src/Film.tsx', 'shots.mjs', 'public/SpaceMono-Regular.ttf', 'public/OFL.txt']) assert.ok(existsSync(path.join(dir, f)), f);
  assert.ok(!existsSync(path.join(dir, 'package.remotion.json')));
});

test('score writes a plan and records it so the next film sounds different', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'mc-'));
  const out = path.join(dir, 'score.json');
  const used = path.join(dir, 'used.json');
  const film = path.join(root, 'starters', 'scene', 'film.json');
  assert.equal(cli('score', film, '--out', out, '--avoid', used).status, 0);
  const first = JSON.parse(readFileSync(out, 'utf8'));
  assert.equal(first.total, 14);
  assert.equal(cli('score', film, '--out', out, '--avoid', used).status, 0);
  const second = JSON.parse(readFileSync(out, 'utf8'));
  assert.ok(!(first.key === second.key && first.mode === second.mode));
  assert.equal(JSON.parse(readFileSync(used, 'utf8')).length, 2);
});
