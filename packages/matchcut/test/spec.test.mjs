import test from 'node:test';
import assert from 'node:assert/strict';
import { mc } from './helpers.mjs';

const good = () => ({
  title: 'Demo',
  claim: 'Films from code.',
  fps: 30,
  format: 'landscape',
  platforms: ['x'],
  bpm: 120,
  url: 'example.com',
  beats: [
    { id: 'cover', kind: 'cover', start: 0, duration: 0.5, showsBrand: true, out: 'zoom', carries: 'the push into the logo' },
    { id: 'hook', kind: 'hook', start: 0.5, duration: 3.5, copy: 'Your launch, rendered.', hero: false, out: 'shape', carries: 'the cursor opens the reveal' },
    { id: 'reveal', kind: 'reveal', start: 4, duration: 8, hero: true, out: 'wipe', carries: 'the cut line of the mark' },
    { id: 'proof', kind: 'proof', start: 12, duration: 10, copy: 'Six looks. One camera.', out: 'iris', carries: 'the progress ring' },
    { id: 'cta', kind: 'cta', start: 22, duration: 4, copy: 'npx matchcut new' },
  ],
});

const rules = (findings) => findings.map((f) => f.rule);

test('a well formed film passes', () => {
  const findings = mc.checkFilm(good());
  assert.deepEqual(findings.filter((f) => f.level === 'error'), []);
  assert.ok(mc.passes(findings));
});

test('a late hook is an error', () => {
  const s = good();
  s.beats[1].kind = 'problem';
  s.beats[1].copy = undefined;
  s.beats[2].hero = false;
  s.beats[3].start = 12;
  const findings = mc.checkFilm(s);
  assert.ok(rules(findings).includes('hook-early'));
  assert.equal(mc.passes(findings), false);
});

test('copy that cannot be read in time is an error', () => {
  const s = good();
  s.beats[1].copy = 'one two three four five six seven eight nine ten eleven twelve';
  assert.ok(rules(mc.checkFilm(s)).includes('copy-length'));
});

const checkCopy = (copyWindow, fps = 30, copy = 'Find every take in seconds.') => {
  const s = good();
  s.fps = fps;
  s.beats[3] = { ...s.beats[3], duration: 3, copy, copyWindow };
  return mc.checkFilm(s, ['copy-length']);
};

test('only clear frames count when a line enters late and leaves early', () => {
  assert.deepEqual(checkCopy(), []);
  assert.deepEqual(checkCopy([0, 90]), []);
  const findings = checkCopy([24, 75]);
  assert.equal(findings.length, 1);
  assert.equal(findings[0].beat, 'proof');
  assert.equal(findings[0].level, 'error');
  assert.match(findings[0].message, /65 clear frames.*51.*14/);
});

test('copy windows start at local frame zero, exclude the end and round the required hold up', () => {
  for (const [fps, need] of [[24, 52], [25, 55], [30, 65], [60, 130]]) {
    assert.deepEqual(checkCopy([8, 8 + need], fps), []);
    assert.equal(mc.passes(checkCopy([8, 8 + need - 1], fps)), false);
  }
});

test('an invalid copy window is an error, never a fallback to the full beat', () => {
  for (const range of [null, 75, '0,75', {}, [], [0], [0, 75, 90], [-1, 80], [0, 91], [4, 4], [85, 10], [0.5, 80], [0, 75.5], ['0', 80]]) {
    const findings = checkCopy(range);
    assert.equal(findings.length, 1, JSON.stringify(range));
    assert.equal(findings[0].level, 'error');
    assert.match(findings[0].message, /copyWindow/);
  }
  assert.equal(mc.passes(checkCopy([0, 90], 30, '')), false);
});

test('a line with two accent words is flagged and one accent is fine', () => {
  const s = good();
  s.beats[1].copy = 'Your *launch*, rendered.';
  assert.ok(!rules(mc.checkFilm(s)).includes('one-accent'));
  s.beats[1].copy = 'Your *launch*, *rendered*.';
  const hit = mc.checkFilm(s).filter((f) => f.rule === 'one-accent');
  assert.equal(hit.length, 1);
  assert.equal(hit[0].beat, 'hook');
});

test('hero beats off the bar line are flagged', () => {
  const s = good();
  s.beats[2].start = 4.3;
  s.beats[1].duration = 3.8;
  assert.ok(rules(mc.checkFilm(s)).includes('heroes-on-bars'));
});

test('a tempo whose beat is not a whole number of frames is flagged with tempos that are', () => {
  const s = { ...good(), fps: 60, bpm: 102 };
  const hit = mc.checkFilm(s).filter((f) => f.rule === 'beat-frames');
  assert.equal(hit.length, 1);
  assert.match(hit[0].message, /35\.29 frames .* try 102\.86 \(35 frames\) or 100 \(36 frames\)/);
  assert.ok(!rules(mc.checkFilm({ ...good(), fps: 60, bpm: 100 })).includes('beat-frames'));
  assert.ok(!rules(mc.checkFilm({ ...good(), fps: 24, bpm: 120 })).includes('beat-frames'));
});

test('films over the platform limit are an error', () => {
  const s = good();
  s.beats[4].duration = 200;
  const f = mc.checkFilm(s).find((x) => x.rule === 'platform-length');
  assert.equal(f.level, 'error');
});

test('gaps, missing cover and missing call to action are flagged', () => {
  const s = good();
  s.beats.shift();
  s.beats[0].start = 0;
  s.beats[2].start = 13;
  s.beats.pop();
  const r = rules(mc.checkFilm(s));
  for (const rule of ['cover-first', 'beat-continuity', 'ends-on-action', 'brand-early']) assert.ok(r.includes(rule), rule);
});

test('safe rects shrink for vertical platforms and keep a margin everywhere', () => {
  const v = mc.safeRect(mc.FORMATS.vertical, ['reels']);
  assert.ok(v.y >= 1920 * 0.14 && v.h <= 1920 * 0.51 + 1);
  const l = mc.safeRect(mc.FORMATS.landscape, ['x']);
  assert.ok(Math.abs(l.x - 1920 * mc.EDGE_MARGIN) < 1e-9);
});

test('beatAt finds the beat under a frame and how far through it is', () => {
  const spec = { title: 't', claim: 'c', fps: 30, format: 'landscape', platforms: ['x'], beats: [
    { id: 'b', kind: 'hook', start: 1, duration: 2 },
    { id: 'a', kind: 'cover', start: 0, duration: 1 },
  ] };
  assert.equal(mc.beatAt(spec, 0).beat.id, 'a');
  assert.equal(mc.beatAt(spec, 29).beat.id, 'a');
  const b = mc.beatAt(spec, 60);
  assert.equal(b.beat.id, 'b');
  assert.equal(b.index, 1);
  assert.equal(b.local, 30);
  assert.equal(b.frames, 60);
  assert.equal(b.progress, 0.5);
  assert.equal(mc.beatAt(spec, 500).progress, 1);
  assert.equal(mc.totalFrames(spec), 90);
});

test('joins with nothing to carry them are flagged, and bare cuts past a third fail', () => {
  const s = good();
  delete s.beats[0].carries;
  delete s.beats[1].out;
  const f = mc.checkFilm(s, ['motivated-cuts']);
  assert.ok(f.some((x) => x.beat === 'cover' && /carries/.test(x.message)));
  assert.ok(f.some((x) => x.beat === 'hook' && x.level === 'warn'));
  assert.ok(mc.passes(f));
  s.beats[2].out = 'cut';
  const g = mc.checkFilm(s, ['motivated-cuts']);
  assert.ok(g.some((x) => x.level === 'error' && /2 of 4/.test(x.message)));
  s.beats[3].out = 'spin';
  assert.ok(mc.checkFilm(s, ['motivated-cuts']).some((x) => x.beat === 'proof' && /Unknown transition/.test(x.message)));
});

test('a cue sheet marks the moves, the first hero hit and the lockup for real sound', () => {
  const s = { ...good(), beats: good().beats.map((b) => (b.id === 'cta' ? { ...b, showsBrand: true } : b)) };
  const c = mc.cuesFromFilm(s);
  assert.equal(c.total, mc.totalFrames(s));
  assert.equal(c.acts.reveal.from, 120);
  assert.equal(c.cue.drop, 120);
  assert.equal(c.cue.lockup, mc.toFrames(s, 22 + mc.LOCKUP_DELAY));
  const kinds = c.events.map((e) => e.kind);
  assert.deepEqual(kinds.filter((k) => k === 'whoosh').length, 2);
  assert.ok(kinds.includes('riser') && kinds.includes('hit') && kinds.includes('bell'));
  const riser = c.events.find((e) => e.kind === 'riser');
  assert.equal(riser.f + riser.dur, c.cue.drop, 'the riser starts early and peaks on the drop');
  assert.equal(riser.apexFrac, 1);
  assert.ok(c.events.every((e, k, all) => k === 0 || all[k - 1].f <= e.f), 'events are in time order');
});

test('riser duration holds in seconds across delivery frame rates', () => {
  for (const fps of [12, 24000 / 1001, 24, 30, 60, 120]) {
    const s = { ...good(), fps };
    const c = mc.cuesFromFilm(s);
    const riser = c.events.find((e) => e.id === 'build:reveal');
    assert.equal(riser.dur, mc.toFrames(s, 3));
    assert.equal(riser.f + riser.dur, c.cue.drop);
  }
});

test('a riser truncates at film start without moving its landing', () => {
  for (const fps of [24, 30, 60]) {
    const s = { ...good(), fps };
    s.beats[2].start = 2.25;
    const c = mc.cuesFromFilm(s);
    const riser = c.events.find((e) => e.id === 'build:reveal');
    assert.equal(riser.f, 0);
    assert.equal(riser.dur, c.cue.drop);
  }
});

test('cue, beat and sequence clocks agree on rounded cuts', async () => {
  const { beatFrames } = await import('../dist/remotion/film.js');
  for (const fps of [24000 / 1001, 24, 30, 60, 120]) {
    const starts = [0, 0.625, 1.25, 4.266667, 5.866667, 8.533333];
    const beats = starts.slice(0, -1).map((start, k) => ({
      id: String(k), start, duration: starts[k + 1] - start, kind: 'feature',
    }));
    const spec = { ...good(), fps, beats };
    const { acts } = mc.cuesFromFilm(spec);
    for (const b of beats) {
      const { from, dur } = acts[b.id];
      assert.deepEqual(beatFrames(spec, b.id), { from, durationInFrames: dur });
      const first = mc.beatAt(spec, from);
      assert.equal(first.beat.id, b.id);
      assert.equal(first.local, 0);
      assert.equal(first.frames, dur);
      assert.equal(mc.beatAt(spec, from + dur - 1).local, dur - 1);
    }
  }
});

test('a rounded beat does not lend a reading window a frame from the next shot', () => {
  const spec = { ...good(), fps: 60 };
  const b = { id: 'proof', start: 0.625, duration: 1.625, kind: 'proof', copy: 'Ready' };
  const check = (end) => mc.checkFilm({ ...spec, beats: [{ ...b, copyWindow: [0, end] }] }, ['copy-length']);
  assert.deepEqual(check(97), []);
  assert.match(check(98)[0].message, /end <= 97/);
});

test('JSON beats must have a role with a defined score energy', () => {
  for (const kind of ['payoff', undefined]) {
    const s = good();
    s.beats[2].kind = kind;
    const issues = mc.checkFilm(s, ['spec-shape']);
    assert.equal(issues.length, 1);
    assert.equal(issues[0].level, 'error');
    assert.equal(issues[0].beat, 'reveal');
    assert.match(issues[0].message, /Unknown beat kind.*reveal.*proof/);
  }
});

test('a number on screen needs the run it came from, and a command or URL is not a number', () => {
  const s = good();
  s.beats[3].copy = 'Merged *41* lines.';
  const hit = mc.checkFilm(s).filter((f) => f.rule === 'number-source');
  assert.equal(hit.length, 1);
  assert.equal(hit[0].beat, 'proof');
  s.beats[3].source = 'node feature.mjs on notes/list.md';
  assert.ok(!rules(mc.checkFilm(s)).includes('number-source'));
  s.beats[1].copy = 'Open example.com/v2 now.';
  assert.ok(!rules(mc.checkFilm(s)).includes('number-source'));
});

test('a line said twice is flagged on its second beat, and the words read in order', () => {
  const s = good();
  s.beats[3].copy = 'Your *launch*, rendered!';
  const hit = mc.checkFilm(s).filter((f) => f.rule === 'said-once');
  assert.equal(hit.length, 1);
  assert.equal(hit[0].beat, 'proof');
  assert.deepEqual(mc.storyLine(good()), ['Your launch, rendered.', 'Six looks. One camera.', 'npx matchcut new']);
  assert.deepEqual(mc.storyLine({ ...good(), beats: [{ ...good().beats[1], copy: '*Use first* plans the week.' }] }), ['Use first plans the week.']);
});

test('an Instagram feed film can be landscape, square or portrait', () => {
  const s = { ...good(), platforms: ['instagram'] };
  assert.ok(!mc.checkFilm(s).some((f) => f.level === 'error'));
  assert.ok(mc.checkFilm({ ...s, format: 'vertical' }).some((f) => f.rule === 'platform-format'));
});

test('a film whose brand names no assets is still checked', () => {
  const s = { ...good(), brand: { name: 'Ferry', colors: { bg: '#f4efe6', ink: '#1b1b1f', primary: '#e4572e', accent: '#2e7d6b', danger: '#b3261e' }, fonts: { display: 'Georgia' } } };
  assert.ok(Array.isArray(mc.checkFilm(s)));
});
