import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import * as node from '../dist/node/index.js';

const clip = (() => {
  const out = path.join(mkdtempSync(path.join(tmpdir(), 'mc-shares-')), 'paper.mp4');
  const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=0xefe9da:s=320x180:r=24:d=2', '-vf', 'drawbox=x=0:y=0:w=80:h=180:color=0x1d2a4d:t=fill', '-pix_fmt', 'yuv420p', out]);
  assert.equal(r.status, 0, String(r.stderr));
  return out;
})();

const colors = { bg: '#efe9da', ink: '#1d2a4d', signal: '#e2442f' };

test('colourShares gives each brand colour its share of the film', () => {
  const r = node.colourShares(clip, { colors });
  assert.ok(Math.abs(r.shares.bg - 75) < 3, `bg ${r.shares.bg}`);
  assert.ok(Math.abs(r.shares.ink - 25) < 3, `ink ${r.shares.ink}`);
  assert.equal(r.findings.length, 0);
});

test('colourShares warns when another colour takes over the ground', () => {
  const r = node.colourShares(clip, { colors, ground: 'ink' });
  assert.match(r.findings[0].detail, /bg covers .* the ground, ink, only/);
});

test('colourShares warns when a colour strays far from the share the brand gives it', () => {
  const r = node.colourShares(clip, { colors, shares: { bg: 65, ink: 25, signal: 25 } });
  assert.deepEqual(r.findings.map((f) => f.detail.split(' ')[0]), ['signal']);
});

test('colourShares refuses a ground or a share for a colour the palette lacks', () => {
  assert.throws(() => node.colourShares(clip, { colors, ground: 'paper' }), /not one of the palette/);
  assert.throws(() => node.colourShares(clip, { colors, shares: { gold: 5 } }), /not one of the palette/);
});

test('qa reports the palette check and the shares when a palette is given', () => {
  const r = node.qa({ file: clip, palette: { colors, ground: 'ink' } });
  const check = r.checks.find((c) => c.name === 'palette');
  assert.ok(check?.pass);
  assert.match(check.detail, /ground/);
  assert.ok(r.shares.bg > 70);
  assert.equal(node.qa({ file: clip }).checks.some((c) => c.name === 'palette'), false);
});
