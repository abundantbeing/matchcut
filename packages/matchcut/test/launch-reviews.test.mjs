import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { has } from '../dist/node/index.js';
import { mc } from './helpers.mjs';

const root = new URL('../../../examples/launch-cuts/', import.meta.url);
const examples = readdirSync(root, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && existsSync(new URL(entry.name + '/film.json', root)))
  .map((entry) => entry.name).sort();
const canProbe = has('ffprobe');

test('each launch cut includes a small playable review and a poster', () => {
  assert.ok(examples.length >= 4);
  for (const name of examples) {
    const dir = new URL(name + '/', root);
    const video = statSync(new URL('review.mp4', dir));
    assert.ok(video.size > 32000 && video.size <= 2500000, name + ' review file size');
    const poster = readFileSync(new URL('poster.webp', dir));
    assert.equal(poster.subarray(0, 4).toString('ascii'), 'RIFF', name + ' poster');
    assert.equal(poster.subarray(8, 12).toString('ascii'), 'WEBP', name + ' poster');
  }
});

for (const name of examples) {
  test(name + ' review preserves the full cut, display aspect and stereo sound', { skip: !canProbe }, () => {
    const dir = new URL(name + '/', root);
    const film = JSON.parse(readFileSync(new URL('film.json', dir), 'utf8'));
    const duration = mc.cuesFromFilm(film).total / film.fps;
    assert.ok(Number.isFinite(duration) && duration > 0);
    const probe = spawnSync('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json',
      fileURLToPath(new URL('review.mp4', dir))], { encoding: 'utf8' });
    assert.equal(probe.status, 0, probe.stderr);
    const streams = JSON.parse(probe.stdout).streams;
    const picture = streams.filter((s) => s.codec_type === 'video' && !s.disposition.attached_pic);
    const sound = streams.filter((s) => s.codec_type === 'audio');
    assert.equal(picture.length, 1);
    assert.equal(sound.length, 1);
    const [video] = picture;
    const [audio] = sound;
    assert.equal(video.codec_name, 'h264');
    const expected = mc.FORMATS[film.format];
    const [dw, dh] = video.display_aspect_ratio.split(':').map(Number);
    assert.equal(dw * expected.height, dh * expected.width);
    assert.equal(video.avg_frame_rate, '30/1');
    const shortEdge = Math.min(video.height, video.width);
    assert.ok(shortEdge >= 450 && shortEdge <= 480);
    assert.equal(audio.codec_name, 'aac');
    assert.equal(audio.channels, 2);
    assert.ok(Math.abs(Number(video.duration) - duration) <= 1 / 30);
    assert.ok(Math.abs(Number(audio.duration) - Number(video.duration)) <= 1 / 30);
  });
}
