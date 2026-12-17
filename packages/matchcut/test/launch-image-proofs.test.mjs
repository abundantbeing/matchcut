import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { has } from '../dist/node/index.js';

const root = new URL('../../../examples/launch-cuts/', import.meta.url);
const file = (name) => fileURLToPath(new URL(name, root));
const run = (name, ...args) => execFileSync(process.execPath, [file(name), ...args], { encoding: 'utf8' });
const canDecode = has('ffmpeg') && has('ffprobe');

test('Splitline outcome remains visible in the actual review during the opening', { skip: !canDecode }, () => {
  assert.match(run('splitline/visibility.mjs'), /66 decoded frames, minimum mask overlap/);
});

test('Stillwater rejects labels outside the printable face and real review pixels fit it', { skip: !canDecode }, () => {
  const shape = JSON.parse(run('stillwater/label.mjs'));
  assert.ok(shape.sweep.every((pose) => pose.pass));
  assert.equal(shape.old.pass, false);
  assert.equal(shape.slipped.pass, false);
  assert.equal(shape.oversize.pass, false);
  assert.match(run('stillwater/decoded-fit.mjs', file('stillwater/review.mp4')), /120 decoded pixel checks passed/);
});
