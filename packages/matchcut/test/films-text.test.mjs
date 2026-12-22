import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as node from '../dist/node/index.js';

const examples = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'examples');
const films = [{ name: 'autoplan', needs: '@fontsource/manrope' }];

for (const film of films) {
  const dir = path.join(examples, film.name);
  const ready = existsSync(path.join(dir, 'node_modules', ...film.needs.split('/')));
  test(`${film.name}: no line of copy is held over another or off the frame`, { skip: !ready && `npm install in examples/${film.name}` }, async () => {
    const scene = (await import(pathToFileURL(path.join(dir, 'film.mjs')).href)).default;
    const report = await node.textAudit(scene, { every: 8 });
    assert.deepEqual(report.findings.filter((f) => f.level === 'error').map((f) => f.note), []);
  });
}
