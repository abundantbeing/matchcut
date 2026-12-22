import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { blenderStudioPath, findBlender, renderBlender } from '../dist/node/blender.js';

test('Blender renders with the bundled studio from a scene outside the package', (t) => {
  const runner = findBlender();
  if (runner?.kind !== 'blender') return t.skip('requires a Blender executable');
  const dir = mkdtempSync(join(tmpdir(), 'mc blender '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const scene = join(dir, 'test scene.py');
  const out = join(dir, 'plates');
  writeFileSync(scene, [
    'import os',
    'from pathlib import Path',
    'import matchcut_studio',
    'out = Path(os.environ["MATCHCUT_OUT"])',
    'matchcut_studio.reset(size=(16, 16), frames=1, samples=1)',
    'matchcut_studio.camera(fstop=None)',
    'matchcut_studio.render(out)',
    '(out / "studio.txt").write_text(matchcut_studio.__file__, encoding="utf-8")',
  ].join('\n'));
  renderBlender({ scene, out, runner });
  assert.equal(realpathSync(readFileSync(join(out, 'studio.txt'), 'utf8')), realpathSync(blenderStudioPath()));
  assert.equal(readFileSync(join(out, '0001.png')).subarray(1, 4).toString(), 'PNG');
});
