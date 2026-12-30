import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { mc, createCanvas } from './helpers.mjs';
import * as node from '../dist/node/index.js';

const hasFfmpeg = node.has('ffmpeg') && node.has('ffprobe');
const dir = mkdtempSync(path.join(tmpdir(), 'matchcut-'));

const ff = (...a) => spawnSync('ffmpeg', ['-y', '-v', 'error', ...a]);

test('renderScene writes a video of the right size and length', { skip: !hasFfmpeg }, async () => {
  const out = path.join(dir, 'scene.mp4');
  const scene = {
    width: 320,
    height: 180,
    fps: 30,
    frames: 30,
    look: { look: 'dither' },
    draw: (f, frame) => mc.march(f, mc.aim([0, 1, -5], [0, 0, 0]), mc.scene([{ sdf: mc.transform(mc.box([0.8, 0.8, 0.8], 0.1), [0, 0, 0], [frame * 0.05, frame * 0.07, 0]), mat: mc.MAT.brand }])),
  };
  const r = await node.renderScene(scene, { out, stills: [15] });
  assert.equal(r.frames, 30);
  const info = node.videoInfo(out);
  assert.equal(info.width, 320);
  assert.equal(info.height, 180);
  assert.ok(Math.abs(info.duration - 1) < 0.1);
  assert.ok(existsSync(path.join(dir, 'frame-00015.png')));
});

test('renderScene keeps brand colours exact through the encode', { skip: !hasFfmpeg }, async () => {
  const out = path.join(dir, 'colour.mp4');
  const brand = mc.mergeBrand({ colors: { bg: '#c01020' } });
  await node.renderScene({ width: 64, height: 64, frames: 2, look: { look: 'smooth' }, brand, post: false, draw: () => {} }, { out });
  const { color_range, color_space, color_transfer, color_primaries } = node.videoInfo(out).stream;
  assert.deepEqual([color_range, color_space, color_transfer, color_primaries], ['tv', 'bt709', 'bt709', 'bt709']);
  const px = spawnSync('ffmpeg', ['-v', 'error', '-i', out, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']).stdout;
  const want = [0xc0, 0x10, 0x20];
  for (let k = 0; k < 3; k += 1) assert.ok(Math.abs(px[k] - want[k]) <= 4, `channel ${k}: ${px[k]} vs ${want[k]}`);
});

test('master puts the cover first, holds loudness and keeps sound in sync', { skip: !hasFfmpeg }, () => {
  const video = path.join(dir, 'film.mp4');
  const audio = path.join(dir, 'score.wav');
  const cover = path.join(dir, 'cover.png');
  ff('-f', 'lavfi', '-i', 'testsrc2=size=640x360:rate=30:duration=4', '-pix_fmt', 'yuv420p', video);
  ff('-f', 'lavfi', '-i', 'sine=frequency=220:duration=4,volume=0.3', '-f', 'lavfi', '-i', 'anoisesrc=d=4:a=0.05', '-filter_complex', 'amix=inputs=2', '-ar', '48000', audio);
  ff('-f', 'lavfi', '-i', 'color=c=0x223355:size=640x360', '-frames:v', '1', cover);
  const r = node.master({ video, audio, cover, out: path.join(dir, 'master.mp4'), phoneMb: 2 });
  for (const c of r.checks) assert.ok(c.pass, `${c.name}: ${c.detail}`);
  assert.ok(r.phone && existsSync(r.phone.file));
  assert.ok(r.checks.some((c) => c.name === 'phone smaller'));
  const phone = node.videoInfo(r.phone.file);
  assert.ok(phone.height <= 360 && phone.width <= 640, `phone copy ${phone.width}x${phone.height} must not upscale`);
});

test('master keeps sharp clicks under the true-peak ceiling after AAC', { skip: !hasFfmpeg }, () => {
  const video = path.join(dir, 'clicks.mp4');
  const audio = path.join(dir, 'clicks.wav');
  assert.equal(ff('-f', 'lavfi', '-i', 'testsrc2=size=320x180:rate=30:duration=4', '-pix_fmt', 'yuv420p', video).status, 0);
  assert.equal(ff('-f', 'lavfi', '-i', "aevalsrc='if(lt(mod(t,0.5),0.003),random(0)*2-1,0)+0.08*sin(2*PI*220*t)':s=48000:d=4", '-ac', '2', audio).status, 0);
  const r = node.master({ video, audio, out: path.join(dir, 'clicks-master.mp4'), phone: false });
  const peak = r.checks.find((c) => c.name === 'true peak');
  assert.ok(peak?.pass, peak?.detail);
});

test('master keeps the full picture with a shorter soundtrack', { skip: !hasFfmpeg }, () => {
  const video = path.join(dir, 'long-picture.mp4');
  const audio = path.join(dir, 'short-sound.wav');
  const cover = path.join(dir, 'short-sound-cover.png');
  assert.equal(ff('-f', 'lavfi', '-i', 'testsrc2=size=320x180:rate=30:duration=3', '-pix_fmt', 'yuv420p', video).status, 0);
  assert.equal(ff('-f', 'lavfi', '-i', 'sine=frequency=220:duration=1', '-ar', '48000', audio).status, 0);
  assert.equal(ff('-f', 'lavfi', '-i', 'color=c=0x223355:size=320x180', '-frames:v', '1', cover).status, 0);
  for (const poster of [undefined, cover]) {
    const out = path.join(dir, poster ? 'short-sound-with-cover.mp4' : 'short-sound-master.mp4');
    const r = node.master({ video, audio, cover: poster, out, phone: false });
    const expected = poster ? 3.5 : 3;
    assert.ok(Math.abs(r.duration - expected) < 0.1, `expected ${expected}s, got ${r.duration}s`);
    assert.ok(r.checks.find((c) => c.name === 'duration')?.pass);
    assert.ok(r.checks.find((c) => c.name === 'audio sync')?.pass);
    const tail = ff('-ss', String(expected - 0.4), '-i', out, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-');
    const sourceTail = ff('-ss', '2.6', '-i', video, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-');
    assert.equal(tail.stdout.length, 320 * 180 * 3);
    const error = tail.stdout.reduce((sum, v, k) => sum + Math.abs(v - sourceTail.stdout[k]), 0) / tail.stdout.length;
    assert.ok(error < 6, `last shot changed: mean RGB error ${error}`);
  }
});

test('master refuses a temp score unless asked for a review copy', { skip: !hasFfmpeg }, () => {
  const video = path.join(dir, 'temp-film.mp4');
  const audio = path.join(dir, 'temp-score.wav');
  ff('-f', 'lavfi', '-i', 'testsrc2=size=320x180:rate=30:duration=2', '-pix_fmt', 'yuv420p', video);
  ff('-f', 'lavfi', '-i', 'sine=frequency=220:duration=2,volume=0.3', '-ar', '48000', audio);
  writeFileSync(audio + node.SCORE_SIDECAR, JSON.stringify({ source: 'code-band', use: 'temp' }));
  assert.deepEqual(node.scoreSidecar(audio), { source: 'code-band', use: 'temp' });
  assert.throws(() => node.master({ video, audio, out: path.join(dir, 'temp-master.mp4'), phone: false }), /temp score/);
  const r = node.master({ video, audio, out: path.join(dir, 'temp-master.mp4'), phone: false, allowTempScore: true });
  assert.ok(existsSync(r.out ?? path.join(dir, 'temp-master.mp4')));
});

test('qa finds a black opening, a long hold and flashing', { skip: !hasFfmpeg }, () => {
  const bad = path.join(dir, 'bad.mp4');
  ff('-f', 'lavfi', '-i', 'color=c=black:size=320x180:rate=30:duration=1', '-f', 'lavfi', '-i', 'color=c=gray:size=320x180:rate=30:duration=4', '-f', 'lavfi', '-i', "color=c=white:size=320x180:rate=30:duration=1,geq=lum='if(mod(N,2),255,0)':cb=128:cr=128", '-filter_complex', '[0][1][2]concat=n=3:v=1[v]', '-map', '[v]', '-pix_fmt', 'yuv420p', bad);
  const r = node.qa({ file: bad });
  const hit = new Set(r.findings.map((f) => f.check));
  for (const c of ['cover-first', 'still', 'flashes']) assert.ok(hit.has(c), c);
});

test('qa finds a fast pan over fine detail and leaves a slow move alone', { skip: !hasFfmpeg }, () => {
  const fast = path.join(dir, 'fast.mp4');
  ff('-f', 'lavfi', '-i', 'color=c=gray:size=320x180:rate=24:duration=2', '-vf', "geq=lum='128+110*sin((X+N*37)/2.3)':cb=128:cr=128", '-pix_fmt', 'yuv420p', fast);
  assert.ok(node.qa({ file: fast }).findings.some((f) => f.check === 'pans'));
  const slow = path.join(dir, 'slow.mp4');
  ff('-f', 'lavfi', '-i', 'color=c=gray:size=320x180:rate=24:duration=2', '-vf', "geq=lum='128+110*sin((X+N*0.6)/9)':cb=128:cr=128", '-pix_fmt', 'yuv420p', slow);
  const r = node.qa({ file: slow });
  assert.ok(!r.findings.some((f) => f.check === 'pans'), JSON.stringify(r.findings));
  assert.ok(r.checks.some((c) => c.name === 'pans'));
});

test('qa finds one frame that belongs to neither side of a join', { skip: !hasFfmpeg }, () => {
  const box = "drawbox=x='mod(t*60,300)':y=70:w=40:h=40:color=0xf2a541:t=fill";
  const odd = path.join(dir, 'odd.mp4');
  ff('-f', 'lavfi', '-i', 'color=c=0x304050:size=320x180:rate=30:duration=2', '-vf', `${box},drawbox=x=0:y=0:w=200:h=180:color=0xd0d0d0:t=fill:enable='eq(n,30)'`, '-pix_fmt', 'yuv420p', odd);
  const hit = node.qa({ file: odd }).findings.filter((f) => f.check === 'odd-frames');
  assert.equal(hit.length, 1, JSON.stringify(hit));
  assert.ok(Math.abs(hit[0].at - 1) < 0.02, String(hit[0].at));
});

test('qa leaves moves, hard cuts and fast pans alone for odd frames', { skip: !hasFfmpeg }, () => {
  const clean = path.join(dir, 'clean-joins.mp4');
  ff('-f', 'lavfi', '-i', 'testsrc2=size=320x180:rate=30:duration=1', '-f', 'lavfi', '-i', 'color=c=0xf2a541:size=320x180:rate=30:duration=1', '-f', 'lavfi', '-i', "color=c=gray:size=320x180:rate=30:duration=1,geq=lum='128+110*sin((X+N*37)/2.3)':cb=128:cr=128", '-filter_complex', '[0][1][2]concat=n=3:v=1[v]', '-map', '[v]', '-pix_fmt', 'yuv420p', clean);
  const r = node.qa({ file: clean });
  assert.ok(!r.findings.some((f) => f.check === 'odd-frames'), JSON.stringify(r.findings));
  assert.ok(r.checks.some((c) => c.name === 'odd-frames'));
});

test('qa finds content on the frame edge', { skip: !hasFfmpeg }, () => {
  const edge = path.join(dir, 'edge.mp4');
  ff('-f', 'lavfi', '-i', 'testsrc2=size=320x180:rate=30:duration=2', '-vf', 'drawbox=x=0:y=0:w=320:h=6:color=white:t=fill', '-pix_fmt', 'yuv420p', edge);
  const r = node.qa({ file: edge });
  assert.ok(r.findings.some((f) => f.check === 'edges'));
});

test('qa finds a camera stuck against a flat wall', { skip: !hasFfmpeg }, () => {
  const wall = path.join(dir, 'wall.mp4');
  ff('-f', 'lavfi', '-i', 'color=c=0x5a5a5a:size=320x180:rate=30:duration=2', '-vf', "drawbox=x='mod(t*80,300)':y=80:w=20:h=20:color=white:t=fill", '-pix_fmt', 'yuv420p', wall);
  const r = node.qa({ file: wall });
  assert.ok(r.findings.some((f) => f.check === 'walls'));
  assert.ok(r.checks.some((c) => c.name === 'walls'));
});

test('qa leaves busy frames, dark frames and cut flashes alone for walls', { skip: !hasFfmpeg }, () => {
  const busy = path.join(dir, 'busy.mp4');
  ff('-f', 'lavfi', '-i', 'testsrc2=size=320x180:rate=30:duration=1', '-f', 'lavfi', '-i', 'color=c=0x808080:size=320x180:rate=30:duration=0.134', '-f', 'lavfi', '-i', 'color=c=0x080808:size=320x180:rate=30:duration=1', '-filter_complex', '[0][1][2]concat=n=3:v=1[v]', '-map', '[v]', '-pix_fmt', 'yuv420p', busy);
  const r = node.qa({ file: busy });
  assert.ok(!r.findings.some((f) => f.check === 'walls'), JSON.stringify(r.findings));
});

test('qa finds a flash that washes a dark frame to grey', { skip: !hasFfmpeg }, () => {
  const washed = path.join(dir, 'washed.mp4');
  ff('-f', 'lavfi', '-i', 'color=c=0x080808:size=320x180:rate=30:duration=1', '-f', 'lavfi', '-i', 'color=c=0x4a4a4a:size=320x180:rate=30:duration=0.067', '-f', 'lavfi', '-i', 'color=c=0x080808:size=320x180:rate=30:duration=1', '-filter_complex', '[0][1][2]concat=n=3:v=1[v]', '-map', '[v]', '-pix_fmt', 'yuv420p', washed);
  const r = node.qa({ file: washed });
  const hit = r.findings.filter((f) => f.check === 'washes');
  assert.equal(hit.length, 1, JSON.stringify(r.findings));
  assert.ok(Math.abs(hit[0].at - 1) < 0.05, String(hit[0].at));
});

test('qa leaves white flashes and cuts to busy frames alone for washes', { skip: !hasFfmpeg }, () => {
  const cuts = path.join(dir, 'cuts.mp4');
  ff('-f', 'lavfi', '-i', 'color=c=0x080808:size=320x180:rate=30:duration=1', '-f', 'lavfi', '-i', 'color=c=0xffffff:size=320x180:rate=30:duration=0.067', '-f', 'lavfi', '-i', 'color=c=0x080808:size=320x180:rate=30:duration=1', '-f', 'lavfi', '-i', 'testsrc2=size=320x180:rate=30:duration=1', '-filter_complex', '[0][1][2][3]concat=n=4:v=1[v]', '-map', '[v]', '-pix_fmt', 'yuv420p', cuts);
  const r = node.qa({ file: cuts });
  assert.ok(!r.findings.some((f) => f.check === 'washes'), JSON.stringify(r.findings));
});

test('contact sheet writes one image', { skip: !hasFfmpeg }, () => {
  const v = path.join(dir, 'sheet-src.mp4');
  ff('-f', 'lavfi', '-i', 'testsrc2=size=320x180:rate=30:duration=3', '-pix_fmt', 'yuv420p', v);
  const r = node.contactSheet({ file: v, out: path.join(dir, 'sheet.png') });
  assert.equal(r.frames, 3);
  assert.ok(existsSync(r.out));
});

test('brand scan reads names, roles, fonts and logos from a repo', () => {
  const repo = path.join(dir, 'repo');
  mkdirSync(path.join(repo, 'public'), { recursive: true });
  mkdirSync(path.join(repo, 'app'), { recursive: true });
  writeFileSync(path.join(repo, 'package.json'), JSON.stringify({ name: '@acme/rocket', description: 'Deploys in one step', homepage: 'https://rocket.example' }));
  writeFileSync(path.join(repo, 'app', 'globals.css'), ':root{--background:#0b0d12;--foreground:#f4f5f7;--primary:#ff7a1a;--accent:#2ee6a6;--destructive:#ff3355}\nbody{font-family:"Geist", sans-serif}\ncode{font-family:"JetBrains Mono", monospace}');
  writeFileSync(path.join(repo, 'public', 'logo.svg'), '<svg xmlns="http://www.w3.org/2000/svg"><path fill="#ff7a1a" d="M0 0h10v10z"/></svg>');
  const r = node.scanRepo(repo);
  assert.equal(r.brand.name, 'rocket');
  assert.equal(r.brand.tagline, 'Deploys in one step');
  assert.equal(r.brand.colors.bg, '#0b0d12');
  assert.equal(r.brand.colors.primary, '#ff7a1a');
  assert.equal(r.brand.colors.accent, '#2ee6a6');
  assert.equal(r.brand.colors.danger, '#ff3355');
  assert.equal(r.brand.fonts.display, 'Geist');
  assert.equal(r.brand.fonts.mono, 'JetBrains Mono');
  assert.equal(r.brand.assets.mark, path.join('public', 'logo.svg'));
});

test('brand scan names a monorepo by its product, not its root package', () => {
  const repo = path.join(dir, 'mono');
  mkdirSync(repo, { recursive: true });
  writeFileSync(path.join(repo, 'package.json'), JSON.stringify({ name: 'rocket-monorepo', private: true, workspaces: ['packages/*'] }));
  assert.equal(node.scanRepo(repo).brand.name, 'rocket');
  writeFileSync(path.join(repo, 'package.json'), JSON.stringify({ name: 'rocket-repo', private: true }));
  assert.equal(node.scanRepo(repo).brand.name, 'rocket');
});

test('brand scan ignores colours in tests, fixtures and examples', () => {
  const repo = path.join(dir, 'tested');
  for (const d of ['app', 'test', '__fixtures__', 'examples/other']) mkdirSync(path.join(repo, d), { recursive: true });
  writeFileSync(path.join(repo, 'app', 'globals.css'), ':root{--background:#0b0d12;--primary:#5b8cff}');
  for (const d of ['test', '__fixtures__', 'examples/other']) writeFileSync(path.join(repo, d, 'theme.css'), ':root{--background:#ffffff;--primary:#ff7a1a;--primary-2:#ff7a1a;--primary-3:#ff7a1a}');
  const r = node.scanRepo(repo);
  assert.equal(r.brand.colors.primary, '#5b8cff');
  assert.ok(!r.found.colors.some((c) => c.hex === '#ff7a1a'));
});

test('brand scan keeps a light site\'s own ground and reads a colour table in its brand notes', () => {
  const votes = new Map();
  node.vote(votes, '--background:#ffffff; --primary:#1a73e8; color:#202124');
  const c = node.pickColors(votes);
  assert.equal(c.bg, '#ffffff');
  assert.equal(c.ink, '#202124');
  assert.equal(c.primary, '#1a73e8');
  const table = new Map();
  node.vote(table, '| Name | Hex | Use |\n|---|---|---|\n| Bisque | #f3ece2 | the ground |\n| Iron | #2b211c | type and line work |\n| Ember | #c8562d | the one warm accent |\n| Moss | #4f7d74 | calm states |\n');
  assert.deepEqual(node.pickColors(table), { bg: '#f3ece2', ink: '#2b211c', primary: '#c8562d', accent: '#4f7d74' });
});

test('brand scan finds the name and fonts in brand notes and font shorthand', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'mc-scan-'));
  mkdirSync(path.join(root, 'brand'));
  writeFileSync(path.join(root, 'brand', 'brand.md'), '# Ferrywise brand\n\n## Type\n- Display: Fraunces (OFL), 600.\n- Body: Inter, 400.\n');
  writeFileSync(path.join(root, 'index.html'), '<title>Ferrywise: boats on time</title><style>body{font:17px/1.5 Inter,system-ui,sans-serif}</style>');
  const r = node.scanRepo(root);
  assert.equal(r.brand.name, 'Ferrywise');
  assert.equal(r.brand.fonts.display, 'Fraunces');
  assert.equal(r.brand.fonts.body, 'Inter');
  writeFileSync(path.join(root, 'brand', 'colours.md'), '| Name | Hex | Use |\n|---|---|---|\n| Sand | #f3ece2 | the ground |\n| Ink | #1d1d1d | type |\n| Sea | #1f6fb2 | the accent |\n| Gull | #9aa3ab | calm states |\n| Buoy | #ffc93c | highlights |\n');
  const again = node.scanRepo(root);
  assert.ok(again.issues.some((i) => i.field === 'colors.danger' && /stand-in/.test(i.message)));
  assert.ok(again.issues.some((i) => i.field === 'colors' && i.message.startsWith('#ffc93c')));
});

test('sheet and still write into folders that do not exist yet', { skip: !hasFfmpeg }, () => {
  const v = path.join(dir, 'nested-src.mp4');
  ff('-f', 'lavfi', '-i', 'testsrc2=size=320x180:rate=30:duration=2', '-pix_fmt', 'yuv420p', v);
  const sheet = node.contactSheet({ file: v, out: path.join(dir, 'new-a', 'sheet.png') });
  const still = node.still(v, 1, path.join(dir, 'new-b', 'still.png'));
  assert.ok(existsSync(sheet.out));
  assert.ok(existsSync(still));
});

test('plate draws a folder of frames in order, holds the last one and can loop', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'plate-'));
  const shades = ['#000000', '#808080', '#ffffff'];
  shades.forEach((c, k) => {
    const cv = createCanvas(32, 18);
    const g = cv.getContext('2d');
    g.fillStyle = c;
    g.fillRect(0, 0, 32, 18);
    writeFileSync(path.join(dir, `${String(k + 1).padStart(4, '0')}.png`), cv.toBuffer('image/png'));
  });
  const red = (p, frame) => {
    const cv = createCanvas(64, 36);
    const g = cv.getContext('2d');
    p.draw(g, frame, 64, 36);
    return g.getImageData(32, 18, 1, 1).data[0];
  };
  const p = await node.plate(dir);
  assert.equal(p.frames, 3);
  assert.deepEqual([0, 1, 2, 9].map((f) => red(p, f)), [0, 128, 255, 255]);
  const looped = await node.plate(dir, { loop: true });
  assert.equal(red(looped, 4), 128);
});

test('findBlender answers nothing for a Blender that is not there', () => {
  assert.equal(node.findBlender({ MATCHCUT_BLENDER: '/no/such/blender' }), undefined);
});

test('renderBlender hands the scene its folder, size, samples and the studio kit', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'mc-blender-'));
  const scene = path.join(dir, 'scene.sh');
  writeFileSync(scene, 'mkdir -p "$MATCHCUT_OUT" && printf "%s|%s|%s" "$MATCHCUT_SIZE" "$MATCHCUT_SAMPLES" "$PYTHONPATH" > "$MATCHCUT_OUT/seen.txt"\n');
  const out = path.join(dir, 'plates');
  node.renderBlender({ scene, out, size: '640x360', samples: 8, runner: { kind: 'python', command: 'sh', version: 'test' } });
  const [size, samples, pythonPath] = readFileSync(path.join(out, 'seen.txt'), 'utf8').split('|');
  assert.equal(size, '640x360');
  assert.equal(samples, '8');
  assert.ok(existsSync(path.join(pythonPath.split(path.delimiter)[0], 'matchcut_studio.py')));
});

test('renderBlender names the shot a scene should render', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'mc-blender-'));
  const scene = path.join(dir, 'scene.sh');
  writeFileSync(scene, 'mkdir -p "$MATCHCUT_OUT" && printf "%s" "$MATCHCUT_SHOT" > "$MATCHCUT_OUT/shot.txt"\n');
  const out = path.join(dir, 'plates');
  node.renderBlender({ scene, out, shot: 'reveal', runner: { kind: 'python', command: 'sh', version: 'test' } });
  assert.equal(readFileSync(path.join(out, 'shot.txt'), 'utf8'), 'reveal');
});
