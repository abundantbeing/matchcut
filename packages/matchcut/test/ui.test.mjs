import test from 'node:test';
import assert from 'node:assert/strict';
import { mc } from './helpers.mjs';

const field = () => mc.createField(1920, 1080, { sampleW: 8, sampleH: 8 });

test('the type scale grows with the frame and copy starts at headline size', () => {
  const s = mc.typeScale(1080);
  assert.ok(s.display > s.title && s.title > s.head && s.head > s.body && s.body > s.small && s.small > s.micro);
  assert.equal(mc.typeScale(2160).head, Math.round(2160 * mc.MIN_COPY_RATIO));
  assert.equal(mc.MIN_COPY_RATIO, mc.TYPE_RATIOS.head);
});

test('text sets headline roles in the display font and the rest in mono', () => {
  const f = field();
  mc.text(f, 0, 0, 'Big', { role: 'title' });
  mc.text(f, 0, 0, 'small', { role: 'small' });
  assert.deepEqual(f.labels.map((l) => [l.font, l.weight]), [['display', 700], ['mono', 400]]);
  assert.equal(f.labels[0].size, mc.typeScale(1080).title);
});

test('a terminal types each line in time and reports where the cursor is', () => {
  const lines = [{ text: 'npx matchcut new', prompt: true }, { text: 'created film.json' }];
  const at = (frame) => {
    const f = field();
    return { state: mc.terminal(f, 100, 200, lines, { frame, start: 0, cps: 30, fps: 30 }), labels: f.labels.map((l) => l.text) };
  };
  assert.deepEqual(at(-1).labels, []);
  assert.equal(at(5).labels[0], '$ npx m');
  assert.equal(at(5).state.done, false);
  const end = at(60);
  assert.deepEqual(end.labels, ['$ npx matchcut new', 'created film.json']);
  assert.equal(end.state.done, true);
  assert.ok(at(5).state.cursor[0] > 100);
});

test('a checklist passes one item at a time', () => {
  const items = ['cover', 'flashing', 'loudness'].map((name) => ({ name }));
  const passed = (frame) => mc.checklist(field(), 0, 0, items, { frame, start: 0, every: 6 });
  assert.equal(passed(-1), 0);
  assert.equal(passed(6), 1);
  assert.equal(passed(40), 3);
});

test('a timecode and a counter read as a viewer expects', () => {
  assert.equal(mc.timecode(95, 30), '00:03:05');
  assert.equal(mc.counter(0, 100, 0), '0');
  assert.equal(mc.counter(0, 100, 1), '100');
});
