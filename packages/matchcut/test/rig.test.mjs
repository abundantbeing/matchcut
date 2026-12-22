import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const rig = fileURLToPath(new URL('../../../skills/ui-reel/assets/rig/take.mjs', import.meta.url));

const fixture = (t, { view = 'desktop', action = 'a.mark("rehearsed");' } = {}) => {
  const cwd = mkdtempSync(path.join(tmpdir(), 'matchcut-rig-'));
  t.after(() => rmSync(cwd, { force: true, recursive: true }));
  const rec = path.join(cwd, 'out', 'rec');
  mkdirSync(path.join(rec, 'hero'), { recursive: true });
  writeFileSync(path.join(cwd, 'out', 'target.txt'), 'fixture');
  writeFileSync(path.join(rec, 'hero', 'frames.json'), '{"original":true}');
  writeFileSync(path.join(rec, 'hero', 'take.json'), '{"original":true}');
  const takes = path.join(cwd, 'takes.mjs');
  writeFileSync(takes, `export const TAKES = { hero: { setup() {}, async run(a) { ${action} } } };`);
  const stub = path.join(cwd, 'cdp-stub.mjs');
  writeFileSync(stub, `globalThis.fetch = async () => ({ json: async () => [{ id: 'fixture', webSocketDebuggerUrl: 'fixture' }] });
globalThis.WebSocket = class {
  constructor() { queueMicrotask(() => this.onopen()); }
  send(data) {
    const { id, method, params } = JSON.parse(data);
    if (method.startsWith('Input.')) console.log(JSON.stringify({ method, params }));
    if (method === 'Page.startScreencast') setTimeout(() => {
      for (const [sessionId, timestamp] of [1, 1.25, 1.125].entries()) this.onmessage({ data: JSON.stringify({
        method: 'Page.screencastFrame', params: { data: '', metadata: { timestamp }, sessionId },
      }) });
    }, 5);
    queueMicrotask(() => this.onmessage({ data: JSON.stringify({ id, result: { result: { value: true } } }) }));
  }
  close() {}
};`);
  const run = (...args) => spawnSync(process.execPath, ['--import', pathToFileURL(stub).href, rig, ...args], {
    cwd, env: { ...process.env, TAKES: takes, VIEW: view, SLOW: '1' }, encoding: 'utf8', timeout: 5000,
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

test('a phone tap sends a touch pair and records the press without replacing click', (t) => {
  const { rec, run } = fixture(t, { view: 'phone', action: 'await a.tap({ x: 105, y: 523 }); await a.click();' });
  const r = run('hero');
  assert.equal(r.status, 0, r.stderr);
  const input = r.stdout.split('\n').filter((s) => s.startsWith('{')).map((s) => JSON.parse(s));
  assert.deepEqual(input.slice(0, 2), [
    { method: 'Input.dispatchTouchEvent', params: { type: 'touchStart', touchPoints: [{ x: 105, y: 523, id: 1 }] } },
    { method: 'Input.dispatchTouchEvent', params: { type: 'touchEnd', touchPoints: [] } },
  ]);
  assert.deepEqual(input.slice(2).map((e) => e.params.type), ['mousePressed', 'mouseReleased']);
  const { pointer } = JSON.parse(readFileSync(path.join(rec, 'hero', 'take.json'), 'utf8'));
  assert.deepEqual(pointer.slice(1, 3).map(({ x, y, down }) => [x, y, down]), [[105, 523, true], [105, 523, false]]);
});

test('tap rejects a desktop take or a point outside the phone', (t) => {
  for (const [view, message] of [['desktop', /VIEW=phone/], ['phone', /inside the phone viewport/]]) {
    const { run } = fixture(t, { view, action: 'await a.tap({ x: 390, y: 15 });' });
    const r = run('hero', '--dry');
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, message);
    assert.doesNotMatch(r.stdout, /dispatchTouchEvent/);
  }
});

test('late screencast frames are indexed in presentation order without renaming the images', (t) => {
  const { rec, run } = fixture(t);
  const r = run('hero');
  assert.equal(r.status, 0, r.stderr);
  const frames = JSON.parse(readFileSync(path.join(rec, 'hero', 'frames.json'), 'utf8'));
  assert.deepEqual(frames, [
    { file: 'f00000.jpg', t: 0 },
    { file: 'f00002.jpg', t: 0.125 },
    { file: 'f00001.jpg', t: 0.25 },
  ]);
});
