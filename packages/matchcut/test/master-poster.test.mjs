import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as node from '../dist/node/index.js';

const tools = node.has('ffmpeg') && node.has('ffprobe');
const ff = (...args) => spawnSync('ffmpeg', ['-y', '-hide_banner', '-v', 'error', ...args], { maxBuffer: 8 << 20 });

test('poster mode embeds artwork without replacing frame zero or moving the soundtrack', { skip: !tools }, (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'mc-poster-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const video = path.join(dir, 'picture.mp4');
  const cover = path.join(dir, 'cover.png');
  const audio = path.join(dir, 'score.wav');
  const firstFrame = (file, stream, second) => {
    const r = ff('-ss', String(second), '-i', file, '-map', stream, '-frames:v', '1',
      '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-');
    assert.equal(r.status, 0, String(r.stderr));
    assert.ok(r.stdout.length >= 320 * 180 * 3);
    return r.stdout;
  };
  const make = (...args) => {
    const r = ff(...args);
    assert.equal(r.status, 0, String(r.stderr));
  };
  make('-f', 'lavfi', '-i', 'testsrc2=size=320x180:rate=30:duration=2.4', '-pix_fmt', 'yuv420p', video);
  make('-f', 'lavfi', '-i', 'color=c=red:size=640x360', '-frames:v', '1', cover);
  make('-f', 'lavfi', '-i', 'anoisesrc=d=1.5:a=0.07:seed=73', '-ar', '48000', audio);
  const out = path.join(dir, 'poster.mp4');
  const r = node.master({ video, audio, cover, coverMode: 'poster', out, phoneMb: 3 });
  assert.ok(r.phone);
  assert.ok(Math.abs(r.duration - 2.4) < 0.035);
  assert.ok(r.checks.find((c) => c.name === 'audio sync')?.pass);
  for (const file of [out, r.phone.file]) {
    const { width, height, duration, probe } = node.videoInfo(file);
    assert.deepEqual([width, height], [320, 180]);
    assert.ok(Math.abs(duration - 2.4) < 0.035);
    assert.equal(probe.streams.filter((s) => s.codec_type === 'video' && !s.disposition?.attached_pic).length, 1);
    assert.equal(probe.streams.find((s) => s.disposition?.attached_pic)?.width, 640);
    assert.equal(probe.streams.filter((s) => s.codec_type === 'audio').length, 1);
    const poster = firstFrame(file, '0:v:1', 0);
    assert.ok(poster[0] > 220 && poster[1] < 30 && poster[2] < 30);
    for (const second of [0, 2.3]) {
      const expected = firstFrame(video, '0:V:0', second);
      const picture = firstFrame(file, '0:V:0', second);
      const error = picture.reduce((sum, val, i) => sum + Math.abs(val - expected[i]), 0) / expected.length;
      assert.ok(error < 8, `picture shifted at ${second} s: mean RGB error ${error}`);
    }
  }
});

test('poster mode rejects incompatible preroll options', () => {
  const args = { video: fileURLToPath(new URL('../../../package.json', import.meta.url)), out: 'unused.mp4' };
  assert.throws(() => node.master({ ...args, coverMode: 'poster' }), /poster needs --cover/);
  assert.throws(() => node.master({ ...args, cover: args.video, coverMode: 'poster', hold: 0 }), /apply only to preroll/);
  assert.throws(() => node.master({ ...args, coverMode: 'other' }), /must be poster or preroll/);
});


test('master CLI accepts a poster for a vertical export and rejects missing mode values', { skip: !tools }, (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'mc-poster-cli-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const bin = new URL('../bin/matchcut.mjs', import.meta.url);
  const video = path.join(dir, 'vertical.mp4');
  const cover = path.join(dir, 'cover.png');
  const out = path.join(dir, 'out.mp4');
  const run = (...args) => spawnSync(process.execPath, [fileURLToPath(bin), 'master', '--video', video, ...args],
    { encoding: 'utf8' });
  assert.equal(ff('-f', 'lavfi', '-i', 'testsrc2=size=180x320:rate=30:duration=1', video).status, 0);
  assert.equal(ff('-f', 'lavfi', '-i', 'color=yellow:s=180x320', '-frames:v', '1', cover).status, 0);
  const bad = run('--cover-mode', '--no-phone');
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /needs poster or preroll/);
  const good = run('--cover', cover, '--cover-mode=poster', '--no-phone', '--out', out);
  assert.equal(good.status, 0, good.stdout + good.stderr);
  assert.ok(node.qa({ file: out, aspect: '9:16' }).checks.find((c) => c.name === 'aspect')?.pass);
  assert.ok(node.probe(out).streams.some((s) => s.disposition?.attached_pic));
});
