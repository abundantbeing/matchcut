import test from 'node:test';
import assert from 'node:assert/strict';
import { mc } from './helpers.mjs';

const W = 480;
const H = 270;
const field = () => mc.createField(W, H, { sampleW: 4, sampleH: 4 });
const lit = (f) => f.lum.reduce((n, v) => n + (v > 0.05 ? 1 : 0), 0) / f.lum.length;
const cam = mc.basis(mc.aim([0, 2, -8], [0, 0, 0]), W, H);

test('procedural land covers the fraction asked for', () => {
  for (const fraction of [0.2, 0.3, 0.5]) {
    const land = mc.proceduralLand(7, fraction);
    let hits = 0;
    const n = 6000;
    for (let k = 0; k < n; k += 1) {
      const u = mc.hash(k, 1) * 2 - 1;
      const a = mc.hash(k, 2) * Math.PI * 2;
      const r = Math.sqrt(1 - u * u);
      hits += land(0, 0, [r * Math.cos(a), u, r * Math.sin(a)]);
    }
    assert.ok(Math.abs(hits / n - fraction) < 0.04, `${fraction}: ${hits / n}`);
  }
});

test('each world lights part of the frame and leaves the rest dark', () => {
  const runs = {
    stars: (f) => mc.stars(f, cam, 0, { count: 3000 }),
    grid: (f) => mc.floorGrid(f, cam),
    tunnel: (f) => mc.tunnel(f, { travel: 0.3 }),
    planet: (f) => mc.planet(f, cam, { radius: 2 }),
    city: (f) => mc.city(f, mc.basis(mc.aim([0, 9, -22], [0, 0, 0]), W, H), { size: 30 }),
    swarm: (f) => mc.swarm(f, cam, mc.pair(mc.scatterPoints(400, 6), mc.scatterPoints(400, 1)), { progress: 0.5, mode: 'blob' }),
    shards: (f) => mc.shards(f, cam, mc.scatterPoints(300, 1), { progress: 0.3 }),
  };
  for (const [name, run] of Object.entries(runs)) {
    const f = field();
    run(f);
    const share = lit(f);
    assert.ok(share > 0.002 && share < 0.9, `${name} lit ${share}`);
    assert.ok(f.lum.every(Number.isFinite), `${name} wrote a non-finite value`);
  }
});

test('a world with zero gain draws nothing', () => {
  const f = field();
  mc.stars(f, cam, 0, { gain: 0 });
  mc.floorGrid(f, cam, { gain: 0 });
  mc.planet(f, cam, { gain: 0 });
  mc.city(f, cam, { gain: 0 });
  assert.equal(lit(f), 0);
});

test('nearer geometry hides farther geometry', () => {
  const f = field();
  mc.march(f, cam, mc.scene([{ sdf: mc.sphere(1), mat: mc.MAT.accent }]));
  mc.planet(f, cam, { center: [0, 0, 6], radius: 3 });
  const centre = mc.indexAt(f, W / 2, H / 2 + 20);
  assert.equal(f.mat[centre], mc.MAT.accent);
});

test('swarm particles arrive at their targets', () => {
  const to = [[0, 0, 0]];
  const f = field();
  mc.swarm(f, cam, mc.pair([[5, 5, 5]], to, { spread: 0 }), { progress: 1, curl: 0 });
  const p = mc.project(cam, [0, 0, 0]);
  assert.ok(f.lum[mc.indexAt(f, p[0], p[1])] > 0);
});

test('fragments cover the sphere they break from', () => {
  const fr = mc.fragments(3000, { radius: 2, seed: 4 });
  assert.equal(fr.points.length, 3000);
  for (const p of fr.points.slice(0, 200)) assert.ok(Math.abs(Math.hypot(...p) - 2) < 0.4);
  assert.ok(new Set(fr.chunk).size > 8);
});

test('debris flies outward as the blast plays', () => {
  const fr = mc.fragments(3000, { radius: 1, seed: 4 });
  const spread = (progress) => {
    const f = field();
    mc.debris(f, cam, fr, { progress });
    let n = 0;
    let far = 0;
    for (let row = 0; row < f.rows; row += 1)
      for (let col = 0; col < f.cols; col += 1) {
        if (f.lum[row * f.cols + col] <= 0.05) continue;
        n += 1;
        far += Math.hypot(col - f.cols / 2, row - f.rows / 2);
      }
    return far / Math.max(1, n);
  };
  assert.ok(spread(1) > spread(0) * 1.5);
});

test('rock lights the frame and its cracks glow as they open', () => {
  const shot = (cracks) => {
    const f = field();
    mc.rock(f, cam, { radius: 1.5, cracks, heat: 1.5 });
    return f;
  };
  assert.ok(lit(shot(0)) > 0.05);
  const hot = (f) => f.mat.reduce((n, m) => n + (m === mc.MAT.danger || m === mc.MAT.accent ? 1 : 0), 0);
  assert.ok(hot(shot(0.8)) > hot(shot(0)));
});

test('a flare never fills more than the frame with light', () => {
  const near = mc.basis(mc.aim([0, 0, -0.6], [0, 0, 0]), W, H);
  const f = field();
  mc.flare(f, near, [0, 0, 0], 5, 3);
  assert.ok(lit(f) < 0.9, `lit ${lit(f)}`);
});

test('ellipsoid is zero on its axes and negative inside', () => {
  const e = mc.ellipsoid([0.3, 0.2, 0.1]);
  assert.ok(Math.abs(e([0.3, 0, 0])) < 1e-9);
  assert.ok(Math.abs(e([0, 0.2, 0])) < 1e-9);
  assert.ok(e([0, 0, 0]) < 0);
  assert.ok(e([0, 0, 0.2]) > 0);
});

test('smoothSubtract hollows one shape out of another', () => {
  const s = mc.smoothSubtract(mc.sphere(0.5), mc.sphere(0.3), 0.05);
  assert.ok(s([0, 0, 0]) > 0);
  assert.ok(s([0.45, 0, 0]) < 0);
  assert.ok(s([0.6, 0, 0]) > 0);
});
