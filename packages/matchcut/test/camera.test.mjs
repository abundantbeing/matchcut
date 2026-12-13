import test from 'node:test';
import assert from 'node:assert/strict';
import { mc } from './helpers.mjs';

test('a point straight ahead projects to the frame centre', () => {
  const cam = mc.aim([1, 2, -5], [1, 2, 5]);
  const p = mc.project(mc.basis(cam, 1920, 1080), [1, 2, 5]);
  assert.ok(Math.abs(p[0] - 960) < 1e-6 && Math.abs(p[1] - 540) < 1e-6);
  assert.ok(Math.abs(p[2] - 10) < 1e-9);
});

test('aim looks at its target from any side', () => {
  for (const pos of [[3, 4, -2], [-6, 1, 6], [0, -3, 9]]) {
    const b = mc.basis(mc.aim(pos, [0, 0, 0]), 1280, 720);
    const p = mc.project(b, [0, 0, 0]);
    assert.ok(Math.abs(p[0] - 640) < 1e-6 && Math.abs(p[1] - 360) < 1e-6, String(pos));
  }
});

test('up on screen is up in the world', () => {
  const b = mc.basis(mc.aim([0, 0, -5], [0, 0, 0]), 1920, 1080);
  assert.ok(mc.project(b, [0, 1, 0])[1] < 540);
  assert.ok(mc.project(b, [1, 0, 0])[0] > 960);
});

test('points behind the camera do not project', () => {
  const b = mc.basis(mc.aim([0, 0, 0], [0, 0, 1]));
  assert.equal(mc.project(b, [0, 0, -1]), null);
});

test('basis vectors are orthonormal with roll', () => {
  const b = mc.basis({ pos: [0, 0, 0], yaw: 0.7, pitch: -0.3, roll: 0.4 });
  const d = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2];
  for (const v of [b.forward, b.right, b.up]) assert.ok(Math.abs(d(v, v) - 1) < 1e-9);
  assert.ok(Math.abs(d(b.forward, b.right)) < 1e-9);
  assert.ok(Math.abs(d(b.forward, b.up)) < 1e-9);
  assert.ok(Math.abs(d(b.right, b.up)) < 1e-9);
});

test('a ray through a projected point passes through it', () => {
  const b = mc.basis(mc.aim([2, 3, -7], [0, 0, 0]), 1920, 1080);
  const target = [0.5, -0.2, 1.3];
  const p = mc.project(b, target);
  const r = mc.ray(b, p[0], p[1]);
  const toward = mc.normalize(mc.sub(target, b.pos));
  for (let k = 0; k < 3; k += 1) assert.ok(Math.abs(r[k] - toward[k]) < 1e-9);
});

test('camera moves stay finite across their range', () => {
  const start = mc.aim([0, 0, -8], [0, 0, 0]);
  const moves = [
    mc.dolly({ from: start, to: mc.aim([0, 1, -3], [0, 0, 0]), start: 0, duration: 60 }),
    mc.orbitAround({ target: [0, 0, 0], start: 0, speed: 0.01, radius: [8, 5] }),
    mc.fall({ target: [0, 0, 0], start: 0, duration: 60, high: 20, low: 2 }),
    mc.rushThrough({ from: mc.hold(start), start: 30 }),
    mc.sequence([{ from: 0, move: mc.hold(start) }, { from: 40, move: mc.push({ cam: start, start: 40, duration: 30, distance: 3 }), blend: 12 }]),
  ];
  for (const move of moves)
    for (let f = -10; f < 120; f += 7) {
      const c = move(f);
      assert.ok([...c.pos, c.yaw, c.pitch].every(Number.isFinite));
    }
});

const PASSES = ['rush-through'];

test('every named move stays finite and keeps its target in front', () => {
  for (const name of mc.MOVE_NAMES) {
    for (const seed of [1, 2, 3]) {
      const move = mc.shotMove(name, { target: [0, 0, 0], distance: 6, frames: 60, seed, screen: 1080 });
      for (const frame of [0, 15, 30, 59]) {
        const c = move(frame);
        for (const v of Object.values(c).flat().filter((v) => typeof v === 'number')) assert.ok(Number.isFinite(v), `${name} ${seed} ${frame}`);
        if (PASSES.includes(name)) continue;
        const p = mc.project(mc.basis(c, 1920, 1080), [0, 0, 0]);
        assert.ok(p && p[2] > 0, `${name} seed ${seed} frame ${frame} lost the target behind the camera`);
      }
    }
  }
});

test('onScreen reports where a subject sits and how big it reads', () => {
  const c = mc.aim([0, 0, -10], [0, 0, 0]);
  const [x, y, size] = mc.onScreen(c, [0, 0, 0], 1, 1920, 1080);
  assert.ok(Math.abs(x - 0.5) < 1e-6 && Math.abs(y - 0.5) < 1e-6);
  const [, , closer] = mc.onScreen(mc.aim([0, 0, -5], [0, 0, 0]), [0, 0, 0], 1, 1920, 1080);
  assert.ok(closer > size * 1.8);
});
