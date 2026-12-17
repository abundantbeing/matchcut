import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ffmpeg, has, qa } from '../dist/node/index.js';

const tools = has('ffmpeg') && has('ffprobe');
const cli = fileURLToPath(new URL('../bin/matchcut.mjs', import.meta.url));

test('QA catches a picture cut short even if audio and poster make the file look complete', { skip: !tools }, (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'mc-frame-count-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'short.mp4');
  const cover = path.join(dir, 'poster.jpg');
  ffmpeg(['-f', 'lavfi', '-i', 'color=yellow:s=480x270', '-frames:v', '1', '-update', '1', cover]);
  ffmpeg(['-f', 'lavfi', '-i', 'testsrc2=s=160x90:r=30:d=1',
    '-f', 'lavfi', '-i', 'sine=frequency=220:duration=2', '-i', cover,
    '-map', '0:v:0', '-map', '1:a:0', '-map', '2:v:0',
    '-c:v:0', 'libx264', '-c:a', 'aac', '-c:v:1', 'copy', '-disposition:v:1', 'attached_pic', file]);
  const check = (frames) => spawnSync(process.execPath, [cli, 'qa', file, '--frames', String(frames), '--json'],
    { encoding: 'utf8' });
  assert.equal(qa({ file }).checks.some((c) => c.name === 'frames'), false);
  const bad = check(60);
  assert.equal(bad.status, 1, bad.stdout + bad.stderr);
  const report = JSON.parse(bad.stdout);
  assert.ok(report.duration >= 2);
  assert.deepEqual(report.checks[0], { name: 'frames', pass: false, detail: '30 decoded picture frames, expected 60' });
  assert.equal(check(30).status, 0);
});

test('frame count must be a positive integer before probing the video', () => {
  for (const frames of [0, -1, 1.1, NaN, Infinity])
    assert.throws(() => qa({ file: 'missing.mp4', frames }), /positive whole number/);
});
