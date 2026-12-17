import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mc } from './helpers.mjs';

const examples = [['tern', 1350], ['shadepath', 1440], ['rillo', 1536], ['peel-press', 1664], ['splitline', 1500], ['stillwater', 1440], ['rota', 1440]];

for (const [name, frames] of examples) {
  test(name + ' holds every shot from the first cue through the last local frame', () => {
    const file = new URL('../../../examples/launch-cuts/' + name + '/film.json', import.meta.url);
    const film = JSON.parse(readFileSync(file, 'utf8'));
    assert.deepEqual(mc.checkFilm(film).filter((f) => f.level === 'error'), []);
    const cues = mc.cuesFromFilm(film);
    assert.equal(cues.total, frames);
    let next = 0;
    for (const { id } of film.beats) {
      const { from, dur } = cues.acts[id];
      assert.equal(from, next);
      const first = mc.beatAt(film, from);
      const last = mc.beatAt(film, from + dur - 1);
      assert.deepEqual([first.beat.id, first.local, first.frames], [id, 0, dur]);
      assert.deepEqual([last.beat.id, last.local], [id, dur - 1]);
      next += dur;
    }
    assert.equal(next, frames);
  });
}
