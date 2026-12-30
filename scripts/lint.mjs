#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(readFileSync(path.join(root, 'scripts', 'lint.config.json'), 'utf8'));
const args = process.argv.slice(2);
const findings = [];
const report = (rule, file, line, message) => findings.push({ rule, file, line, message });

const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 });
const tracked = () =>
  [...new Set([...git('ls-files').split('\n'), ...git('ls-files', '--others', '--exclude-standard').split('\n')])]
    .filter(Boolean)
    .filter((f) => existsSync(path.join(root, f)) && lstatSync(path.join(root, f)).isFile());

const glob = (pattern) => {
  const re = pattern
    .split('**/')
    .map((part) => part.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]'))
    .join('(?:.*/)?');
  return new RegExp(`^${re}$`);
};
const matches = (file, patterns) => patterns.some((p) => glob(p).test(file));
const inScope = (rule, file) => matches(file, config[rule].include) && !matches(file, config[rule].exclude ?? []);

const lineOf = (text, index) => text.slice(0, index).split('\n').length;

const callAt = (text, at) => {
  let depth = 1;
  let end = at;
  while (end < text.length && depth) {
    if (text[end] === '(') depth += 1;
    if (text[end] === ')') depth -= 1;
    end += 1;
  }
  return text.slice(at, end);
};

const scanCLike = (text) => {
  const hits = [];
  const stack = [];
  let i = 0;
  let quote = null;
  while (i < text.length) {
    const c = text[i];
    const n = text[i + 1];
    if (quote) {
      if (c === '\\') {
        i += 2;
        continue;
      }
      if (quote === '`' && c === '$' && n === '{') {
        stack.push('`');
        quote = null;
        i += 2;
        continue;
      }
      if (c === quote) quote = null;
      i += 1;
      continue;
    }
    if (c === '}' && stack.length && stack[stack.length - 1] === '`') {
      stack.pop();
      quote = '`';
      i += 1;
      continue;
    }
    if (c === '{') stack.push('{');
    if (c === '}' && stack.length) stack.pop();
    if (c === '"' || c === "'" || c === '`') {
      quote = c;
      i += 1;
      continue;
    }
    if (c === '/' && n === '/') {
      if (!(i === 0 && text.startsWith('#!'))) hits.push(i);
      const end = text.indexOf('\n', i);
      i = end < 0 ? text.length : end;
      continue;
    }
    if (c === '/' && n === '*') {
      hits.push(i);
      const end = text.indexOf('*/', i + 2);
      i = end < 0 ? text.length : end + 2;
      continue;
    }
    if (c === '/' && isRegexStart(text, i)) {
      i = skipRegex(text, i);
      continue;
    }
    i += 1;
  }
  return hits;
};

const isRegexStart = (text, i) => {
  let j = i - 1;
  while (j >= 0 && /\s/.test(text[j])) j -= 1;
  if (j < 0) return true;
  const prev = text[j];
  if ('(,=:[!&|?{};+-*%<>~^'.includes(prev)) return true;
  const word = text.slice(Math.max(0, j - 6), j + 1);
  return /(?:return|typeof|case|in|of|delete|void|throw|new)$/.test(word);
};

const skipRegex = (text, i) => {
  let j = i + 1;
  let klass = false;
  while (j < text.length && text[j] !== '\n') {
    const c = text[j];
    if (c === '\\') {
      j += 2;
      continue;
    }
    if (c === '[') klass = true;
    else if (c === ']') klass = false;
    else if (c === '/' && !klass) return j + 1;
    j += 1;
  }
  return i + 1;
};

const scanHash = (text, python) => {
  const hits = [];
  let i = 0;
  let quote = null;
  let atStatementStart = true;
  while (i < text.length) {
    const c = text[i];
    if (quote) {
      if (c === '\\') {
        i += 2;
        continue;
      }
      if (text.startsWith(quote, i)) {
        i += quote.length;
        quote = null;
        continue;
      }
      i += 1;
      continue;
    }
    if (python && (text.startsWith('"""', i) || text.startsWith("'''", i))) {
      if (atStatementStart && isDocstring(text, i)) hits.push(i);
      quote = text.slice(i, i + 3);
      i += 3;
      atStatementStart = false;
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      i += 1;
      atStatementStart = false;
      continue;
    }
    if (c === '#') {
      const shebang = i === 0 && text[1] === '!';
      const shellVar = !python && i > 0 && (text[i - 1] === '$' || text[i - 1] === '{');
      if (!shebang && !shellVar) hits.push(i);
      const end = text.indexOf('\n', i);
      i = end < 0 ? text.length : end;
      continue;
    }
    if (c === '\n') atStatementStart = true;
    else if (!/\s/.test(c)) atStatementStart = false;
    i += 1;
  }
  return hits;
};

const isDocstring = (text, i) => {
  const before = text.slice(0, i).replace(/\s+$/, '');
  const body = before.split('\n').filter((l) => !l.startsWith('#!')).join('').trim();
  return body === '' || before.endsWith(':');
};

const rules = {
  'no-comments': (file, text) => {
    const ext = path.extname(file);
    const hits = ['.py'].includes(ext)
      ? scanHash(text, true)
      : ['.sh', '.ps1', '.toml', '.yml', '.yaml'].includes(ext)
        ? scanHash(text, false)
        : scanCLike(text);
    for (const at of hits) report('no-comments', file, lineOf(text, at), 'code explains itself: remove the comment');
  },
  'no-assistant-attribution': (file, text) => {
    const re = /co-authored-by:\s*claude|generated (?:with|by) \[?claude|claude\.ai\/code|claude\.com\/claude-code/gi;
    for (const m of text.matchAll(re)) report('no-assistant-attribution', file, lineOf(text, m.index), 'work is credited to its author only');
  },
  'no-private-names': (file, text) => {
    for (const name of privateNames) {
      const re = new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      for (const m of text.matchAll(re)) report('no-private-names', file, lineOf(text, m.index), 'a private product or brand name in a public file');
    }
  },
  'no-fixed-loudnorm': (file, text) => {
    for (const m of text.matchAll(/\bloudnorm(?![A-Za-z0-9_])/g)) {
      if (!/I=/.test(text.slice(m.index, m.index + 200))) report('no-fixed-loudnorm', file, lineOf(text, m.index), 'set loudnorm I, TP and LRA explicitly (its defaults are -24 LUFS)');
    }
  },
  'limit-after-loudnorm': (file, text) => {
    for (const m of text.matchAll(/\bloudnormFilter\(/g))
      if (!/alimiter/.test(text)) report('limit-after-loudnorm', file, lineOf(text, m.index), 'loudnorm alone lets sharp hits past the ceiling once AAC encodes them: follow it with an oversampled alimiter below the true-peak target');
  },
  'picture-sets-duration': (file, text) => {
    const at = text.indexOf('-shortest');
    if (at >= 0 && !/\bapad\b/.test(text))
      report('picture-sets-duration', file, lineOf(text, at), 'pad the soundtrack with apad before -shortest or a short cue cuts off the picture');
  },
  'no-shortest-with-graph': (file, text) => {
    const at = text.indexOf('-shortest');
    if (at >= 0 && /filter_complex/.test(text))
      report('no-shortest-with-graph', file, lineOf(text, at), 'ffmpeg 6 stops with "No space left on device" when -shortest meets apad in a filter graph: end the output with -t and the picture length');
  },
  'no-untagged-rgb-encode': (file, text) => {
    if (!/rawvideo/.test(text) || !/libx264/.test(text)) return;
    if (!/out_color_matrix=bt709/.test(text)) report('no-untagged-rgb-encode', file, lineOf(text, text.search(/libx264/)), 'RGB frames encoded to yuv420p need scale=out_color_matrix=bt709:out_range=tv, or colours shift on playback');
  },
  'matrix-matches-tags': (file, text) => {
    const at = text.search(/-colorspace['"]?,?\s*['"]?bt709/);
    if (at >= 0 && !/out_color_matrix=bt709/.test(text))
      report('matrix-matches-tags', file, lineOf(text, at), 'a file tagged BT.709 must convert with scale=out_color_matrix=bt709:out_range=tv: ffmpeg converts untagged frames with the BT.601 matrix, so the tags lie and colours shift');
  },
  'tag-rendered-frames': (file, text) => {
    const filter = text.match(/setparams=[^,'"`\s]+/g) ?? [];
    const tags = ['range=tv', 'color_primaries=bt709', 'color_trc=bt709', 'colorspace=bt709'];
    if (!filter.some((f) => tags.every((tag) => f.slice(10).split(':').includes(tag))))
      report('tag-rendered-frames', file, 1, 'set the BT.709 frame range, primaries, transfer and matrix after conversion: encoder options alone can leave tags unknown');
  },
  'no-hosted-ci': (file) => {
    report('no-hosted-ci', file, 1, 'this repo runs no hosted CI: its checks run locally with npm run lint, build and test');
  },
  'shebang-executable': (file, text) => {
    if (text.startsWith('#!') && !executable(file)) report('shebang-executable', file, 1, 'a script with a shebang must be executable: git update-index --chmod=+x');
  },
  'plugin-manifest': (file, text) => {
    const plugin = JSON.parse(text).plugins?.[0] ?? {};
    const listed = (plugin.skills ?? []).map((p) => p.replace(/^\.\//, ''));
    const present = readdirSync(path.join(root, 'skills')).filter((d) => existsSync(path.join(root, 'skills', d, 'SKILL.md'))).map((d) => `skills/${d}`);
    for (const p of present) if (!listed.includes(p)) report('plugin-manifest', file, 1, `${p} has a SKILL.md but the plugin does not list it`);
    for (const p of listed) if (!present.includes(p)) report('plugin-manifest', file, 1, `the plugin lists ${p}, which has no SKILL.md`);
    const version = JSON.parse(readFileSync(path.join(root, 'packages', 'matchcut', 'package.json'), 'utf8')).version;
    if (plugin.version !== version) report('plugin-manifest', file, 1, `plugin version ${plugin.version} differs from the package's ${version}`);
  },
  'write-makes-folder': (file, text) => {
    const lines = text.split('\n');
    lines.forEach((line, k) => {
      if (!/\bwriteFileSync\(/.test(line)) return;
      if (!lines.slice(Math.max(0, k - 3), k + 1).some((l) => /\bmkdirSync\(/.test(l))) report('write-makes-folder', file, k + 1, 'make the folder first (mkdirSync with recursive) or use the write helper, or a new output path fails');
    });
  },
  'skill-spec': (file, text) => {
    const folder = path.basename(path.dirname(file));
    const head = /^---\n([\s\S]*?)\n---/.exec(text)?.[1] ?? '';
    const name = /^name:\s*(.+)$/m.exec(head)?.[1]?.trim();
    const description = /^description:\s*(.+)$/m.exec(head)?.[1]?.trim() ?? '';
    if (name !== folder) report('skill-spec', file, 1, `the skill's name must be its folder's name, ${folder}: several agents refuse a skill whose name differs`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name ?? '') || (name ?? '').length > 64) report('skill-spec', file, 1, 'a skill name is 1 to 64 lower-case letters, digits and single hyphens');
    if (!description || description.length > 1024) report('skill-spec', file, 1, `a description is 1 to 1024 characters (this one is ${description.length})`);
  },
  'npm-first-use': (file, text) => {
    if (config['npm-first-use'].onNpm) return;
    const why = 'matchcut is not on npm yet, so this fails for a new user (and would run whoever owns the name): start from a clone. Set onNpm in lint.config.json once it is published';
    text.split('\n').forEach((line, k) => {
      if (/\bnpm\s+(?:install|i|add)\s+(?:-D\s+|--save-dev\s+)?matchcut(?![\w/.@-])/.test(line) || /\bnpx\s+(?:-y\s+|--yes\s+)?matchcut@/.test(line)) report('npm-first-use', file, k + 1, why);
    });
    const front = ['README.md', 'AGENTS.md', 'packages/matchcut/README.md'].includes(file);
    if ((front || /npx matchcut new\b/.test(text)) && !/not on npm yet/.test(text)) report('npm-first-use', file, Math.max(1, lineOf(text, Math.max(0, text.search(/npx matchcut new\b/)))), 'say in this file that matchcut is not on npm yet, and start from a clone');
  },
  'readme-skills': (file, text) => {
    const present = readdirSync(path.join(root, 'skills')).filter((d) => existsSync(path.join(root, 'skills', d, 'SKILL.md')));
    const linked = [...text.matchAll(/\(skills\/([^/)]+)\/SKILL\.md\)/g)].map((m) => m[1]);
    for (const d of present) if (!linked.includes(d)) report('readme-skills', file, 1, `skills/${d} is not in the README's skills table`);
    for (const m of text.matchAll(/\(skills\/([^/)]+)\/SKILL\.md\)/g)) if (!present.includes(m[1])) report('readme-skills', file, lineOf(text, m.index), `the README links skills/${m[1]}, which has no SKILL.md`);
  },
  'no-committed-fonts': (file) => {
    report('no-committed-fonts', file, 1, 'load the font from a Fontsource npm package with fontsource() instead of committing the file');
  },
  'no-restricted-scans': (file) => {
    if (/buddha|happy_vrip|dragon|lucy|xyzrgb|statuette|thai|nefertiti/i.test(path.basename(file)))
      report('no-restricted-scans', file, 1, 'this scan forbids commercial use, animation or morphing, or its licence is unclear: build the shape in code or use a CC0 scan');
  },
  'one-type-system': (file, text) => {
    const calls = [...text.matchAll(/\btypeSystem\(/g)];
    if (calls.length > 1) report('one-type-system', file, lineOf(text, calls[1].index), 'set every line of a film with one typeSystem, so the copy enters one way');
  },
  'blender-apply-scale-only': (file, text) => {
    for (const m of text.matchAll(/transform_apply\(([^)]*)\)/g)) {
      if (!/location\s*=\s*False/.test(m[1]) || !/rotation\s*=\s*False/.test(m[1]))
        report('blender-apply-scale-only', file, lineOf(text, m.index), 'transform_apply bakes location and rotation by default, which strands animated objects at the origin: pass location=False, rotation=False');
    }
  },
  'blender-text-as-mesh': (file, text) => {
    for (const m of text.matchAll(/\btext_add\(/g)) {
      if (!/convert\(target='MESH'\)/.test(text.slice(m.index, m.index + 900)))
        report('blender-text-as-mesh', file, lineOf(text, m.index), 'Cycles in the bpy module renders no font objects: convert the text to a mesh, or use the studio kit text()');
    }
  },
  'plate-local-frames': (file, text) => {
    if (!/\bplate\(/.test(text)) return;
    const list = text.match(/shots:\s*\[([^\]]*)\]/);
    if (!list || list[1].split(',').filter((s) => s.trim()).length < 2) return;
    for (const m of text.matchAll(/^const (\w+) = \{\n\s+id: '/gm)) {
      const end = text.indexOf('\n};', m.index);
      const body = text.slice(m.index, end < 0 ? undefined : end);
      if (/underlay:|overlay:/.test(body) && !/\blocal: true\b/.test(body))
        report('plate-local-frames', file, lineOf(text, m.index), `shot ${m[1]} draws by frame in a film of several shots: set local: true so its plates and titles count from the shot's own start`);
    }
  },
  'post-names-bloom': (file, text) => {
    for (const m of text.matchAll(/\bpost(?:\s*=|:)\s*\{([^{}]*)\}/g)) {
      if (!/\bbloom\b|\.\.\./.test(m[1]))
        report('post-names-bloom', file, lineOf(text, m.index), 'post options without bloom get the default 0.8, which washes a light frame out to grey: give bloom a value, 0 for light films');
    }
  },
  'import-by-file-url': (file, text) => {
    for (const m of text.matchAll(/\bimport\(\s*/g)) {
      const at = m.index + m[0].length;
      if (/['"`]/.test(text[at])) continue;
      if (!/\bpathToFileURL\(/.test(callAt(text, at)))
        report('import-by-file-url', file, lineOf(text, m.index), 'import() of a path fails on Windows (d: is not a URL scheme): import(pathToFileURL(p).href)');
    }
    for (const m of text.matchAll(/(['"`])--import\1\s*,\s*(?![\s'"`])(?!pathToFileURL\()/g))
      report('import-by-file-url', file, lineOf(text, m.index), 'node --import of a path fails on Windows: pass pathToFileURL(p).href');
  },
  'no-case-twins': (file) => {
    const stem = (f) => path.basename(f, path.extname(f));
    for (const other of readdirSync(path.dirname(path.join(root, file)))) {
      if (/\.[jt]sx?$/.test(other) && stem(other) !== stem(file) && stem(other).toLowerCase() === stem(file).toLowerCase())
        report('no-case-twins', file, 1, `${path.basename(file)} and ${other} are the same import on Windows and macOS: give one another name`);
    }
  },
  'windows-spawn': (file, text) => {
    for (const m of text.matchAll(/\b(?:spawnSync|spawn|execFileSync|execFile)\(\s*(?:['"`](?:npm|npx|pnpm|yarn)(?:\.cmd)?['"`]|npm|npx)\s*,/g)) {
      if (!/\bshell:/.test(callAt(text, m.index + m[0].length)))
        report('windows-spawn', file, lineOf(text, m.index), 'npm and npx are .cmd files on Windows and cannot be spawned alone: pass shell: process.platform === \'win32\', or run node with the tool\'s own script');
    }
    for (const m of text.matchAll(/\bsymlinkSync\(/g))
      report('windows-spawn', file, lineOf(text, m.index), 'links need admin or Developer Mode on Windows and can be left broken: work inside the repo so node resolves its node_modules');
  },
  'tests-draw-like-a-render': (file, text) => {
    for (const m of text.matchAll(/\bsetCanvasFactory\(/g))
      report('tests-draw-like-a-render', file, lineOf(text, m.index), 'a canvas made here skips the bundled fonts and falls back to the system font: call nodeCanvas() from matchcut/node');
  },
  'python-from-env': (file, text) => {
    for (const m of text.matchAll(/\b(?:spawnSync|spawn|execFileSync|execFile|execSync|run)\(\s*['"`](?:python3?|py)\b/g))
      report('python-from-env', file, lineOf(text, m.index), 'a machine can have several Pythons and python3 is often not the one with the modules: try MATCHCUT_PYTHON first, then the first that imports what the script needs');
  },
  'frames-repeat': (file, text) => {
    for (const m of text.matchAll(/\bMath\.random\s*\(/g))
      report('frames-repeat', file, lineOf(text, m.index), 'a frame drawn twice must come out the same, so parts render in parallel and a fix re-renders one second: take random numbers from hash() or rng(seed)');
  },
  'no-unpinned-remotion': (file, text) => {
    if (!file.endsWith('package.json')) return;
    const pkg = JSON.parse(text);
    for (const field of ['dependencies', 'devDependencies', 'peerDependencies']) {
      for (const [name, range] of Object.entries(pkg[field] ?? {})) {
        if ((name === 'remotion' || name.startsWith('@remotion/')) && field !== 'peerDependencies' && /^[~^]/.test(range))
          report('no-unpinned-remotion', file, 1, `${name} must be pinned to one exact version (every @remotion package must match)`);
      }
    }
  },
};

const privateNames = (() => {
  const local = path.join(root, '.lint-private.json');
  const fromFile = existsSync(local) ? JSON.parse(readFileSync(local, 'utf8')).names ?? [] : [];
  const fromEnv = (process.env.MATCHCUT_PRIVATE_NAMES ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  return [...fromFile, ...fromEnv];
})();

const modes = (() => {
  const out = new Map();
  for (const line of git('ls-files', '-s').split('\n').filter(Boolean)) {
    const [mode, , , ...rest] = line.split(/\s+/);
    out.set(rest.join(' '), mode);
  }
  return out;
})();

const executable = (file) => {
  const mode = modes.get(file);
  if (mode) return mode === '100755';
  return (statSync(path.join(root, file)).mode & 0o111) !== 0;
};

const lintFiles = () => {
  for (const file of tracked()) {
    const active = Object.keys(rules).filter((r) => config[r] && inScope(r, file));
    if (!active.length) continue;
    const text = readFileSync(path.join(root, file), 'utf8');
    for (const r of active) rules[r](file, text);
  }
};

const lintCommits = (range) => {
  const log = git('log', '--format=%H%x1f%an%x1f%ae%x1f%B%x1e', range);
  for (const entry of log.split('\x1e').map((s) => s.trim()).filter(Boolean)) {
    const [sha, name, email, body] = entry.split('\x1f');
    const short = sha.slice(0, 7);
    if (!config.authors.includes(email)) report('commit-author', short, 0, `authored by ${name} <${email}>, expected one of ${config.authors.join(', ')}`);
    if (/co-authored-by:/i.test(body)) report('commit-author', short, 0, 'commits carry no co-author lines');
    if (/claude|anthropic/i.test(body)) report('commit-author', short, 0, 'commit messages name no assistant');
  }
};

const commitsAt = args.indexOf('--commits');
if (commitsAt >= 0) lintCommits(args[commitsAt + 1] ?? 'origin/main..HEAD');
else lintFiles();

for (const f of findings) console.log(`${f.file}${f.line ? `:${f.line}` : ''}  ${f.rule}  ${f.message}`);
if (findings.length) {
  console.log(`\n${findings.length} finding${findings.length === 1 ? '' : 's'}`);
  process.exit(1);
}
console.log('lint: clean');
