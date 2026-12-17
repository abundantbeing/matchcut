import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { mc } from './helpers.mjs';
import * as node from '../dist/node/index.js';

const scene = () => {
  const shot = (gain, frames) => ({ frames, look: { look: 'smooth' }, draw: (f) => mc.fill(f, { x: 0, y: 0, w: f.width, h: f.height }, gain, mc.MAT.ink, 1), post: false });
  return mc.edit({ width: 160, height: 90, fps: 10, shots: [{ id: 'tease', ...shot(0.2, 12) }, { id: 'hero', ...shot(0.7, 8) }], transitions: { tease: { kind: 'dissolve', frames: 6 } } });
};

test('shotList gives each shot its place, length and a board frame inside it', () => {
  const shots = node.shotList(scene());
  assert.deepEqual(shots.map((s) => [s.id, s.start, s.frames, s.key]), [['tease', 0, 12, 6], ['hero', 12, 8, 16]]);
  assert.equal(shots[1].in, '0:01.20');
  assert.equal(shots[1].out, '0:02.00');
  assert.equal(node.shotList(scene(), { keys: { hero: 99 } })[1].key, 19);
  assert.throws(() => node.shotList(scene(), { keys: { nope: 1 } }), /no shot named "nope"/);
});

test('renderBoard holds one still per shot for exactly the length of the film and writes the shot list', async () => {
  const out = path.join(mkdtempSync(path.join(tmpdir(), 'mc-board-')), 'board.mp4');
  const r = await node.renderBoard(scene(), { out });
  const count = spawnSync('ffprobe', ['-v', 'error', '-count_frames', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', out], { encoding: 'utf8' }).stdout.trim();
  assert.equal(Number(count), 20);
  const { color_range, color_space, color_transfer, color_primaries } = node.videoInfo(out).stream;
  assert.deepEqual([color_range, color_space, color_transfer, color_primaries], ['tv', 'bt709', 'bt709', 'bt709']);
  const table = readFileSync(r.list, 'utf8');
  assert.match(table, /\| 1 \| tease \| 0:00.00 \| 0:01.20 \| 1.20 \| 6 \|/);
  assert.match(table, /\| 2 \| hero \| 0:01.20 \| 0:02.00 \| 0.80 \| 16 \|/);
});

test('renderBoard lays the track under the board so the cut can be timed to the music', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'mc-board-'));
  const track = path.join(dir, 'track.wav');
  spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=220:duration=5', track]);
  const out = path.join(dir, 'board.mp4');
  await node.renderBoard(scene(), { out, audio: track });
  const info = node.videoInfo(out);
  assert.ok(info.audio);
  assert.ok(Math.abs(info.duration - 2) < 0.1);
});

test('a short music cue leaves every shot on the board', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'mc-board-'));
  const track = path.join(dir, 'cue.wav');
  node.ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=220:duration=0.5', track]);
  const out = path.join(dir, 'board.mp4');
  await node.renderBoard(scene(), { out, audio: track });
  const frames = node.run('ffprobe', ['-v', 'error', '-count_frames', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', out]);
  assert.equal(Number(frames.stdout), 20);
  assert.ok(node.loudness(out).TP > -30);
});
