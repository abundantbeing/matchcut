import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ffmpeg, has, qa } from '../dist/node/index.js';

const bin = fileURLToPath(new URL('../bin/matchcut.mjs', import.meta.url));
const cli = (...args) => spawnSync(process.execPath, [bin, 'qa', ...args], { encoding: 'utf8' });
const canEncode = has('ffmpeg') && has('ffprobe');

test('export QA checks the requested display ratio and leaves unconstrained delivery alone', { skip: !canEncode }, (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'mc-aspect-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const make = (name, dimensions, sar) => {
    const file = path.join(dir, name + '.mp4');
    const filter = sar ? ['-vf', 'setsar=' + sar] : [];
    ffmpeg(['-f', 'lavfi', '-i', 'color=c=0x304050:size=' + dimensions + ':rate=6:duration=1', ...filter, '-c:v', 'libx264', file]);
    return file;
  };
  const wide = make('landscape', '160x90');
  const short = make('portrait', '80x100');
  const anamorphic = make('anamorphic', '160x90', '3/4');
  const rotated = path.join(dir, 'rotated.mp4');
  const ffmpegHelp = spawnSync('ffmpeg', ['-hide_banner', '-h', 'full'], { encoding: 'utf8' }).stdout;
  const rotation = ffmpegHelp.includes('-display_rotation')
    ? ['-display_rotation:v:0', '90', '-i', wide, '-c', 'copy']
    : ['-i', wide, '-c', 'copy', '-metadata:s:v:0', 'rotate=90'];
  ffmpeg([...rotation, rotated]);
  const check = (file, aspect, pass, actual) => {
    const r = cli(file, '--aspect', aspect, '--json');
    assert.equal(r.status, pass ? 0 : 1, r.stdout + r.stderr);
    const report = JSON.parse(r.stdout);
    const c = report.checks.find((x) => x.name === 'aspect');
    assert.equal(c.pass, pass);
    assert.ok(c.detail.startsWith(actual + ' display'), c.detail);
    assert.equal(report.findings.some((f) => f.check === 'aspect' && f.level === 'error'), !pass);
  };

  assert.equal(qa({ file: short }).checks.some((c) => c.name === 'aspect'), false);
  check(short, '16:9', false, '4:5');
  check(wide, '32:18', true, '16:9');
  const inline = cli('--aspect=4:5', wide, '--json');
  assert.equal(inline.status, 1);
  assert.equal(JSON.parse(inline.stdout).findings[0].check, 'aspect');
  check(anamorphic, '16:9', false, '4:3');
  check(anamorphic, '4:3', true, '4:3');
  check(rotated, '16:9', false, '9:16');
  check(rotated, '9:16', true, '9:16');
});

test('export QA rejects empty or malformed aspect constraints before probing', () => {
  for (const aspect of ['0:1', '16/9', '16:9x', '16:-9', '16: 9'])
    assert.throws(() => qa({ file: 'missing.mp4', aspect }), /aspect must be width:height/);
  const duplicate = cli('missing.mp4', '--aspect', '16:9', '--aspect=4:5');
  assert.equal(duplicate.status, 1);
  assert.match(duplicate.stderr, /only once/);
  const r = cli('missing.mp4', '--aspect', '--json');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /--aspect needs a ratio/);
});
