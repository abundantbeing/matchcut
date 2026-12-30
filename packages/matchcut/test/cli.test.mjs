import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, existsSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { has } from '../dist/node/index.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const starterFilm = path.join(root, 'starters', 'scene', 'film.json');
const starter = JSON.parse(readFileSync(starterFilm, 'utf8'));
const starterLength = Math.max(...starter.beats.map((b) => b.start + b.duration));
const cli = (...args) => spawnSync(process.execPath, [path.join(root, 'bin', 'matchcut.mjs'), ...args], { encoding: 'utf8' });

test('help lists every command', () => {
  const r = cli('--help');
  assert.equal(r.status, 0);
  for (const c of ['doctor', 'new', 'brand', 'check', 'cues', 'score', 'render', 'board', 'storyboard', 'facts', 'joins', 'direct', 'looks', 'sheet', 'qa', 'master']) assert.match(r.stdout, new RegExp(`\\n  ${c}\\b`));
});

test('an unknown command fails with a hint', () => {
  const r = cli('nope');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /unknown command "nope"/);
});

test('check passes the starter film spec', () => {
  const r = cli('check', starterFilm);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(r.stdout.includes(`${starterLength.toFixed(1)} s, ${starter.beats.length} beats`), r.stdout);
  assert.match(r.stdout, /All film checks pass/);
});

test('cues writes the sound designer a cue sheet from the beats', () => {
  const out = path.join(mkdtempSync(path.join(tmpdir(), 'mc-')), 'cues.json');
  const r = cli('cues', starterFilm, '--out', out);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const cues = JSON.parse(readFileSync(out, 'utf8'));
  assert.equal(cues.total, Math.round(starterLength * starter.fps));
  assert.ok(cues.events.length > 0);
  assert.ok(Number.isFinite(cues.cue.lockup));
  for (const b of starter.beats) assert.ok(cues.acts[b.id], b.id);
});

test('new copies the starter and names the project after its folder', () => {
  const dir = path.join(mkdtempSync(path.join(tmpdir(), 'mc-')), 'My Film');
  const r = cli('new', dir);
  assert.equal(r.status, 0, r.stderr);
  const pkg = JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8'));
  assert.equal(pkg.name, 'my-film');
  assert.ok(pkg.dependencies.matchcut);
  assert.ok(existsSync(path.join(dir, 'film.mjs')) && existsSync(path.join(dir, 'film.json')) && existsSync(path.join(dir, 'brand.json')));
  assert.equal(cli('new', dir).status, 1);
});

test('new --paint starts a canvas film whose spec passes the check and points at this copy of matchcut', () => {
  const dir = path.join(mkdtempSync(path.join(tmpdir(), 'mc-')), 'film');
  const r = cli('new', dir, '--paint');
  assert.equal(r.status, 0, r.stderr);
  const pkg = JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8'));
  assert.match(pkg.dependencies.matchcut, /^file:/);
  assert.ok(pkg.scripts.storyboard);
  assert.ok(!existsSync(path.join(dir, 'shots.mjs')));
  const check = cli('check', path.join(dir, 'film.mjs'));
  assert.equal(check.status, 0, check.stdout + check.stderr);
  assert.match(check.stdout, /The words alone: An everyday moment\./);
  assert.equal(cli('new', path.join(dir, 'x'), '--paint', '--remotion').status, 1);
});

test('new --remotion layers the Remotion entry, pins its packages and ships the font', () => {
  const dir = path.join(mkdtempSync(path.join(tmpdir(), 'mc-')), 'film');
  assert.equal(cli('new', dir, '--remotion').status, 0);
  const pkg = JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8'));
  assert.equal(pkg.dependencies.remotion, '4.0.549');
  assert.equal(pkg.dependencies['@remotion/cli'], '4.0.549');
  assert.ok(pkg.scripts.studio && pkg.scripts.render);
  for (const f of ['src/index.ts', 'src/Film.tsx', 'shots.mjs', 'public/SpaceMono-Regular.ttf', 'public/OFL.txt']) assert.ok(existsSync(path.join(dir, f)), f);
  assert.ok(!existsSync(path.join(dir, 'package.remotion.json')));
});

test('score writes a plan and records it so the next film sounds different', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'mc-'));
  const out = path.join(dir, 'score.json');
  const used = path.join(dir, 'used.json');
  const film = starterFilm;
  assert.equal(cli('score', film, '--out', out, '--avoid', used).status, 0);
  const first = JSON.parse(readFileSync(out, 'utf8'));
  assert.ok(Math.abs(first.total - starterLength) < 1e-6, String(first.total));
  assert.equal(cli('score', film, '--out', out, '--avoid', used).status, 0);
  const second = JSON.parse(readFileSync(out, 'utf8'));
  assert.ok(!(first.key === second.key && first.mode === second.mode));
  assert.equal(JSON.parse(readFileSync(used, 'utf8')).length, 2);
});

test('score, brand and looks write into folders that do not exist yet', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'mc-'));
  const scene = path.join(root, 'starters', 'scene');
  const score = path.join(dir, 'a', 'score.json');
  const used = path.join(dir, 'b', 'used.json');
  const brand = path.join(dir, 'c', 'brand.json');
  const looks = path.join(dir, 'd', 'looks.png');
  assert.equal(cli('score', starterFilm, '--out', score, '--avoid', used).status, 0);
  assert.equal(cli('brand', scene, '--out', brand).status, 0);
  const r = cli('looks', path.join(scene, 'film.mjs'), '--frame', '40', '--out', looks);
  assert.equal(r.status, 0, r.stderr);
  for (const f of [score, used, brand, looks]) assert.ok(existsSync(f), f);
});

const moonConcept = path.join(root, '..', '..', 'examples', 'moon', 'concept.json');

test('direct plans a concept, the same way twice on one seed and a new way on another', () => {
  const a = cli('direct', moonConcept, '--seed', '4');
  const b = cli('direct', moonConcept, '--seed', '4');
  const c = cli('direct', moonConcept, '--seed', '5');
  assert.equal(a.status, 0, a.stderr);
  assert.match(a.stdout, /^seed \d+ {2}cards: /);
  assert.equal(a.stdout, b.stdout);
  assert.notEqual(a.stdout, c.stdout);
});

test('direct writes the planned film spec, which passes the checks', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'mc-direct-'));
  const out = path.join(dir, 'film.json');
  assert.equal(cli('direct', moonConcept, '--seed', '2', '--out', out).status, 0);
  const r = cli('check', out);
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('board refuses a module that is not an edit, and a --keys it cannot read', () => {
  const r = cli('board', path.join(root, 'test', 'helpers.mjs'));
  assert.equal(r.status, 1);
  assert.match(r.stderr, /has no edit/);
  const k = cli('board', path.join(root, 'starters', 'scene', 'film.mjs'), '--keys', 'hero');
  assert.equal(k.status, 1);
  assert.match(k.stderr, /shot:frame pairs/);
});

test('joins refuses a module that is not an edit', () => {
  const r = cli('joins', path.join(root, 'test', 'helpers.mjs'));
  assert.equal(r.status, 1);
  assert.match(r.stderr, /has no edit/);
});

const hasFfmpeg = has('ffmpeg') && has('ffprobe');

const tone = 'sine=f=800:d=1:r=48000';
const mute = 'anullsrc=d=1:r=48000:cl=stereo';
for (const [label, tracks, expected] of [
  ['no track', [], /No audio track/],
  ['silent AAC', [mute], /silent in mono/],
  ['near-silent mix', [`${tone},volume=-42dB`], /only .*dBTP in mono/],
  ['opposite channel polarity', [`${tone},pan=stereo|c0=c0|c1=-1*c0`], /in mono/],
  ['audible alternate with a silent default', [tone, mute], /silent in mono/],
  ['audible default after a silent alternate', [mute, tone], null],
  ['audible mix', [tone], null],
]) {
  test(`qa --require-audio checks the decoded playback track: ${label}`, { skip: !hasFfmpeg }, (t) => {
    const dir = mkdtempSync(path.join(tmpdir(), 'mc-audio-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const file = path.join(dir, 'mix.mp4');
    const clip = spawnSync('ffmpeg', [
      '-v', 'error', '-f', 'lavfi', '-i', 'color=c=0x101010:size=160x90:rate=10:duration=1',
      ...tracks.flatMap((source) => ['-f', 'lavfi', '-i', source]),
      '-map', '0:v', ...tracks.flatMap((_, i) => ['-map', `${i + 1}:a`]),
      ...tracks.flatMap((_, i) => [`-disposition:a:${i}`, i === tracks.length - 1 ? 'default' : '0']),
      '-c:a', 'aac', '-b:a', '192k', file,
    ], { encoding: 'utf8' });
    assert.equal(clip.status, 0, clip.stderr);
    const json = cli('qa', '--require-audio', file, '--json');
    assert.equal(json.status, expected ? 1 : 0, json.stderr + json.stdout);
    const report = JSON.parse(json.stdout);
    const audio = report.checks.find((c) => c.name === 'audio');
    assert.equal(audio.pass, !expected);
    if (expected) assert.match(audio.detail, expected);
    if (label === 'silent AAC') assert.equal(cli('qa', file).status, 0);
  });
}

test('render accepts a paint-only scene after preview', { skip: !hasFfmpeg }, (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'mc-paint-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const scene = path.join(dir, 'plate.mjs');
  writeFileSync(scene, `export default { width: 64, height: 96, frames: 2, paint(ctx) {
    ctx.fillStyle = '#d83210';
    ctx.fillRect(0, 0, 64, 96);
  } };`);
  const preview = cli('frames', scene, '--at', '0', '--out', path.join(dir, 'preview.png'));
  assert.equal(preview.status, 0, preview.stderr);
  const out = path.join(dir, 'plate.mp4');
  const rendered = cli('render', scene, '--out', out);
  assert.equal(rendered.status, 0, rendered.stderr);
  assert.match(rendered.stdout, /2 frames/);
  assert.ok(existsSync(out));
});

for (const [result, color, status, levels] of [
  ['clean', '0x101010', 0, []],
  ['warning', '0x5a5a5a', 0, ['warn']],
  ['failure', 'black', 1, ['error']],
]) {
  test(`qa --json prints one complete report and preserves the text exit code: ${result}`, { skip: !hasFfmpeg }, (t) => {
    const dir = mkdtempSync(path.join(tmpdir(), 'mc-qa-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const file = path.join(dir, 'test clip.mp4');
    const clip = spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', `color=c=${color}:size=160x90:rate=10:duration=1`, file], { encoding: 'utf8' });
    assert.equal(clip.status, 0, clip.stderr);
    const json = cli('qa', file, '--json');
    assert.equal(json.status, status, json.stderr);
    const report = JSON.parse(json.stdout);
    assert.equal(report.file, file);
    assert.deepEqual(report.findings.map((f) => f.level), levels);
    assert.equal(report.checks.some((c) => !c.pass), status === 1);
    const text = cli('qa', file);
    assert.equal(text.status, status, text.stderr);
    assert.ok(text.stdout.startsWith(`${file}: `));
    assert.match(text.stdout, status === 1 ? /^FAIL  cover-first/m : /^pass  cover-first/m);
  });
}

test('text --json checks declared frames between samples and distinguishes image-only frames from copy', (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'mc-copy-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'film.mjs');
  writeFileSync(file, `export default {
    width: 640, height: 360, frames: 4,
    copyProof: [1, 2, 3].map(frame => ({ frame, text: 'Print', previewWidth: 360, minInkHeight: 12 })),
    paint(ctx, frame) {
      ctx.font = '44px "Space Grotesk"';
      if (frame === 1) ctx.fillText('Print', 100, 100);
      if (frame === 2) ctx.fillText('Print', 100, 100, 30);
    }
  }`);
  const pass = cli('text', file, '--json', '--to', '2');
  assert.equal(pass.status, 0, pass.stderr);
  assert.deepEqual(JSON.parse(pass.stdout), []);
  const fail = cli('text', file, '--json');
  assert.equal(fail.status, 1, fail.stderr);
  const findings = JSON.parse(fail.stdout);
  assert.deepEqual(findings.map((f) => [f.kind, f.level, f.from]), [['copy', 'error', 2], ['copy', 'error', 3]]);
  assert.match(findings[0].note, /compressed/);
  assert.match(findings[1].note, /found 0/);
});
