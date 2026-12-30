import test from 'node:test';
import assert from 'node:assert/strict';
import { mc } from './helpers.mjs';

const concept = (extra = {}) => ({
  title: 'Moon',
  claim: 'Nothing stays whole',
  prompt: 'a moon exploding',
  look: 'smooth',
  beats: [
    { id: 'still', action: 'calm', idea: 'the moon hangs in the dark', subject: 'moon' },
    { id: 'crack', action: 'tension', idea: 'light leaks through cracks', subject: 'moon' },
    { id: 'blast', action: 'impact', idea: 'it bursts', subject: 'debris' },
    { id: 'ride', action: 'travel', idea: 'we fly through the fragments', subject: 'debris' },
    { id: 'ring', action: 'release', idea: 'a ring of light spreads', subject: 'debris' },
    { id: 'line', action: 'lockup', idea: 'the line lands', copy: 'Nothing stays whole' },
  ],
  ...extra,
});

const plan = (d) => d.joins.map((j) => j.kind).join(' ');

test('the director gives the same plan for the same seed and prompt', () => {
  assert.equal(plan(mc.direct(concept({ seed: 7 }))), plan(mc.direct(concept({ seed: 7 }))));
});

test('different seeds give different films', () => {
  const plans = new Set(Array.from({ length: 12 }, (_, s) => plan(mc.direct(concept({ seed: s + 1 })))));
  assert.ok(plans.size >= 8, `only ${plans.size} distinct plans across 12 seeds`);
});

test('the prompt is mixed into the seed so two films on one seed differ', () => {
  const plans = Array.from({ length: 8 }, (_, s) => [plan(mc.direct(concept({ seed: s }))), plan(mc.direct(concept({ seed: s, prompt: 'a city grows from a seed' })))]);
  assert.ok(plans.filter(([a, b]) => a !== b).length >= 6);
  assert.notEqual(mc.textSeed('a moon exploding'), mc.textSeed('a city grows from a seed'));
});

test('no join repeats the one right before it', () => {
  for (let s = 0; s < 40; s += 1) {
    const kinds = mc.direct(concept({ seed: s })).joins.map((j) => j.kind);
    kinds.slice(1).forEach((k, i) => assert.notEqual(k, kinds[i], `seed ${s}: ${kinds.join(' ')}`));
  }
});

test('avoided kinds never appear and shape needs masks', () => {
  for (let s = 0; s < 40; s += 1) {
    const kinds = mc.direct(concept({ seed: s, avoid: ['burn', 'warp'] })).joins.map((j) => j.kind);
    assert.ok(!kinds.includes('burn') && !kinds.includes('warp') && !kinds.includes('shape'), kinds.join(' '));
  }
});

test('a pinned join is kept', () => {
  const c = concept({ seed: 3 });
  c.beats[2].out = 'shockwave';
  assert.equal(mc.direct(c).joins[2].kind, 'shockwave');
});

test('two shots of one subject never join through a reveal that needs a new picture', () => {
  for (const kind of ['iris', 'dissolve', 'glyph', 'shape']) assert.equal(mc.joinOptions('calm', 'tension', 'smooth', [], true)[kind] ?? 0, 0, kind);
  assert.ok(mc.joinOptions('calm', 'tension', 'smooth', [], true).match >= 0.6);
});

test('beats fill the asked duration and copy gets time to read', () => {
  const d = mc.direct(concept({ seed: 5, duration: 10 }));
  const end = d.spec.beats.at(-1).start + d.spec.beats.at(-1).duration;
  assert.ok(Math.abs(end - 10) < 0.25, `ends at ${end}`);
  assert.ok(d.spec.beats.at(-1).duration >= 3 / 3 + 0.6 - 0.05);
});

test('joinPlan hands every join to the edit', () => {
  const d = mc.direct(concept({ seed: 2 }));
  const p = mc.joinPlan(d);
  assert.deepEqual(Object.keys(p), d.joins.map((j) => j.from));
  for (const j of d.joins) assert.equal(p[j.from].kind, j.kind);
});

test('an unknown action is refused with the actions it accepts', () => {
  const c = concept();
  c.beats[0].action = 'explode';
  assert.throws(() => mc.direct(c), /Use one of calm/);
});

test('every card has a unique id and names only real joins and camera moves', () => {
  const ids = mc.CARDS.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const c of mc.CARDS) {
    assert.ok(c.name && c.ask.endsWith('.'), c.id);
    for (const j of c.joins ?? []) assert.ok(mc.TRANSITION_KINDS.includes(j), `${c.id}: ${j}`);
    for (const m of c.moves ?? []) assert.ok(mc.MOVE_NAMES.includes(m), `${c.id}: ${m}`);
  }
});

test('a pinned card is the one the director draws', () => {
  const d = mc.direct({ ...concept(), seed: 5, cards: ['evidence-draws'] });
  assert.deepEqual(d.cards.map((c) => c.id), ['evidence-draws']);
});

test('a beat keeps the source of its number through the director', () => {
  const c = concept();
  c.beats[5] = { ...c.beats[5], copy: '*3* moons left', source: 'the count in moons.json' };
  const beat = mc.direct(c).spec.beats.find((b) => b.id === 'line');
  assert.equal(beat.source, 'the count in moons.json');
});
