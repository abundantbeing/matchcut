import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mc } from './helpers.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const films = [path.join(root, 'starters', 'scene'), path.join(root, '..', '..', 'examples', 'launch-film')].filter((dir) => existsSync(path.join(dir, 'shots.mjs')));
const read = (dir, name) => JSON.parse(readFileSync(path.join(dir, name), 'utf8'));
const load = async (dir) => {
  const { createFilm } = await import(path.join(dir, 'shots.mjs'));
  return createFilm(read(dir, 'film.json'), read(dir, 'brand.json'));
};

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

  test(`${name}: one edit plays the whole film with a transition at every join`, async () => {
    const { spec, scene } = await load(dir);
    assert.equal(scene.frames, mc.totalFrames(spec));
    const kinds = scene.windows.map((w) => w.transition.kind);
    const cuts = spec.beats.filter((b) => b.out === 'cut').length;
    assert.equal(kinds.length + cuts, spec.beats.length - 1);
  });
}
