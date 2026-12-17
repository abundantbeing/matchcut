import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { contactSheet, ffmpeg, has } from '../dist/node/index.js';

const tools = has('ffmpeg') && has('ffprobe');
const cli = fileURLToPath(new URL('../bin/matchcut.mjs', import.meta.url));

test('selected contact sheets sample the decoded cut in the exact requested order', { skip: !tools }, async (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'mc-sheet-at-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'three.mp4');
  const cover = path.join(dir, 'cover.jpg');
  ffmpeg(['-f', 'lavfi', '-i', 'color=yellow:s=480x270', '-frames:v', '1', '-update', '1', cover]);
  ffmpeg([
    '-f', 'lavfi', '-i', 'color=red:s=160x90:r=30:d=3', '-i', cover,
    '-map', '0:v:0', '-map', '1:v:0',
    '-filter:v:0', "drawbox=c=lime:t=fill:enable='between(t,1,1.99)',drawbox=c=blue:t=fill:enable='gte(t,2)'",
    '-c:v:0', 'libx264', '-c:v:1', 'copy', '-disposition:v:1', 'attached_pic', file,
  ]);
  const out = path.join(dir, 'sheet.png');
  const at = [2.4, 0, 1.3];
  assert.equal(contactSheet({ file, out, width: 160, columns: 2, at }).frames, at.length);
  const sheet = await loadImage(out);
  const canvas = createCanvas(sheet.width, sheet.height);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(sheet, 0, 0);
  assert.deepEqual([sheet.width, sheet.height], [324, 184]);
  for (const [x, y, dominant] of [[80, 45, 2], [244, 45, 0], [80, 139, 1]]) {
    const pixel = [...ctx.getImageData(x, y, 1, 1).data.slice(0, 3)];
    assert.ok(pixel[dominant] > 230 && pixel.every((value, i) => i === dominant || value < 25), pixel.join(','));
  }
  assert.throws(() => contactSheet({ file, out, at: [3] }), /timestamps/);
  assert.throws(() => contactSheet({ file, out, at: [] }), /between 1 and 24/);
  const run = (...args) => spawnSync(process.execPath, [cli, 'sheet', file, '--out', out, ...args],
    { encoding: 'utf8' });
  assert.match(run('--at', '0,1.3', '--columns', '2').stdout, /2 frames \(0, 1.3 s\)/);
  assert.match(run('--at', '0', '--every', '1').stderr, /use either/);
});
