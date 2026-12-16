import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rig = fileURLToPath(new URL('../../../skills/ui-reel/assets/rig/take.mjs', import.meta.url));

const fixture = (t) => {
  const cwd = mkdtempSync(path.join(tmpdir(), 'matchcut-rig-'));
  t.after(() => rmSync(cwd, { force: true, recursive: true }));
  const rec = path.join(cwd, 'out', 'rec');
  mkdirSync(path.join(rec, 'hero'), { recursive: true });
  writeFileSync(path.join(cwd, 'out', 'target.txt'), 'fixture');
  writeFileSync(path.join(rec, 'hero', 'frames.json'), '{"original":true}');
  writeFileSync(path.join(rec, 'hero', 'take.json'), '{"original":true}');
  const takes = path.join(cwd, 'takes.mjs');
  writeFileSync(takes, 'export const TAKES = { hero: { setup() {}, run(a) { a.mark("rehearsed"); } } };');
  const stub = path.join(cwd, 'cdp-stub.mjs');
  writeFileSync(stub, `globalThis.fetch = async () => ({ json: async () => [{ id: 'fixture', webSocketDebuggerUrl: 'fixture' }] });
globalThis.WebSocket = class {
  constructor() { queueMicrotask(() => this.onopen()); }
  send(data) {
    const { id } = JSON.parse(data);
    queueMicrotask(() => this.onmessage({ data: JSON.stringify({ id, result: { result: { value: true } } }) }));
  }
  close() {}
};`);
  const run = (...args) => spawnSync(process.execPath, ['--import', stub, rig, ...args], {
    cwd, env: { ...process.env, TAKES: takes }, encoding: 'utf8', timeout: 5000,
  });
  return { rec, run };
};

test('a dry rehearsal preserves the existing recording and metadata', (t) => {
  const { rec, run } = fixture(t);
  const r = run('hero', '--dry');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /rehearsed/);
  for (const name of ['frames.json', 'take.json']) {
    assert.equal(readFileSync(path.join(rec, 'hero', name), 'utf8'), '{"original":true}');
  }
});

test('an unknown take fails without creating a take folder', (t) => {
  const { rec, run } = fixture(t);
  const r = run('missing');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /no take missing/);
  assert.ok(!existsSync(path.join(rec, 'missing')));
});
