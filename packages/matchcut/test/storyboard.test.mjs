import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import * as node from '../dist/node/index.js';

const tools = node.has('ffmpeg') && node.has('ffprobe');

const spec = () => ({
  title: 'Ferry times',
  claim: 'The next boat, before you ask.',
  fps: 30,
  format: 'landscape',
  platforms: ['x'],
  beats: [
    { id: 'pier', kind: 'hook', start: 0, duration: 0.5, name: 'At the pier', copy: 'Which *boat*?', shows: 'A pier at dawn.', sound: 'Gulls.', notes: 'A moment people know.' },
    { id: 'answer', kind: 'proof', start: 0.5, duration: 0.5, copy: 'Next boat in *4* min.', source: 'timetable.json at 07:02' },
  ],
});

const scene = (shade) => ({ width: 320, height: 180, fps: 30, frames: 30, paint(ctx, f) { ctx.fillStyle = shade; ctx.fillRect(0, 0, 320, 180); ctx.fillStyle = '#ff6600'; ctx.fillRect(f * 8, 60, 40, 40); } });

test('a storyboard drafts each beat with its sound, and a redo adds a version beside the old one', { skip: !tools }, async (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'mc-board-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const audio = path.join(dir, 'score.wav');
  assert.equal(spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=330:duration=1', '-ar', '48000', audio]).status, 0);
  const out = path.join(dir, 'storyboard');
  const first = await node.buildStoryboard(scene('#202020'), spec(), { out, audio, colors: { bg: '#f4efe4', ink: '#17324a', accent: '#d9572b' }, command: 'npx matchcut storyboard film.mjs' });
  assert.deepEqual(first.rendered, ['pier', 'answer']);
  const clip = path.join(out, first.manifest.scenes[0].versions[0].clip);
  const probe = node.videoInfo(clip);
  assert.equal(probe.stream.width, 160);
  assert.ok(probe.audio);
  assert.ok(existsSync(path.join(out, first.manifest.scenes[1].versions[0].poster)));
  const again = await node.buildStoryboard(scene('#202020'), spec(), { out, audio });
  assert.deepEqual(again.rendered, []);
  const redo = await node.buildStoryboard(scene('#405060'), spec(), { out, audio, only: ['answer'] });
  assert.deepEqual(redo.rendered, ['answer']);
  assert.deepEqual(redo.manifest.scenes.map((s) => s.versions.map((v) => v.n)), [[1], [1, 2]]);
  assert.equal(redo.manifest.command, 'npx matchcut storyboard film.mjs');
  const moved = spec();
  moved.beats[0].copy = 'Which *ferry*?';
  assert.deepEqual((await node.buildStoryboard(scene('#202020'), moved, { out, audio })).rendered, ['pier']);
  assert.deepEqual((await node.buildStoryboard(scene('#202020'), moved, { out, audio, code: 'a' })).rendered, []);
  assert.deepEqual((await node.buildStoryboard(scene('#202020'), moved, { out, audio, code: 'b' })).rendered, ['pier', 'answer']);
  assert.deepEqual((await node.buildStoryboard(scene('#202020'), moved, { out, audio, code: 'c', only: ['pier'] })).rendered, ['pier']);
  const html = readFileSync(path.join(out, 'index.html'), 'utf8');
  assert.match(html, /"title":"Ferry times"/);
  assert.match(html, /clips\/answer-v3\.mp4/);
  assert.match(html, /--bg:#f4efe4/);
  assert.ok(!/<script[^>]+src=/.test(html));
  assert.match(html, /"copy":"Which \*ferry\*\?"/);
  assert.match(html, /\.say em\{/);
  const script = html.split('<script>')[1].split('</script>')[0];
  assert.doesNotThrow(() => new Function(script), 'the page script parses');
});

test('a storyboard refuses a beat that is not in the film', { skip: !tools }, async () => {
  await assert.rejects(node.buildStoryboard(scene('#000000'), spec(), { out: path.join(tmpdir(), 'mc-board-none'), only: ['dock'] }), /no beat named dock/);
});

test('the storyboard takes the brand\'s main colour when it can be seen on the ground, else the next', () => {
  assert.equal(node.lookFrom({ bg: '#f4efe4', ink: '#17324a', primary: '#b8441f', accent: '#2f9e5b' }).accent, '#b8441f');
  assert.equal(node.lookFrom({ bg: '#fff6d6', ink: '#1e2a1f', primary: '#ff5a36', accent: '#2f9e5b' }).accent, '#2f9e5b');
});

test('the storyboard page keeps its accent and muted text readable on the brand ground', () => {
  const light = node.pageColors({ bg: '#fdfbf6', ink: '#111111', accent: '#ffe066' });
  assert.equal(light.accent, '#111111');
  const dark = node.pageColors({ bg: '#0b0c10', ink: '#f5f5f5', accent: '#ff5a36' });
  assert.equal(dark.accent, '#ff5a36');
  for (const c of [light, dark]) assert.ok(/^#[0-9a-f]{6}$/.test(c.muted));
});
