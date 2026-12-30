#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const write = (file, data) => {
  mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  writeFileSync(file, data);
};
const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));

const HELP = `matchcut ${pkg.version}: launch, feature and brand films made in code

Usage: matchcut <command> [options]

  doctor                     check node, ffmpeg and the canvas renderer
  new <dir> [--paint | --remotion]  start a film project: a 3D light-field scene, a canvas you paint (flat, print,
                             sticker, paper looks) or a Remotion project
  brand <folder|url>         read a brand from a repo or a site  [--out brand.json]
  check <film.json|.mjs>     check a film spec: hook, brand, reading time, bars, platform
  cues <film.mjs|.json>      write cues.json for real sound design: moves, hits, the lockup  [--out cues.json]
  score <film.mjs|.json>     plan a temp score to time the cut (never ships)  [--out score.json --avoid used.json]
  render <scene.mjs>         render a scene to H.264  [--out film.mp4 --from N --to N --stills 0,90]
  frames <scene.mjs>         a sheet of chosen frames without rendering video  [--at 0,90 | --count 8 | --beats --raw --out frames.png --columns 4]
  blender <scene.py>         render a Blender scene to a folder of frames for a plate
                             [--out plates/name --size 1280x720 --samples 32 --frames 1-48 --only 1,90 --force --shot name]
  board <scene.mjs>          a timed board: one still per shot, held for its length, to cut to music before motion
                             [--out board.mp4 --audio track.wav --key 0.5 --keys hero:40,core:12]
  storyboard <film.mjs>      a page to direct the film before the full render: every beat as a draft clip with sound, notes, approve
                             [--audio score.wav --brand brand.json --only beat,beat --all --out storyboard --scale 0.5 --step 2]
                             [--display-font file.woff2 --body-font file.woff2]
  facts <git range>          the real numbers of a release from git: commits, pull requests, people  [--repo . --out facts.json]
  joins <scene.mjs>          stills of every join and a reading of how hard each one lands  [--out joins.png --json]
  text <scene.mjs>           read every line of type: overlaps, text off the frame, too small for a phone  [--every 4 --out text.png --json]
  direct <concept.json>      plan shots, camera moves and joins from a concept; a new seed each run  [--seed N --out film.json]
  looks [scene.mjs]          one frame of a scene in every look  [--frame N --out looks.png]
  sheet <video>              decoded contact sheet  [--out sheet.png --every 1 | --at 0,0.8,3] [--columns 6]
  qa <video>                 frame QA: cover, black, holds, odd frames, flashing, washes, edges, walls, loudness,
                             and with --brand the share of each brand colour  [--json --brand brand.json]
                             [--aspect W:H] require a displayed aspect ratio
                             [--frames N] require exactly N decoded picture frames
                             [--require-audio] fail for missing or near-silent playback audio in mono
  master --video v.mp4       -14 LUFS, H.264 and a phone copy, with an optional cover
         [--audio a.wav --cover c.png --cover-mode poster|preroll --out film-x.mp4]
         [--hold 0.5 --fade 0.2 --phone-mb 28 --lufs -14 --allow-temp-score]

Docs: ${pkg.homepage}`;

const argv = process.argv.slice(2);
const command = argv[0];
const inlineOption = command === 'qa' ? '--aspect' : command === 'master' ? '--cover-mode' : null;
const rest = argv.slice(1).flatMap((arg) => inlineOption && arg.startsWith(inlineOption + '=')
  ? [inlineOption, arg.slice(inlineOption.length + 1)] : [arg]);
const opt = (name, fallback) => {
  const i = rest.indexOf(`--${name}`);
  return i >= 0 && rest[i + 1] !== undefined && !rest[i + 1].startsWith('--') ? rest[i + 1] : fallback;
};
const flag = (name) => rest.includes(`--${name}`);
const SWITCHES = new Set(['--paint', '--remotion', '--json', '--force', '--no-phone', '--allow-temp-score', '--beats', '--raw', '--require-audio', '--all']);
const positional = () => rest.find((a, i) => !a.startsWith('--') && !(i > 0 && rest[i - 1].startsWith('--') && !SWITCHES.has(rest[i - 1])));
const fail = (message) => {
  console.error(`matchcut: ${message}`);
  process.exit(1);
};
const load = async (entry) => import(pathToFileURL(path.join(root, 'dist', entry)).href);
const loadUser = async (file) => {
  const abs = path.resolve(file);
  if (!existsSync(abs)) fail(`${file}: no such file`);
  if (abs.endsWith('.json')) return { spec: JSON.parse(readFileSync(abs, 'utf8')) };
  return import(pathToFileURL(abs).href);
};
const requireRenderer = (scene, file) => {
  if (typeof scene?.draw !== 'function' && typeof scene?.paint !== 'function') fail(`${file} has no default export with a draw or paint function`);
};
const printChecks = (checks) => {
  for (const c of checks) console.log(`${c.pass ? 'pass' : 'FAIL'}  ${c.name.padEnd(12)} ${c.detail}`);
  return checks.every((c) => c.pass);
};

const commands = {
  async doctor() {
    const node = await load('node/index.js');
    const rows = [
      ['node', Number(process.versions.node.split('.')[0]) >= 22, process.versions.node, 'install Node 22 or newer'],
      ['ffmpeg', node.has('ffmpeg'), 'on PATH', 'install ffmpeg (https://ffmpeg.org/download.html)'],
      ['ffprobe', node.has('ffprobe'), 'on PATH', 'ships with ffmpeg'],
    ];
    let canvas = false;
    try {
      await node.nodeCanvas();
      canvas = true;
    } catch {
      canvas = false;
    }
    rows.push(['canvas', canvas, '@napi-rs/canvas', 'npm i -D @napi-rs/canvas (needed to render in Node)']);
    let remotion = false;
    try {
      await import('remotion');
      remotion = true;
    } catch {
      remotion = false;
    }
    rows.push(['remotion', remotion, 'optional', 'only for the Remotion adapter: npm i remotion @remotion/cli']);
    const blender = node.findBlender();
    rows.push(['blender', Boolean(blender), blender ? blender.version : '', 'optional, for product plates: install Blender, set MATCHCUT_BLENDER, or pip install bpy']);
    let ok = true;
    for (const [name, pass, detail, fix] of rows) {
      const optional = name === 'remotion' || name === 'blender';
      console.log(`${pass ? 'ok  ' : optional ? 'skip' : 'MISS'}  ${name.padEnd(9)} ${pass ? detail : fix}`);
      if (!pass && !optional) ok = false;
    }
    process.exit(ok ? 0 : 1);
  },

  async new() {
    const dir = positional();
    if (!dir) fail('name a folder: matchcut new my-film');
    if (existsSync(dir) && readdirSync(dir).length && !flag('force')) fail(`${dir} is not empty (use --force to write into it)`);
    mkdirSync(dir, { recursive: true });
    const skip = (src) => !['node_modules', 'out', 'package.remotion.json'].includes(path.basename(src));
    if (flag('paint') && flag('remotion')) fail('pick one: --paint or --remotion');
    cpSync(path.join(root, 'starters', flag('paint') ? 'paint' : 'scene'), dir, { recursive: true, filter: skip });
    const p = path.join(dir, 'package.json');
    const project = JSON.parse(readFileSync(p, 'utf8'));
    project.name = path.basename(path.resolve(dir)).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'film';
    const fromClone = !root.split(path.sep).includes('node_modules');
    project.dependencies = { ...project.dependencies, matchcut: fromClone ? `file:${path.relative(path.resolve(dir), root).split(path.sep).join('/')}` : `^${pkg.version}` };
    if (flag('remotion')) {
      const layer = path.join(root, 'starters', 'remotion');
      cpSync(layer, dir, { recursive: true, filter: skip });
      const extra = JSON.parse(readFileSync(path.join(layer, 'package.remotion.json'), 'utf8'));
      project.scripts = { ...project.scripts, ...extra.scripts };
      project.dependencies = { ...project.dependencies, ...extra.dependencies };
      project.devDependencies = { ...project.devDependencies, ...extra.devDependencies };
      mkdirSync(path.join(dir, 'public'), { recursive: true });
      cpSync(path.join(root, 'fonts'), path.join(dir, 'public'), { recursive: true });
    }
    write(p, JSON.stringify(project, null, 2) + '\n');
    console.log(`Made ${dir}${fromClone ? `, using the matchcut in ${root}` : ''}. Next:\n  cd ${dir}\n  npm install\n  npx matchcut brand . --out brand.json\n  npm run check && ${flag('paint') ? 'npm run storyboard && ' : ''}npm run render${flag('remotion') ? '\n  npm run studio' : ''}`);
  },

  async brand() {
    const target = positional();
    if (!target) fail('give a folder or a URL: matchcut brand . or matchcut brand https://example.com');
    const node = await load('node/index.js');
    const r = /^https?:\/\//.test(target) ? await node.scanUrl(target) : node.scanRepo(target);
    const out = opt('out');
    if (out) write(out, JSON.stringify(r.brand, null, 2) + '\n');
    console.log(JSON.stringify(out ? { wrote: out, found: r.found } : r.brand, null, 2));
    for (const i of r.issues) console.log(`${i.level}  ${i.field}: ${i.message}`);
  },

  async check() {
    const file = positional();
    if (!file) fail('give a film spec: matchcut check film.json');
    const mc = await load('index.js');
    const { spec } = await loadUser(file);
    if (!spec) fail(`${file} exports no spec. Export one: export const spec = { title, fps, beats, ... }`);
    const findings = mc.checkFilm(spec);
    console.log(`${spec.title}: ${mc.filmLength(spec).toFixed(1)} s, ${spec.beats.length} beats`);
    for (const f of findings) console.log(`${f.level === 'error' ? 'ERROR' : 'warn '}  ${f.rule.padEnd(16)} ${f.beat ? `[${f.beat}] ` : ''}${f.message}`);
    const story = mc.storyLine(spec);
    if (story.length) console.log(`The words alone: ${story.join(' / ')}`);
    if (!findings.length) console.log('All film checks pass.');
    process.exit(mc.passes(findings) ? 0 : 1);
  },

  async cues() {
    const file = positional();
    if (!file) fail('give a film: matchcut cues film.mjs');
    const mc = await load('index.js');
    const mod = await loadUser(file);
    if (!mod.spec) fail(`${file} exports no spec`);
    const cues = mc.cuesFromFilm(mod.spec, { windows: mod.default?.windows });
    const out = opt('out', 'cues.json');
    write(out, JSON.stringify(cues, null, 2) + '\n');
    console.log(`${out}: ${cues.events.length} events over ${cues.total} frames; drop ${cues.cue.drop ?? 'none'}, lockup ${cues.cue.lockup ?? 'none'}`);
  },

  async score() {
    const file = positional();
    if (!file) fail('give a film spec: matchcut score film.mjs');
    const mc = await load('index.js');
    const { spec } = await loadUser(file);
    if (!spec) fail(`${file} exports no spec`);
    const avoidFile = opt('avoid');
    const avoid = avoidFile && existsSync(avoidFile) ? JSON.parse(readFileSync(avoidFile, 'utf8')) : [];
    const plan = mc.scoreFromFilm(spec, { avoid });
    const out = opt('out', 'score.json');
    write(out, JSON.stringify(plan, null, 2) + '\n');
    if (avoidFile) write(avoidFile, JSON.stringify([...avoid, { key: plan.key, mode: plan.mode, palette: plan.palette, bpm: plan.bpm, film: spec.title }], null, 2) + '\n');
    console.log(`${out}: ${plan.key} ${plan.mode}, ${plan.bpm} BPM, ${plan.palette}, ${plan.hits.length} hits, end card at ${plan.end} s`);
  },

  async render() {
    const file = positional();
    if (!file) fail('give a scene module: matchcut render scene.mjs');
    const node = await load('node/index.js');
    const scene = (await loadUser(file)).default;
    requireRenderer(scene, file);
    const stills = (opt('stills') ?? '').split(',').filter(Boolean).map(Number);
    const out = opt('out', 'out/film.mp4');
    const from = Number(opt('from', 0));
    const to = Math.min(Number(opt('to', scene.frames)), scene.frames);
    let last = 0;
    const r = await node.renderScene(scene, {
      out,
      from,
      to,
      stills,
      onFrame: (f) => {
        const pct = Math.floor(((f - from + 1) / Math.max(1, to - from)) * 10);
        if (pct > last) {
          last = pct;
          process.stdout.write(`${pct * 10}% `);
        }
      },
    });
    console.log(`\n${r.out}: ${r.frames} frames in ${(r.ms / 1000).toFixed(1)} s`);
  },

  async frames() {
    const file = positional();
    if (!file) fail('give a scene module: matchcut frames film.mjs');
    const node = await load('node/index.js');
    const mod = await loadUser(file);
    const scene = mod.default;
    requireRenderer(scene, file);
    const fps = scene.fps ?? 30;
    let frames;
    let labels;
    if (opt('at')) {
      frames = opt('at').split(',').filter(Boolean).map((v) => (v.endsWith('s') ? Math.round(Number(v.slice(0, -1)) * fps) : Number(v)));
      if (frames.some((n) => !Number.isFinite(n))) fail('--at takes frame numbers or seconds such as 0,90,4.5s');
    } else if (flag('beats')) {
      const beats = mod.spec?.beats;
      if (!beats?.length) fail(`${file} exports no spec with beats, so --beats has nothing to show. Use --at or --count.`);
      frames = beats.flatMap((b) => [0.15, 0.85].map((p) => Math.min(scene.frames - 1, Math.round((b.start + b.duration * p) * fps))));
      labels = beats.flatMap((b) => [`${b.id} in`, `${b.id} out`]);
    } else frames = node.evenFrames(scene.frames, Number(opt('count', 8)));
    const out = await node.frameSheet(scene, frames, opt('out', 'frames.png'), { columns: Number(opt('columns', 4)), labels, raw: flag('raw') });
    console.log(`${out}: ${frames.length} frames (${frames.join(', ')})`);
  },
  async storyboard() {
    const file = positional();
    if (!file) fail('give a film: matchcut storyboard film.mjs [--audio out/score.wav] [--brand brand.json]');
    const node = await load('node/index.js');
    const mod = await loadUser(file);
    const scene = mod.default;
    requireRenderer(scene, file);
    if (!mod.spec?.beats?.length) fail(`${file} exports no spec with beats. Export one: export const spec = { title, claim, fps, beats: [...] }`);
    const brandFile = opt('brand');
    const brand = brandFile ? JSON.parse(readFileSync(brandFile, 'utf8')) : null;
    const only = (opt('only') ?? '').split(',').filter(Boolean);
    const audio = opt('audio');
    const out = opt('out', 'storyboard');
    const words = ['npx matchcut storyboard', file, audio && `--audio ${audio}`, brandFile && `--brand ${brandFile}`, out !== 'storyboard' && `--out ${out}`].filter(Boolean);
    const folder = path.dirname(path.resolve(file));
    const code = createHash('sha256');
    for (const name of readdirSync(folder).filter((n) => /\.(mjs|js|ts|json|py|cpp|h|glsl)$/.test(n) && !/^package(-lock)?\.json$/.test(n)).sort()) code.update(name).update(readFileSync(path.join(folder, name)));
    const r = await node.buildStoryboard(scene, mod.spec, {
      out,
      code: code.digest('hex').slice(0, 16),
      audio,
      colors: brand?.colors,
      look: { displayFont: brand?.fonts?.display, bodyFont: brand?.fonts?.body, displayFile: opt('display-font'), bodyFile: opt('body-font') },
      only: only.length ? only : undefined,
      all: flag('all'),
      scale: opt('scale') ? Number(opt('scale')) : undefined,
      step: opt('step') ? Number(opt('step')) : undefined,
      command: words.join(' '),
      onScene: (id, k, n, action) => console.log(`${String(k + 1).padStart(2)}/${n}  ${action === 'render' ? 'draft' : 'kept '}  ${id}`),
    });
    console.log(`${r.page}: ${r.manifest.scenes.length} scenes, ${r.rendered.length ? `drafted ${r.rendered.join(', ')}` : 'nothing changed'}. Open it in a browser; notes come back as text or notes.md.`);
  },
  async facts() {
    const range = positional();
    if (!range) fail('give a git range: matchcut facts v0.4.0..v0.5.0 [--repo .] [--out facts.json]');
    const node = await load('node/index.js');
    const facts = node.releaseFacts(opt('repo', '.'), range);
    const out = opt('out');
    if (out) write(out, JSON.stringify(facts, null, 2) + '\n');
    console.log(`${range}: ${facts.commits} commits, ${facts.pullRequests.length} pull requests, ${facts.authors.length} people${out ? `; wrote ${out}` : ''}`);
    if (!out) console.log(JSON.stringify(facts, null, 2));
  },
  async board() {
    const file = positional();
    if (!file) fail('give a scene module: matchcut board film.mjs');
    const node = await load('node/index.js');
    const mod = await loadUser(file);
    let scene = mod.default;
    if (!scene?.starts && typeof scene?.paint === 'function' && mod.spec?.beats?.length) {
      const fps = scene.fps ?? mod.spec.fps;
      const paint = scene.paint;
      scene = { width: scene.width ?? 1920, height: scene.height ?? 1080, fps, frames: scene.frames, starts: Object.fromEntries(mod.spec.beats.map((b) => [b.id, Math.round(b.start * fps)])), raw: (ctx, f) => paint(ctx, f) };
    }
    if (!scene?.starts) fail(`${file} has no edit: export an edit() or filmEdit() as the default, or a paint() scene with a spec of beats`);
    const keys = Object.fromEntries((opt('keys') ?? '').split(',').filter(Boolean).map((p) => p.split(':')).map(([id, n]) => [id, Number(n)]));
    if (Object.values(keys).some((n) => !Number.isInteger(n))) fail('--keys takes shot:frame pairs such as hero:40,core:12');
    const key = Number(opt('key', 0.5));
    if (!(key >= 0 && key <= 1)) fail('--key is a share of each shot from 0 to 1, such as 0.5');
    const r = await node.renderBoard(scene, { out: opt('out', 'out/board.mp4'), audio: opt('audio'), key, keys });
    process.stdout.write(node.shotTable(r.shots));
    console.log(`${r.out}: one still per shot, held for its length; shot list in ${r.list}`);
  },
  async joins() {
    const file = positional();
    if (!file) fail('give a scene module: matchcut joins film.mjs');
    const node = await load('node/index.js');
    const scene = (await loadUser(file)).default;
    if (!scene?.windows) fail(`${file} has no edit: export an edit() or filmEdit() as the default. For a scene that paints its own frames, look at each join with matchcut frames ${file} --at <frames either side of it>`);
    const readings = await node.joinReport(scene);
    if (flag('json')) {
      console.log(JSON.stringify(readings, null, 2));
    } else {
      for (const r of readings) console.log(`${r.verdict.padEnd(6)} ${`${r.from} -> ${r.to}`.padEnd(24)} ${r.kind.padEnd(10)} peak ${r.peak.toFixed(3)}  around ${r.around.toFixed(3)}  ${r.verdict === 'strong' || r.verdict === 'seamless' ? '' : r.note}`);
      const out = await node.joinSheet(scene, opt('out', 'joins.png'));
      console.log(`stills of every join: ${out}`);
    }
    if (readings.some((r) => r.verdict === 'flat' || r.verdict === 'washed' || r.verdict === 'jump')) process.exitCode = 1;
  },
  async text() {
    const file = positional();
    if (!file) fail('give a scene module: matchcut text film.mjs');
    const node = await load('node/index.js');
    const scene = (await loadUser(file)).default;
    requireRenderer(scene, file);
    const every = Number(opt('every', 4));
    if (!(every >= 1)) fail('--every takes a whole number of frames, such as 4');
    const report = await node.textAudit(scene, { every, from: opt('from') && Number(opt('from')), to: opt('to') && Number(opt('to')) });
    const fps = scene.fps ?? 30;
    if (flag('json')) console.log(JSON.stringify(report.findings, null, 2));
    else {
      for (const f of report.findings) console.log(`${f.level.padEnd(5)} ${f.kind.padEnd(9)} ${(f.from / fps).toFixed(2).padStart(6)}-${(f.to / fps).toFixed(2).padEnd(6)} s  ${f.note}`);
      const errors = report.findings.filter((f) => f.level === 'error').length;
      console.log(`${report.frames.length} frames read, every ${every}: ${errors} error${errors === 1 ? '' : 's'}, ${report.findings.length - errors} warning${report.findings.length - errors === 1 ? '' : 's'}`);
      const sheet = await node.textSheet(scene, report, opt('out', 'out/text.png'));
      if (sheet) console.log(`the worst frames, boxed: ${sheet}`);
    }
    if (report.findings.some((f) => f.level === 'error')) process.exitCode = 1;
  },
  async direct() {
    const file = positional();
    if (!file) fail('give a concept: matchcut direct concept.json');
    const mc = await load('index.js');
    const concept = JSON.parse(readFileSync(path.resolve(file), 'utf8'));
    const seed = opt('seed');
    const d = mc.direct({ ...concept, seed: seed === undefined ? concept.seed : Number(seed) });
    console.log(`seed ${d.seed}  cards: ${d.cards.map((c) => `${c.name} (${c.ask})`).join('; ')}`);
    for (const b of d.spec.beats) {
      const j = d.joins.find((x) => x.from === b.id);
      console.log(`${b.start.toFixed(2).padStart(6)} s  ${b.id.padEnd(14)} ${String(b.action).padEnd(10)} ${String(b.camera).padEnd(13)} ${j ? `${j.kind} ${j.frames}f: ${j.why}` : ''}`);
    }
    const out = opt('out');
    if (out) {
      write(out, `${JSON.stringify(d.spec, null, 2)}\n`);
      console.log(`wrote ${out}`);
    }
  },
  async looks() {
    const file = positional() ?? path.join(root, 'starters', 'scene', 'film.mjs');
    const mc = await load('index.js');
    const node = await load('node/index.js');
    const napi = await node.nodeCanvas();
    const scene = (await loadUser(file)).default;
    if (!scene?.draw) fail(`${file} has no default export with a draw function`);
    const W = scene.width ?? 1920;
    const H = scene.height ?? 1080;
    const frame = Number(opt('frame', Math.floor(scene.frames / 2)));
    const out = opt('out', 'looks.png');
    const cols = 3;
    const tw = Math.round(W / 2);
    const th = Math.round(H / 2);
    const sheet = napi.createCanvas(tw * cols, th * Math.ceil(mc.LOOK_NAMES.length / cols));
    const sctx = sheet.getContext('2d');
    mc.LOOK_NAMES.forEach((look, k) => {
      const canvas = napi.createCanvas(W, H);
      const ctx = canvas.getContext('2d');
      const stage = mc.createStage({ width: W, height: H, look: { look }, brand: scene.brand });
      const post = typeof scene.post === 'function' ? scene.post(frame) : (scene.post ?? {});
      mc.renderFrame(ctx, stage, frame, scene.draw, post);
      scene.overlay?.(ctx, frame);
      sctx.drawImage(canvas, (k % cols) * tw, Math.floor(k / cols) * th, tw, th);
      sctx.font = '22px "Space Mono"';
      sctx.fillStyle = '#ffffff';
      sctx.fillText(look, (k % cols) * tw + 20, Math.floor(k / cols) * th + 36);
    });
    write(out, sheet.toBuffer('image/png'));
    console.log(`${out}: frame ${frame} in ${mc.LOOK_NAMES.join(', ')}`);
  },

  async sheet() {
    const file = positional();
    if (!file) fail('give a video: matchcut sheet film.mp4');
    const node = await load('node/index.js');
    const raw = opt('at');
    const at = raw?.split(',').map((value) => value.trim() ? Number(value) : NaN);
    if (flag('at') && !at) fail('--at needs comma-separated seconds');
    if (at && flag('every')) fail('use either --at or --every');
    const r = node.contactSheet({
      file,
      out: opt('out', file.replace(/\.[^.]+$/, '') + '-sheet.png'),
      every: Number(opt('every', 1)),
      columns: opt('columns') ? Number(opt('columns')) : undefined,
      at,
    });
    console.log(`${r.out}: ${r.frames} frames${at ? ` (${at.join(', ')} s)` : ''}`);
  },

  async qa() {
    const file = positional();
    if (!file) fail('give a video: matchcut qa film.mp4');
    if (rest.filter((arg) => arg === '--aspect').length > 1) fail('give --aspect only once');
    const aspect = opt('aspect');
    if (flag('aspect') && aspect === undefined) fail('--aspect needs a ratio such as 16:9');
    const node = await load('node/index.js');
    const frames = flag('frames') ? Number(opt('frames')) : undefined;
    const brandFile = opt('brand');
    if (flag('brand') && !brandFile) fail('--brand needs a brand.json with colors, and optionally shares and ground');
    const brand = brandFile ? JSON.parse(readFileSync(path.resolve(brandFile), 'utf8')) : undefined;
    if (brand && !brand.colors) fail(`${brandFile} has no colors to measure the film against`);
    const palette = brand ? { colors: brand.colors, shares: brand.shares, ground: brand.ground } : undefined;
    const r = node.qa({ file, aspect, frames, requireAudio: flag('require-audio'), palette });
    if (flag('json')) console.log(JSON.stringify(r, null, 2));
    else {
      console.log(`${file}: ${r.duration.toFixed(2)} s at ${r.fps.toFixed(2)} fps`);
      printChecks(r.checks);
      if (r.shares) console.log(`      shares       ${Object.entries(r.shares).map(([k, v]) => `${k} ${v}%`).join(', ')}`);
    }
    if (r.checks.some((c) => !c.pass)) process.exitCode = 1;
  },

  async blender() {
    const node = await load('node/index.js');
    const scene = positional();
    if (!scene) fail('give a Blender scene: matchcut blender scene.py --out plates/name');
    const runner = node.findBlender();
    if (!runner) fail('no Blender found. Install Blender and put it on PATH, set MATCHCUT_BLENDER to it, or pip install bpy into python3.');
    console.log(`blender: ${runner.version} (${runner.command})`);
    const r = node.renderBlender({
      scene,
      out: opt('out', path.join('plates', opt('shot') ?? path.basename(scene).replace(/\.py$/, ''))),
      size: opt('size'),
      samples: opt('samples') === undefined ? undefined : Number(opt('samples')),
      frames: opt('frames'),
      only: opt('only'),
      force: flag('force'),
      shot: opt('shot'),
      runner,
    });
    console.log(`frames in ${r.out}`);
  },

  async master() {
    const node = await load('node/index.js');
    const video = opt('video');
    if (!video) fail('give --video');
    if (rest.filter((arg) => arg === '--cover-mode').length > 1) fail('--cover-mode can be given only once');
    const coverMode = opt('cover-mode');
    if (flag('cover-mode') && !coverMode) fail('--cover-mode needs poster or preroll');
    const timing = (name) => {
      if (!flag(name)) return undefined;
      const value = Number(opt(name));
      if (!Number.isFinite(value) || value < 0) fail(`--${name} needs a nonnegative duration`);
      return value;
    };
    const lufs = flag('lufs') ? Number(opt('lufs')) : undefined;
    if (lufs !== undefined && !(lufs < -5 && lufs > -40)) fail('--lufs takes a loudness target such as -14 or -16');
    const r = node.master({
      video,
      loudness: lufs === undefined ? undefined : { ...node.LAUNCH_LOUDNESS, I: lufs },
      audio: opt('audio'),
      cover: opt('cover'),
      coverMode,
      out: opt('out', video.replace(/\.[^.]+$/, '') + '-x.mp4'),
      hold: timing('hold'),
      fade: timing('fade'),
      phoneMb: Number(opt('phone-mb', 28)),
      phone: flag('no-phone') ? false : undefined,
      allowTempScore: flag('allow-temp-score'),
    });
    console.log(`${r.out}: ${r.mb} MB, ${r.duration.toFixed(2)} s${r.phone ? `; phone copy ${r.phone.file} ${r.phone.mb} MB` : ''}`);
    process.exit(printChecks(r.checks) ? 0 : 1);
  },
};

if (!command || command === 'help' || command === '--help' || command === '-h') console.log(HELP);
else if (command === '--version' || command === '-v') console.log(pkg.version);
else if (!commands[command]) fail(`unknown command "${command}". Run matchcut --help.`);
else
  await commands[command]().catch((e) => {
    fail(e instanceof Error ? e.message : String(e));
  });
