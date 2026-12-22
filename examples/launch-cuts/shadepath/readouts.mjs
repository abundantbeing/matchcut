import assert from 'node:assert/strict';
import { route, street, intersections, neighbors } from './town.mjs';
let checked = 0;
for (let minute = 480; minute <= 1020; minute += 5) {
  const snap = street(minute / 60);
  for (let dest = 0; dest < intersections.length; dest++) {
    if (dest === 10) continue;
    const shortest = route(snap, 'fast', dest);
    for (const mode of ['fast', 'shade']) {
      const walk = route(snap, mode, dest);
      assert(walk.length >= shortest.length);
      assert(walk.coverage >= 0 && walk.coverage <= 100 && walk.minutes > 0);
      assert.equal(walk.ids[0], 10);
      assert.equal(walk.ids.at(-1), dest);
      assert.equal(new Set(walk.ids).size, walk.ids.length);
      for (let i = 1; i < walk.ids.length; i++) assert(neighbors[walk.ids[i - 1]].includes(walk.ids[i]));
      checked++;
    }
  }
}
for (const [hour, mode, to, percent, mins] of [
  [9, 'fast', 14, 3, 8],
  [9, 'shade', 14, 72, 11],
  [16, 'shade', 14, 81, 8],
  [16, 'shade', 4, 84, 11],
]) {
  const actual = route(street(hour), mode, to);
  assert.deepEqual([actual.coverage, actual.minutes], [percent, mins]);
  console.log(
    hour + ':00',
    mode,
    to === 14 ? 'Main Quay' : 'North Pier',
    actual.minutes + ' min',
    actual.coverage + '% shade'
  );
}
console.log(checked + ' model states checked. Four film readouts verified.');
