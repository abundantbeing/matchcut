#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const range = process.argv[2] ?? 'origin/main..HEAD';
const git = (cwd, ...a) => execFileSync('git', a, { cwd, encoding: 'utf8', maxBuffer: 1 << 26 });
const commits = git(root, 'rev-list', '--reverse', range).split('\n').filter(Boolean);
const tsc = path.join(root, 'node_modules', 'typescript', 'bin', 'tsc');

if (!existsSync(tsc)) {
  console.log('check-commits: run npm install first');
  process.exit(1);
}

const dir = path.join(root, 'node_modules', '.cache', 'matchcut-commits');
const tree = path.join(dir, 'tree');
rmSync(dir, { recursive: true, force: true });
git(root, 'worktree', 'prune');
mkdirSync(dir, { recursive: true });
git(root, 'worktree', 'add', '--detach', '--quiet', tree, commits[0] ?? 'HEAD');

const failed = [];
try {
  for (const sha of commits) {
    git(tree, 'checkout', '--quiet', '--detach', sha);
    const title = git(tree, 'log', '-1', '--format=%h %s').trim();
    try {
      execFileSync(process.execPath, [tsc, '-p', '.', '--noEmit'], { cwd: path.join(tree, 'packages', 'matchcut'), encoding: 'utf8', stdio: 'pipe' });
      console.log(`ok    ${title}`);
    } catch (e) {
      failed.push(title);
      console.log(`fail  ${title}\n${String(e.stdout ?? '').split('\n').slice(0, 5).join('\n')}`);
    }
  }
} finally {
  git(root, 'worktree', 'remove', '--force', tree);
  rmSync(dir, { recursive: true, force: true });
}

if (failed.length) {
  console.log(`\n${failed.length} of ${commits.length} commits do not typecheck on their own`);
  process.exit(1);
}
console.log(`check-commits: all ${commits.length} commits typecheck`);
