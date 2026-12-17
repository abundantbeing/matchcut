import { basis, project, projectedSize, type Basis, type Cam } from '../camera/camera.js';
import { blob, MAT, splat, type Field, type Mask } from '../field/field.js';
import { clamp01, ease, mix } from '../math/ease.js';
import { hash, noise3 } from '../math/hash.js';
import { mixV, type V3 } from '../math/vec.js';

export type Particle = { from: V3; to: V3; delay: number; mat: number; size: number };

export const pointsFromMask = (m: Mask, count: number, opts: { width?: number; center?: V3; depth?: number; seed?: number; threshold?: number } = {}): V3[] => {
  const w = opts.width ?? 4;
  const h = (w * m.height) / m.width;
  const c = opts.center ?? [0, 0, 0];
  const seed = opts.seed ?? 5;
  const thr = opts.threshold ?? 0.5;
  const out: V3[] = [];
  let tries = 0;
  while (out.length < count && tries < count * 60) {
    const u = hash(tries, seed, 1);
    const v = hash(tries, seed, 2);
    tries += 1;
    const x = Math.floor(u * m.width);
    const y = Math.floor(v * m.height);
    if (m.alpha[y * m.width + x] < thr) continue;
    out.push([c[0] + (u - 0.5) * w, c[1] - (v - 0.5) * h, c[2] + (hash(tries, seed, 3) - 0.5) * (opts.depth ?? 0)]);
  }
  return out;
};

export const scatterPoints = (count: number, radius: number, center: V3 = [0, 0, 0], seed = 9): V3[] =>
  Array.from({ length: count }, (_, k) => {
    const u = hash(k, seed, 1) * 2 - 1;
    const a = hash(k, seed, 2) * Math.PI * 2;
    const r = radius * Math.cbrt(hash(k, seed, 3));
    const s = Math.sqrt(1 - u * u);
    return [center[0] + r * s * Math.cos(a), center[1] + r * u, center[2] + r * s * Math.sin(a)] as V3;
  });

export const pair = (from: readonly V3[], to: readonly V3[], opts: { spread?: number; seed?: number; mat?: number; size?: number } = {}): Particle[] => {
  const n = Math.max(from.length, to.length);
  const seed = opts.seed ?? 2;
  return Array.from({ length: n }, (_, k) => ({
    from: from[k % from.length],
    to: to[k % to.length],
    delay: hash(k, seed, 7) * (opts.spread ?? 0.35),
    mat: opts.mat ?? MAT.brand,
    size: opts.size ?? 1,
  }));
};

export type SwarmOptions = { progress: number; frame?: number; curl?: number; gain?: number; trail?: number; mode?: 'splat' | 'blob' };

export const swarm = (f: Field, cam: Cam | Basis, particles: readonly Particle[], opts: SwarmOptions): void => {
  const b = 'forward' in cam ? cam : basis(cam, f.width, f.height);
  const gain = opts.gain ?? 1;
  const curl = opts.curl ?? 0.6;
  const frame = opts.frame ?? 0;
  if (gain <= 0) return;
  for (let k = 0; k < particles.length; k += 1) {
    const p = particles[k];
    const span = 1 - p.delay;
    const t = ease.inOut(clamp01((opts.progress - p.delay) / Math.max(span, 1e-3)));
    const wob = Math.sin(t * Math.PI) * curl;
    const base = mixV(t, p.from, p.to);
    const n = frame * 0.02;
    const pos: V3 = [
      base[0] + wob * (noise3(base[0], base[1], n, k) - 0.5),
      base[1] + wob * (noise3(base[1], base[2], n + 3, k) - 0.5),
      base[2] + wob * (noise3(base[2], base[0], n + 7, k) - 0.5),
    ];
    const s = project(b, pos);
    if (!s) continue;
    const settle = mix(t, 0.7, 1);
    const lum = gain * settle * (1 + (opts.trail ?? 0) * Math.sin(t * Math.PI));
    if ((opts.mode ?? 'splat') === 'blob') blob(f, s[0], s[1], Math.max(2, projectedSize(b, 0.03 * p.size, s[2])), lum, p.mat);
    else splat(f, s[0], s[1], s[2], lum, p.mat);
  }
};
