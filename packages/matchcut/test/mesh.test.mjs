import test from 'node:test';
import assert from 'node:assert/strict';
import { mc } from './helpers.mjs';

const field = () => mc.createField(160, 90, { sampleW: 2, sampleH: 2 });
const cam = (z = -4) => mc.aim([0, 0, z], [0, 0, 0], { focal: mc.focalForMm(50, 90) });
const lit = (f) => f.lum.reduce((s, v) => s + (v > 0.001 ? 1 : 0), 0);
const bounds = (m) => {
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (let k = 0; k < m.positions.length; k += 1) {
    lo[k % 3] = Math.min(lo[k % 3], m.positions[k]);
    hi[k % 3] = Math.max(hi[k % 3], m.positions[k]);
  }
  return { lo, hi };
};
const square = () => ({ width: 8, height: 8, alpha: Float32Array.from({ length: 64 }, (_, i) => (i % 8 > 1 && i % 8 < 6 && i > 15 && i < 48 ? 1 : 0)) });

test('parseObj reads faces, fans polygons and ignores comments', () => {
  const m = mc.parseObj('# a quad\nv 0 0 0\nv 1 0 0\nv 1 1 0\nv 0 1 0\nf 1 2 3 4\n', { normalize: false });
  assert.equal(m.positions.length, 12);
  assert.equal(m.indices.length, 6);
});

test('parseStl reads ascii facets', () => {
  const src = 'solid t\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 1 0 0\nvertex 0 1 0\nendloop\nendfacet\nendsolid t\n';
  const m = mc.parseStl(src, { normalize: false });
  assert.equal(m.indices.length, 3);
});

test('parsePly reads an ascii mesh', () => {
  const src = 'ply\nformat ascii 1.0\nelement vertex 3\nproperty float x\nproperty float y\nproperty float z\nelement face 1\nproperty list uchar int vertex_indices\nend_header\n0 0 0\n1 0 0\n0 1 0\n3 0 1 2\n';
  const m = mc.parsePly(src, { normalize: false });
  assert.equal(m.positions.length, 9);
  assert.equal(m.indices.length, 3);
});

test('parseMesh picks the parser from the file name and refuses unknown ones', () => {
  assert.equal(mc.parseMesh('a.obj', 'v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n').indices.length, 3);
  assert.throws(() => mc.parseMesh('a.fbx', ''), /fbx|format|obj/i);
});

test('lathe turns a profile into a closed solid of the right height and radius', () => {
  const m = mc.lathe([[0.5, 0], [0.5, 2]], { segments: 24 });
  const { lo, hi } = bounds(m);
  assert.ok(Math.abs(hi[1] - 2) < 1e-6 && Math.abs(lo[1]) < 1e-6);
  assert.ok(Math.abs(hi[0] - 0.5) < 1e-6 && Math.abs(lo[0] + 0.5) < 0.01);
  assert.equal(m.positions.length / 3, 24 * 4);
});

test('boxMesh and sphereMesh have the sizes they were asked for', () => {
  const b = bounds(mc.boxMesh([2, 4, 6], [1, 0, 0]));
  assert.deepEqual(b.lo.map((v) => +v.toFixed(6)), [0, -2, -3]);
  assert.deepEqual(b.hi.map((v) => +v.toFixed(6)), [2, 2, 3]);
  const s = bounds(mc.sphereMesh(1.5));
  assert.ok(Math.abs(s.hi[1] - 1.5) < 1e-6 && Math.abs(s.lo[1] + 1.5) < 1e-6);
});

test('mergeMeshes keeps every part and offsets its indices', () => {
  const a = mc.boxMesh([1, 1, 1]);
  const m = mc.mergeMeshes([{ mesh: a }, { mesh: a, at: [5, 0, 0], scale: 2 }]);
  assert.equal(m.positions.length, a.positions.length * 2);
  assert.equal(Math.max(...m.indices), a.positions.length * 2 / 3 - 1);
  assert.ok(Math.abs(bounds(m).hi[0] - 6) < 1e-6);
});

test('relief raises a mask from a slab, and carve cuts it in', () => {
  const up = bounds(mc.relief(square(), { columns: 16, depth: 0.1, width: 2 }));
  const cut = bounds(mc.relief(square(), { columns: 16, depth: 0.1, width: 2, carve: true }));
  assert.ok(Math.abs(up.hi[0] - up.lo[0] - 2) < 0.2);
  assert.ok(up.lo[2] < -0.05);
  assert.ok(cut.hi[2] > 0.05);
});

test('cloudOf takes triples or a flat list, and refuses a broken one', () => {
  assert.equal(mc.cloudOf([[0, 0, 0], [1, 1, 1]]).count, 2);
  assert.equal(mc.cloudOf(new Float32Array(9)).count, 3);
  assert.throws(() => mc.cloudOf([1, 2]), /x, y, z/);
});

test('samplePoints puts every point on the surface and is repeatable', () => {
  const m = mc.sphereMesh(1, { segments: 24, rings: 12 });
  const a = mc.samplePoints(m, 300, 4);
  const b = mc.samplePoints(m, 300, 4);
  assert.deepEqual([...a.points], [...b.points]);
  for (let k = 0; k < a.count; k += 1) assert.ok(Math.abs(Math.hypot(a.points[k * 3], a.points[k * 3 + 1], a.points[k * 3 + 2]) - 1) < 0.05);
});

test('pairClouds matches every point once', () => {
  const a = mc.samplePoints(mc.boxMesh([1, 1, 1]), 200, 1);
  const b = mc.samplePoints(mc.sphereMesh(1), 200, 2);
  const pair = mc.pairClouds(a, b);
  assert.equal(new Set(pair).size, 200);
});

test('drawMesh fills the field with the nearest surface', () => {
  const f = field();
  mc.drawMesh(f, cam(), mc.boxMesh([1, 1, 1], [0, 0, 1]), { mat: mc.MAT.brand });
  mc.drawMesh(f, cam(), mc.boxMesh([1, 1, 1]), { mat: mc.MAT.accent });
  const mid = (f.rows >> 1) * f.cols + (f.cols >> 1);
  assert.equal(f.mat[mid], mc.MAT.accent);
  assert.ok(f.z[mid] < 4);
});

test('drawMesh clips away everything past the clip plane', () => {
  const whole = field();
  const half = field();
  mc.drawMesh(whole, cam(), mc.boxMesh([2, 2, 2]));
  mc.drawMesh(half, cam(), mc.boxMesh([2, 2, 2]), { clip: { normal: [1, 0, 0], offset: 0 } });
  assert.ok(lit(half) < lit(whole) * 0.7);
});

test('a sweep brightens only the band it crosses', () => {
  const plain = field();
  const swept = field();
  const m = mc.boxMesh([3, 2, 0.2]);
  mc.drawMesh(plain, cam(), m);
  mc.drawMesh(swept, cam(), m, { sweep: { axis: [1, 0, 0], at: 0, width: 0.3, gain: 1 } });
  const row = (plain.rows >> 1) * plain.cols;
  const mid = row + (plain.cols >> 1);
  assert.ok(swept.lum[mid] > plain.lum[mid]);
  const edge = row + Math.round(plain.cols * 0.2);
  assert.ok(Math.abs(swept.lum[edge] - plain.lum[edge]) < 1e-3);
});

test('an emissive cloud ignores the light, and maxRadius caps each point', () => {
  const pts = mc.cloudOf([[0, 0, 0]]);
  const shaded = field();
  const glow = field();
  mc.drawCloud(shaded, cam(), pts, { size: 0.5, light: { keyGain: 0, backGain: 0, ambient: 0, specular: 0 } });
  mc.drawCloud(glow, cam(), pts, { size: 0.5, emissive: true });
  assert.equal(Math.max(...shaded.lum), 0);
  assert.ok(Math.max(...glow.lum) > 0.5);
  const capped = field();
  mc.drawCloud(capped, cam(), pts, { size: 0.5, emissive: true, maxRadius: 1 });
  assert.ok(lit(capped) <= 9 && lit(capped) < lit(glow));
});

test('scatterCloud starts where the cloud is and moves it out', () => {
  const c = mc.samplePoints(mc.sphereMesh(1), 100, 3);
  assert.deepEqual([...mc.scatterCloud(c, 0)].map((v) => +v.toFixed(5)), [...c.points].map((v) => +v.toFixed(5)));
  const out = mc.scatterCloud(c, 1, { force: 2 });
  let moved = 0;
  for (let k = 0; k < c.count; k += 1) moved += Math.hypot(out[k * 3], out[k * 3 + 1], out[k * 3 + 2]) - Math.hypot(c.points[k * 3], c.points[k * 3 + 1], c.points[k * 3 + 2]);
  assert.ok(moved / c.count > 1);
});

test('morphCloud runs from the first cloud to the second', () => {
  const a = mc.samplePoints(mc.boxMesh([1, 1, 1]), 120, 1);
  const b = mc.samplePoints(mc.sphereMesh(2), 120, 2);
  const pair = mc.pairClouds(a, b);
  const end = mc.morphCloud(a, b, pair, 1);
  for (let k = 0; k < a.count; k += 1) assert.ok(Math.abs(Math.hypot(end[k * 3], end[k * 3 + 1], end[k * 3 + 2]) - 2) < 0.1);
});

test('posePoint rotates, scales and then moves a point', () => {
  const p = mc.posePoint({ at: [1, 0, 0], rotate: [0, 0, Math.PI / 2], scale: 2 }, [1, 0, 0]);
  assert.deepEqual(p.map((v) => +v.toFixed(6)), [1, 2, 0]);
});

test('a heightfield lifts a surface toward the camera and its peak faces it', () => {
  const dome = (u, v) => Math.max(0, 1 - u * u - v * v);
  const m = mc.heightfield(dome, { columns: 20, width: 2, height: 3, depth: 0.5 });
  const b = bounds(m);
  assert.ok(Math.abs(b.lo[0] + 1) < 1e-6 && Math.abs(b.hi[0] - 1) < 1e-6);
  assert.ok(Math.abs(b.lo[1] + 1.5) < 1e-6 && Math.abs(b.hi[1] - 1.5) < 1e-6);
  assert.ok(Math.abs(b.lo[2] + 0.5) < 0.02 && b.hi[2] <= 1e-6);
  let peak = 0;
  for (let k = 0; k < m.positions.length; k += 3) if (m.positions[k + 2] < m.positions[peak * 3 + 2]) peak = k / 3;
  assert.ok(m.normals[peak * 3 + 2] < -0.95, `peak normal z ${m.normals[peak * 3 + 2]}`);
});

test('transformMesh moves every vertex and recomputes the normals', () => {
  const flat = mc.heightfield(() => 0, { columns: 4, width: 2 });
  const wide = mc.transformMesh(flat, ([x, y, z]) => [x * 3, y, z]);
  assert.equal(bounds(wide).hi[0], 3);
  assert.equal(wide.indices.length, flat.indices.length);
  const turned = mc.transformMesh(flat, ([x, y, z]) => [x, z, -y]);
  assert.ok(Math.abs(Math.abs(turned.normals[1]) - 1) < 1e-6);
});

test('a heightfield floor drops the flat ground around a shape so only the shape is drawn', () => {
  const dome = (u, v) => Math.max(0, 1 - 4 * (u * u + v * v));
  const all = mc.heightfield(dome, { columns: 20 });
  const cut = mc.heightfield(dome, { columns: 20, floor: 0 });
  assert.equal(all.indices.length, 20 * 20 * 6);
  assert.ok(cut.indices.length > 0 && cut.indices.length < all.indices.length * 0.4, `${cut.indices.length}`);
});

test('sdfMesh turns a signed distance into a closed mesh on its surface, facing out', () => {
  const m = mc.sdfMesh(mc.sphere(0.5), { min: [-1, -1, -1], max: [1, 1, 1], resolution: 32 });
  const P = m.positions;
  const I = m.indices;
  let worst = 0;
  for (let i = 0; i < P.length; i += 3) worst = Math.max(worst, Math.abs(Math.hypot(P[i], P[i + 1], P[i + 2]) - 0.5));
  assert.ok(worst < 0.01);
  assert.equal(I.length / 3, 2 * (P.length / 3) - 4);
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3];
    const u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]];
    const v = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]];
    const n = mc.cross(u, v);
    assert.ok(n[0] * P[a] + n[1] * P[a + 1] + n[2] * P[a + 2] > 0);
  }
  for (let i = 0; i < P.length; i += 3) assert.ok(m.normals[i] * P[i] + m.normals[i + 1] * P[i + 1] + m.normals[i + 2] * P[i + 2] > 0.4);
});
