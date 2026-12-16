import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mc } from './helpers.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const films = [path.join(root, 'starters', 'scene'), path.join(root, '..', '..', 'examples', 'launch-film')].filter((dir) => existsSync(path.join(dir, 'shots.mjs')));
const read = (dir, name) => JSON.parse(readFileSync(path.join(dir, name), 'utf8'));
const load = async (dir) => {
  const { createFilm } = await import(pathToFileURL(path.join(dir, 'shots.mjs')).href);
  return createFilm(read(dir, 'film.json'), read(dir, 'brand.json'));
};

test('starter copy windows keep the complete line on screen and stay clear of joins', async () => {
  const { spec, scene } = await load(path.join(root, 'starters', 'scene'));
  for (const beat of spec.beats.filter((b) => b.copy)) {
    assert.ok(beat.copyWindow, `${beat.id}: mark the clear frames`);
    const [from, to] = beat.copyWindow.map((local) => scene.starts[beat.id] + local);
    assert.ok(scene.windows.every((w) => w.to <= from || w.from >= to), `${beat.id}: a join crosses the copy window`);
    for (const frame of [from, to - 1]) {
      const field = mc.createField(scene.width, scene.height, { sampleW: 12, sampleH: 12 });
      scene.shotAt(frame).shot.draw(field, frame);
      assert.ok(field.labels.some((l) => l.text === beat.copy && l.alpha === 1), `${beat.id}: incomplete line at frame ${frame}`);
    }
  }
});

for (const dir of films) {
  const name = path.basename(dir);

  test(`${name}: the film spec passes every rule, motivated cuts included`, async () => {
    const { spec } = await load(dir);
    const errors = mc.checkFilm(spec).filter((f) => f.level === 'error');
    assert.deepEqual(errors, []);
    const joins = [...spec.beats].sort((a, b) => a.start - b.start).slice(0, -1);
    assert.ok(joins.every((b) => b.out && b.carries), 'every join names its transition and what it carries');
  });

  test(`${name}: every line of copy is set at headline size or larger`, async () => {
    const { spec, scene } = await load(dir);
    const min = mc.MIN_COPY_RATIO * scene.height - 0.5;
    for (const beat of spec.beats.filter((b) => b.copy)) {
      const frame = mc.toFrames(spec, beat.start + beat.duration) - 8;
      const f = mc.createField(scene.width, scene.height, { sampleW: 12, sampleH: 12 });
      scene.shotAt(frame).shot.draw(f, frame);
      const label = f.labels.find((l) => l.text.includes(beat.copy) || beat.copy.includes(l.text.replace(/^\$ /, '')) && l.text.length > 3);
      assert.ok(label, `${beat.id}: its copy "${beat.copy}" is not on screen near the end of the beat`);
      assert.ok(label.size >= min, `${beat.id}: "${beat.copy}" is ${label.size.toFixed(0)} px, under the ${min.toFixed(0)} px headline size (MIN_COPY_RATIO)`);
    }
  });

  test(`${name}: nothing but the corner chrome is set below body size, and no line runs off the frame`, async () => {
    const { spec, scene } = await load(dir);
    const body = mc.TYPE_RATIOS.body * scene.height - 0.5;
    for (const beat of spec.beats) {
      for (const at of [0.5, 0.95]) {
        const frame = Math.floor(mc.toFrames(spec, beat.start + beat.duration * at));
        const f = mc.createField(scene.width, scene.height, { sampleW: 12, sampleH: 12 });
        scene.shotAt(frame).shot.draw(f, frame);
        for (const l of f.labels) {
          if ((l.alpha <= 0.6 || l.mat === mc.MAT.grid) && l.size < body) continue;
          assert.ok(l.size >= body, `${beat.id} frame ${frame}: "${l.text}" is ${l.size.toFixed(0)} px, under body size; set it at body or larger, or make it corner chrome`);
          const width = l.text.length * l.size * (l.font === 'display' ? 0.56 : 0.61);
          const left = l.align === 'center' ? l.x - width / 2 : l.align === 'right' ? l.x - width : l.x;
          assert.ok(left >= 0 && left + width <= scene.width, `${beat.id} frame ${frame}: "${l.text}" runs off the frame`);
        }
      }
    }
  });

  test(`${name}: one edit plays the whole film with a transition at every join`, async () => {
    const { spec, scene } = await load(dir);
    assert.equal(scene.frames, mc.totalFrames(spec));
    const kinds = scene.windows.map((w) => w.transition.kind);
    const cuts = spec.beats.filter((b) => b.out === 'cut').length;
    assert.equal(kinds.length + cuts, spec.beats.length - 1);
  });
}
