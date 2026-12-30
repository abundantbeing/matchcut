#!/usr/bin/env node
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const rows = [];
const ok = (name, detail) => rows.push(['ok  ', name, detail]);
const opt = (name, detail) => rows.push(['opt ', name, detail]);
const miss = (name, why, fix) => rows.push(['MISS', name, `${why}. ${fix}`]);
const run = (cmd) => {
  try {
    return execSync(cmd, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return null;
  }
};

const major = Number(process.versions.node.split('.')[0]);
major >= 22 ? ok('Node', process.version) : miss('Node 22+', 'runs the recorder, the engine and Remotion', 'install Node 22 or newer');

const pythons = [process.env.MATCHCUT_PYTHON && `"${process.env.MATCHCUT_PYTHON}"`, 'python', 'python3', 'py -3']
  .filter(Boolean)
  .map((c) => [c, run(`${c} --version`)])
  .filter(([, v]) => v);
const chosen = process.env.MATCHCUT_PYTHON ? pythons.filter(([c]) => c === `"${process.env.MATCHCUT_PYTHON}"`) : [];
const py = chosen[0] ?? pythons.find(([c]) => run(`${c} -c "import numpy, scipy, soundfile"`) !== null) ?? pythons[0];
if (!py) {
  miss('Python 3', 'storyboards, the 60 fps encoder and the score', 'install Python 3.9+, or set MATCHCUT_PYTHON to one');
} else {
  ok('Python', `${py[1]} (${run(`${py[0]} -c "import sys; print(sys.executable)"`)}; set MATCHCUT_PYTHON to pick another)`);
  for (const [mod, why] of [
    ['PIL', 'storyboards and frame checks (pip install Pillow)'],
    ['numpy', 'the score and voiceover mix (pip install numpy)'],
    ['scipy', 'the score (pip install scipy)'],
    ['soundfile', 'the score (pip install soundfile)'],
  ]) {
    run(`${py[0]} -c "import ${mod}"`) !== null
      ? ok(`  ${mod}`, 'found')
      : miss(`  ${mod}`, why.split(' (')[0], why.match(/\((.*)\)/)[1]);
  }
  const hasEarshot = run(`${py[0]} -c "import earshot"`) !== null || run('earshot --help') !== null;
  hasEarshot
    ? ok('  earshot', 'found (optional launch SFX kit and audio critique)')
    : opt('  earshot', 'optional: procedural launch SFX kit and automated audio critique');
}

const ff = run('ffmpeg -version');
ff
  ? ok('ffmpeg', ff.split('\n')[0].slice(0, 60))
  : miss(
      'ffmpeg',
      'encodes the 60 fps take (frames2cfr.py), embeds cover photos and muxes voiceover',
      'install ffmpeg (a full build: the one bundled with Remotion lacks image and filter support)'
    );

const here = path.dirname(fileURLToPath(import.meta.url));
const canvas = [process.cwd(), path.join(here, '..'), path.join(here, '..', 'packages', 'matchcut')].some((d) => fs.existsSync(path.join(d, 'node_modules', '@napi-rs', 'canvas')));
canvas ? ok('Canvas renderer', '@napi-rs/canvas found') : miss('Canvas renderer', 'draws every frame of a film made in code', 'run npm ci in this folder, or npm i -D @napi-rs/canvas in the film project');

const chrome = process.env.CHROME;
if (chrome && fs.existsSync(chrome)) ok('Chrome for Testing', chrome);
else miss('Chrome for Testing', 'records the product headless (never your everyday browser)', 'npx @puppeteer/browsers install chrome@stable, then set CHROME to its path');

const rem = fs.existsSync(path.join(process.cwd(), 'node_modules', 'remotion'));
rem ? ok('Remotion', 'in this folder') : miss('Remotion', 'renders the film (only needed in a film project)', 'cd templates/reel && npm install');

const home = os.homedir();
const hermes = process.env.HERMES_HOME ?? path.join(home, '.hermes');
const skillDirs = [
  path.join(home, '.agents', 'skills'),
  path.join(process.env.CLAUDE_CONFIG_DIR ?? path.join(home, '.claude'), 'skills'),
  path.join(hermes, 'skills', 'media'),
  path.join(hermes, 'skills'),
  path.join(home, '.grok', 'skills'),
  path.join(home, '.gemini', 'skills'),
  path.join(home, '.copilot', 'skills'),
  path.join(home, '.config', 'opencode', 'skills'),
  path.join(home, '.cline', 'skills'),
  path.join(home, '.factory', 'skills'),
  path.join(home, '.kiro', 'skills'),
  path.join(home, '.codex', 'skills'),
].map((d) => path.join(d, 'matchcut'));
skillDirs.some((d) => fs.existsSync(d))
  ? ok('Skills linked', skillDirs.filter((d) => fs.existsSync(d)).join(', '))
  : miss('Skills linked', 'lets your agent find matchcut', './install.sh or ./install.ps1');

for (const [s, n, d] of rows) console.log(`${s}  ${n.padEnd(22)} ${d}`);
const missing = rows.filter((r) => r[0] === 'MISS').length;
console.log(missing ? `\n${missing} missing. Nothing above is needed for prompting only (keyframes, clip-prompts).` : '\nReady.');
