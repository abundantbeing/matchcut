import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mc } from './helpers.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const films = [path.join(root, 'starters', 'scene'), path.join(root, '..', '..', 'examples', 'launch-film')].filter((dir) => existsSync(path.join(dir, 'shots.mjs')));
const read = (dir, name) => JSON.parse(readFileSync(path.join(dir, name), 'utf8'));

const sphereTop = (b, center, radius) => {
  const v = mc.sub(center, b.pos);
  const depth = mc.dot(v, b.forward);
  const rise = mc.dot(v, b.up);
  const angle = Math.atan2(rise, depth) + Math.asin(Math.min(1, radius / Math.hypot(depth, rise)));
  return b.cy - b.focal * Math.tan(angle);
};

for (const dir of films) {
  test(`${path.basename(dir)}: the name lands clear of the planet in the reveal`, async () => {
    const { createFilm } = await import(path.join(dir, 'shots.mjs'));
    const film = createFilm(read(dir, 'film.json'), read(dir, 'brand.json'));
    const { spec, scene, camera, layout, nameMask } = film;
    const reveal = spec.beats.find((b) => b.id === 'reveal');
    const points = mc.pointsFromMask(nameMask(), 2600, { width: layout.name.width, center: layout.name.center, depth: 0.25 });
    const start = mc.toFrames(spec, reveal.start);
    const end = start + mc.toFrames(spec, reveal.duration);
    const gap = scene.height * 0.03;
    for (let frame = start + 70; frame < end; frame += 5) {
      const b = mc.basis(camera(frame), scene.width, scene.height);
      const nameBottom = Math.max(...points.map((p) => mc.project(b, p)?.[1] ?? -Infinity));
      const planetTop = sphereTop(b, layout.planet.center, layout.planet.radius);
      assert.ok(planetTop - nameBottom > gap, `frame ${frame}: the planet's limb at y ${planetTop.toFixed(0)} runs into the name, whose bottom is at y ${nameBottom.toFixed(0)}`);
    }
  });
}
