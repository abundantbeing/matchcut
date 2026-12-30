import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import * as node from '../dist/node/index.js';

test('release facts count commits, pull requests and people from git', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'mc-facts-'));
  const git = (...a) => spawnSync('git', ['-C', dir, '-c', 'user.name=Ada', '-c', 'user.email=ada@example.com', ...a], { encoding: 'utf8' });
  git('init', '-q');
  git('commit', '-q', '--allow-empty', '-m', 'start');
  git('tag', 'v1');
  git('commit', '-q', '--allow-empty', '-m', 'Add tide tables (#12)');
  git('commit', '-q', '--allow-empty', '-m', 'Fix the pier map');
  git('-c', 'user.name=Bo', 'commit', '-q', '--allow-empty', '-m', 'Faster sync (#15)');
  const f = node.releaseFacts(dir, 'v1..HEAD');
  rmSync(dir, { recursive: true, force: true });
  assert.equal(f.commits, 3);
  assert.deepEqual(f.authors, ['Ada', 'Bo']);
  assert.deepEqual(f.pullRequests, [{ number: 12, title: 'Add tide tables' }, { number: 15, title: 'Faster sync' }]);
  assert.equal(f.source, 'git log --no-merges v1..HEAD');
});
