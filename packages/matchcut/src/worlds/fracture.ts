import { basis, project, projectedSize, ray, type Basis, type Cam } from '../camera/camera.js';
import { blob, MAT, type Field } from '../field/field.js';
import { clamp01, ease, smoothstep } from '../math/ease.js';
import { fbm3, hash } from '../math/hash.js';
import { add, dot, normalize, rotate, scale, sub, unrotate, type V3 } from '../math/vec.js';

export type Cell = { id: number; f1: number; f2: number; site: V3 };

export const cell3 = (p: V3, seed = 0): Cell => {
  const bx = Math.floor(p[0]);
  const by = Math.floor(p[1]);
  const bz = Math.floor(p[2]);
  let f1 = Infinity;
  let f2 = Infinity;
  let id = 0;
  let site: V3 = p;
  for (let z = -1; z <= 1; z += 1) {
    for (let y = -1; y <= 1; y += 1) {
      for (let x = -1; x <= 1; x += 1) {
        const cx = bx + x;
        const cy = by + y;
        const cz = bz + z;
        const s: V3 = [cx + hash(cx, cy, cz * 31 + seed), cy + hash(cy, cz, cx * 17 + seed + 1), cz + hash(cz, cx, cy * 13 + seed + 2)];
        const d = Math.hypot(p[0] - s[0], p[1] - s[1], p[2] - s[2]);
        if (d < f1) {
          f2 = f1;
          f1 = d;
          id = (((cx * 73856093) ^ (cy * 19349663) ^ (cz * 83492791)) >>> 0) % 1000003;
          site = s;
        } else if (d < f2) {
          f2 = d;
        }
      }
    }
  }
  return { id, f1, f2, site };
};

export type RockOptions = {
  center?: V3;
  radius?: number;
  spin?: V3;
  sun?: V3;
  seed?: number;
  cracks?: number;
  crackScale?: number;
  craters?: number;
  gain?: number;
  heat?: number;
  rim?: number;
  mat?: number;
  hot?: number;
};

export const albedo = (n: V3, seed = 0, craters = 1): number => {
  let a = 0.72 + 0.28 * (fbm3(n[0] * 3 + 5, n[1] * 3, n[2] * 3, 4, seed) - 0.5) * 2;
  if (craters > 0) {
    const c = cell3(scale(n, 4.5), seed + 40);
    const r = 0.22 + 0.2 * hash(c.id, seed, 3);
    if (c.f1 < r) a *= 1 - 0.38 * craters * (1 - c.f1 / r);
    else if (c.f1 < r * 1.25) a *= 1 + 0.3 * craters;
  }
  return Math.max(0.05, a);
};

export const crackAt = (n: V3, seed: number, crackScale: number, amount: number): number => {
  if (amount <= 0) return 0;
  const c = cell3(scale(n, crackScale), seed);
  const edge = c.f2 - c.f1;
  const w = 0.015 + 0.16 * amount * amount;
  const fine = fbm3(n[0] * 18, n[1] * 18, n[2] * 18, 2, seed + 5);
  const reach = smoothstep(0, 0.35, amount + (fine - 0.5) * 0.5);
  return edge < w ? (1 - edge / w) * reach : 0;
};

export const rock = (f: Field, cam: Cam | Basis, opts: RockOptions = {}): void => {
  const b = 'forward' in cam ? cam : basis(cam, f.width, f.height);
  const c = opts.center ?? [0, 0, 0];
  const R = opts.radius ?? 1;
  const gain = opts.gain ?? 1;
  if (gain <= 0 || R <= 0) return;
  const spin = opts.spin ?? [0, 0, 0];
  const sun = normalize(opts.sun ?? [-0.75, 0.45, -0.5]);
  const seed = opts.seed ?? 11;
  const amount = clamp01(opts.cracks ?? 0);
  const crackScale = opts.crackScale ?? 2.6;
  const heat = opts.heat ?? 1.6;
  const centre = project(b, c);
  if (!centre) return;
  const pr = projectedSize(b, R, centre[2]);
  const x0 = Math.max(0, Math.floor((centre[0] - pr * 1.1) / f.sampleW));
  const x1 = Math.min(f.cols - 1, Math.ceil((centre[0] + pr * 1.1) / f.sampleW));
  const y0 = Math.max(0, Math.floor((centre[1] - pr * 1.1) / f.sampleH));
  const y1 = Math.min(f.rows - 1, Math.ceil((centre[1] + pr * 1.1) / f.sampleH));
  const oc = sub(b.pos, c);
  for (let row = y0; row <= y1; row += 1) {
    for (let col = x0; col <= x1; col += 1) {
      const i = row * f.cols + col;
      const rd = ray(b, (col + 0.5) * f.sampleW, (row + 0.5) * f.sampleH);
      const bb = dot(oc, rd);
      const disc = bb * bb - (dot(oc, oc) - R * R);
      if (disc < 0) continue;
      const t = -bb - Math.sqrt(disc);
      if (t <= 0) continue;
      const depth = t * dot(rd, b.forward);
      if (depth >= f.z[i]) continue;
      const n = normalize(add(oc, scale(rd, t)));
      const local = unrotate(n, spin);
      const day = Math.max(0, dot(n, sun));
      const rim = (1 - Math.max(0, -dot(n, rd))) ** 3 * (opts.rim ?? 0.35);
      let lum = (0.05 + day * 0.95) * albedo(local, seed, opts.craters ?? 1) + rim;
      let mat = opts.mat ?? (day > 0.06 ? MAT.ink : MAT.deep);
      const cr = crackAt(local, seed, crackScale, amount);
      if (cr > 0) {
        const glow = cr * heat * (0.4 + amount);
        if (glow > lum * 0.6) mat = cr > 0.75 ? MAT.ink : (opts.hot ?? MAT.danger);
        lum = Math.max(lum * (1 - cr * 0.7), glow);
      }
      f.lum[i] = lum * gain;
      f.mat[i] = mat;
      f.z[i] = depth;
    }
  }
};

export type Fragments = { points: V3[]; normals: V3[]; chunk: Int32Array; edge: Float32Array; centers: V3[]; seeds: number[]; center: V3; radius: number };

export const fragments = (count: number, opts: { center?: V3; radius?: number; seed?: number; crackScale?: number; depth?: number } = {}): Fragments => {
  const center = opts.center ?? [0, 0, 0];
  const R = opts.radius ?? 1;
  const seed = opts.seed ?? 11;
  const cs = opts.crackScale ?? 2.6;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const points: V3[] = [];
  const normals: V3[] = [];
  const ids: number[] = [];
  const edges: number[] = [];
  for (let k = 0; k < count; k += 1) {
    const y = 1 - ((k + 0.5) / count) * 2;
    const r = Math.sqrt(1 - y * y);
    const n: V3 = [r * Math.cos(golden * k), y, r * Math.sin(golden * k)];
    const inner = 1 - (opts.depth ?? 0) * hash(k, seed, 77);
    points.push(add(center, scale(n, R * inner)));
    normals.push(n);
    const c = cell3(scale(n, cs), seed);
    ids.push(c.id);
    edges.push(c.f2 - c.f1);
  }
  const index = new Map<number, number>();
  const chunk = new Int32Array(count);
  const sums: number[][] = [];
  ids.forEach((id, k) => {
    let j = index.get(id);
    if (j === undefined) {
      j = index.size;
      index.set(id, j);
      sums.push([0, 0, 0, 0]);
    }
    chunk[k] = j;
    sums[j][0] += points[k][0];
    sums[j][1] += points[k][1];
    sums[j][2] += points[k][2];
    sums[j][3] += 1;
  });
  const centers = sums.map((s) => [s[0] / s[3], s[1] / s[3], s[2] / s[3]] as V3);
  return { points, normals, chunk, edge: Float32Array.from(edges), centers, seeds: [...index.keys()], center, radius: R };
};

export type DebrisOptions = {
  progress: number;
  force?: number;
  spin?: number;
  gravity?: V3;
  sun?: V3;
  gain?: number;
  size?: number;
  seed?: number;
  heat?: number;
  hot?: number;
  rotation?: V3;
  craters?: number;
  albedoSeed?: number;
};

const disc = (f: Field, x: number, y: number, z: number, r: number, lum: number, mat: number): void => {
  const rr = Math.max(r, Math.min(f.sampleW, f.sampleH) * 0.55);
  const c0 = Math.max(0, Math.floor((x - rr) / f.sampleW));
  const c1 = Math.min(f.cols - 1, Math.floor((x + rr) / f.sampleW));
  const r0 = Math.max(0, Math.floor((y - rr) / f.sampleH));
  const r1 = Math.min(f.rows - 1, Math.floor((y + rr) / f.sampleH));
  for (let row = r0; row <= r1; row += 1) {
    for (let col = c0; col <= c1; col += 1) {
      const dx = (col + 0.5) * f.sampleW - x;
      const dy = (row + 0.5) * f.sampleH - y;
      if (dx * dx + dy * dy > rr * rr) continue;
      const i = row * f.cols + col;
      if (z >= f.z[i]) continue;
      f.z[i] = z;
      f.lum[i] = lum;
      f.mat[i] = mat;
    }
  }
};

export const debris = (f: Field, cam: Cam | Basis, fr: Fragments, opts: DebrisOptions): void => {
  const b = 'forward' in cam ? cam : basis(cam, f.width, f.height);
  const t = Math.max(0, opts.progress);
  const gain = opts.gain ?? 1;
  if (gain <= 0) return;
  const seed = opts.seed ?? 5;
  const force = opts.force ?? 1.6;
  const spinAmt = opts.spin ?? 2.2;
  const g = opts.gravity ?? [0, 0, 0];
  const sun = normalize(opts.sun ?? [-0.75, 0.45, -0.5]);
  const heat = opts.heat ?? 1.4;
  const rotation = opts.rotation ?? [0, 0, 0];
  const fly = ease.out(clamp01(t)) * 0.8 + t * 0.2;
  const size = opts.size ?? (fr.radius * 2.6) / Math.sqrt(fr.points.length);
  const motion = fr.centers.map((cc, j) => {
    const out = normalize(sub(cc, fr.center));
    const h = hash(j, seed, 1);
    const jitter: V3 = [hash(j, seed, 2) - 0.5, hash(j, seed, 3) - 0.5, hash(j, seed, 4) - 0.5];
    const dir = normalize(add(out, scale(jitter, 0.7)));
    const shift = add(scale(dir, force * fly * (0.45 + h)), scale(g, t * t));
    const axis: V3 = [(hash(j, seed, 5) - 0.5) * spinAmt * t * 3, (hash(j, seed, 6) - 0.5) * spinAmt * t * 3, (hash(j, seed, 7) - 0.5) * spinAmt * t * 3];
    return { cc, shift, axis };
  });
  for (let k = 0; k < fr.points.length; k += 1) {
    const m = motion[fr.chunk[k]];
    const rel = sub(fr.points[k], m.cc);
    const p = add(add(fr.center, rotate(add(sub(m.cc, fr.center), rotate(rel, m.axis)), rotation)), m.shift);
    const n = rotate(rotate(fr.normals[k], m.axis), rotation);
    const s = project(b, p);
    if (!s) continue;
    const day = Math.max(0, dot(n, sun));
    let lum = (0.05 + day * 0.95) * albedo(fr.normals[k], opts.albedoSeed ?? 11, opts.craters ?? 1);
    let mat: number = day > 0.06 ? MAT.ink : MAT.deep;
    const edge = fr.edge[k];
    const molten = (1 - smoothstep(0.02, 0.08, edge)) * heat * Math.max(0, 1 - t * 1.1);
    if (molten > lum) {
      lum = molten;
      mat = opts.hot ?? MAT.danger;
    }
    disc(f, s[0], s[1], s[2], projectedSize(b, size, s[2]), lum * gain, mat);
  }
};

export type RingOptions = { center?: V3; radius: number; tilt?: V3; gain?: number; mat?: number; width?: number; count?: number; seed?: number; ragged?: number };

export const shockRing = (f: Field, cam: Cam | Basis, opts: RingOptions): void => {
  const b = 'forward' in cam ? cam : basis(cam, f.width, f.height);
  const gain = opts.gain ?? 1;
  if (gain <= 0 || opts.radius <= 0) return;
  const c = opts.center ?? [0, 0, 0];
  const tilt = opts.tilt ?? [0.25, 0, 0.1];
  const n = opts.count ?? 900;
  const seed = opts.seed ?? 3;
  const width = opts.width ?? opts.radius * 0.04;
  for (let k = 0; k < n; k += 1) {
    const a = (k / n) * Math.PI * 2;
    const rag = 1 + (hash(k, seed, 1) - 0.5) * (opts.ragged ?? 0.12);
    const local: V3 = [Math.cos(a) * opts.radius * rag, (hash(k, seed, 2) - 0.5) * width, Math.sin(a) * opts.radius * rag];
    const p = add(c, rotate(local, tilt));
    const s = project(b, p);
    if (!s) continue;
    blob(f, s[0], s[1], Math.max(1.2, projectedSize(b, width * (0.6 + hash(k, seed, 3)), s[2])), gain * (0.35 + 0.65 * hash(k, seed, 4)), opts.mat ?? MAT.accent);
  }
};

export const flare = (f: Field, cam: Cam | Basis, at: V3, radius: number, gain = 1, mat: number = MAT.ink): void => {
  const b = 'forward' in cam ? cam : basis(cam, f.width, f.height);
  if (gain <= 0) return;
  const s = project(b, at);
  if (!s) return;
  const r = projectedSize(b, radius, s[2]);
  const screen = Math.min(f.width, f.height);
  blob(f, s[0], s[1], Math.min(r, screen * 0.45), gain, mat);
  blob(f, s[0], s[1], Math.min(r * 2.6, screen * 0.6), gain * 0.3, MAT.accent);
  blob(f, s[0], s[1], Math.min(r * 6, screen * 0.75), gain * 0.08, MAT.brand);
};
