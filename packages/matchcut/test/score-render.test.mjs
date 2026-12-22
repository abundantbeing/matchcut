import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mc } from './helpers.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const assets = path.join(root, '..', '..', 'skills', 'score', 'assets');
const python = [process.env.MATCHCUT_PYTHON, 'python', 'python3'].filter(Boolean).find((c) => spawnSync(c, ['-c', 'import numpy, scipy, soundfile'], { encoding: 'utf8' }).status === 0);
const ready = Boolean(python);

const films = [path.join(root, 'starters', 'scene', 'film.json'), path.join(root, '..', '..', 'examples', 'launch-film', 'film.json')].filter((f) => existsSync(f));

for (const file of films) test(`the code band leaves ${path.basename(path.dirname(file))} room for its hits`, { skip: !ready && 'needs a Python with numpy, scipy and soundfile (MATCHCUT_PYTHON picks one)' }, () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'mc-score-'));
  const film = JSON.parse(readFileSync(file, 'utf8'));
  const plan = path.join(dir, 'score.json');
  writeFileSync(plan, JSON.stringify(mc.scoreFromFilm(film)));
  const r = spawnSync(python, [path.join(assets, 'score.py'), plan, '--out', path.join(dir, 'score.wav')], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const plr = Number(r.stdout.match(/peak-to-loudness ([\d.]+) dB/)?.[1]);
  assert.ok(plr >= 12, r.stdout);
  assert.deepEqual(JSON.parse(readFileSync(path.join(dir, 'score.wav.matchcut.json'), 'utf8')), { source: 'code-band', use: 'temp' });
});
