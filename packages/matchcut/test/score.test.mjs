import test from 'node:test';
import assert from 'node:assert/strict';
import { mc } from './helpers.mjs';

const film = () => ({
  title: 'Demo', claim: 'Fast builds', fps: 30, format: 'landscape', platforms: ['x'], coverHold: 0.5,
  beats: [
    { id: 'cover', kind: 'cover', start: 0, duration: 1 },
    { id: 'hook', kind: 'hook', start: 1, duration: 2 },
    { id: 'reveal', kind: 'reveal', start: 3, duration: 3, hero: true },
    { id: 'cta', kind: 'cta', start: 6, duration: 3, hero: true },
  ],
});

test('the score follows the beats, shifted by the cover hold', () => {
  const s = mc.scoreFromFilm(film());
  assert.equal(s.total, 9.5);
  assert.deepEqual(s.hits, [3.5, 6.5]);
  assert.deepEqual(s.stops, [3.3]);
  assert.equal(s.end, 6.5);
  assert.deepEqual(s.sections[0], { from: 0, to: 0.5, energy: 0 });
  assert.equal(s.sections.find((x) => x.from === 3.5).energy, 3);
  assert.ok(s.risers.every((r) => r.dur > 0 && r.dur <= r.to));
});

test('the same film gets the same score and a different film a different one', () => {
  assert.deepEqual(mc.scoreFromFilm(film()), mc.scoreFromFilm(film()));
  const other = { ...film(), title: 'Another launch' };
  const a = mc.scoreFromFilm(film());
  const b = mc.scoreFromFilm(other);
  assert.ok(a.key !== b.key || a.mode !== b.mode || a.palette !== b.palette || a.bpm !== b.bpm);
});

test('avoid steers away from keys and palettes used before', () => {
  const first = mc.scoreFromFilm(film());
  const next = mc.scoreFromFilm(film(), { avoid: [first] });
  assert.ok(!(next.key === first.key && next.mode === first.mode));
  assert.ok(!(next.key === first.key && next.palette === first.palette));
});

test('the plan sets a level that leaves the hits room', () => {
  assert.equal(mc.scoreFromFilm(film()).rms_db, mc.SCORE_RMS_DB);
  assert.ok(mc.SCORE_RMS_DB <= -19);
});
