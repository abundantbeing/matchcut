import { add, dot, length, normalize, scale, sub, unrotate, type V3 } from '../math/vec.js';
import { clamp, mix } from '../math/ease.js';
import { noise3 } from '../math/hash.js';

export type Sdf = (p: V3) => number;
export type Hit = readonly [distance: number, mat: number, gain: number];
export type SceneSdf = (p: V3) => Hit;

export const sphere = (r: number): Sdf => (p) => length(p) - r;

export const box = (half: V3, round = 0): Sdf => (p) => {
  const q0 = Math.abs(p[0]) - half[0] + round;
  const q1 = Math.abs(p[1]) - half[1] + round;
  const q2 = Math.abs(p[2]) - half[2] + round;
  return Math.hypot(Math.max(q0, 0), Math.max(q1, 0), Math.max(q2, 0)) + Math.min(Math.max(q0, q1, q2), 0) - round;
};

export const ellipsoid = (radii: V3): Sdf => (p) => {
  const k0 = Math.hypot(p[0] / radii[0], p[1] / radii[1], p[2] / radii[2]);
  const k1 = Math.hypot(p[0] / (radii[0] * radii[0]), p[1] / (radii[1] * radii[1]), p[2] / (radii[2] * radii[2]));
  return k1 > 0 ? (k0 * (k0 - 1)) / k1 : -Math.min(radii[0], radii[1], radii[2]);
};

export const torus = (major: number, minor: number): Sdf => (p) => Math.hypot(Math.hypot(p[0], p[2]) - major, p[1]) - minor;

export const capsule = (a: V3, b: V3, r: number): Sdf => (p) => {
  const pa = sub(p, a);
  const ba = sub(b, a);
  const h = clamp(dot(pa, ba) / dot(ba, ba), 0, 1);
  return length(sub(pa, scale(ba, h))) - r;
};

export const cylinder = (halfHeight: number, r: number, round = 0): Sdf => (p) => {
  const dx = Math.hypot(p[0], p[2]) - r + round;
  const dy = Math.abs(p[1]) - halfHeight + round;
  return Math.min(Math.max(dx, dy), 0) + Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) - round;
};

export const octahedron = (s: number): Sdf => (p) => (Math.abs(p[0]) + Math.abs(p[1]) + Math.abs(p[2]) - s) * 0.57735027;

export const plane = (normal: V3, offset: number): Sdf => (p) => dot(p, normalize(normal)) + offset;

export const union = (...parts: Sdf[]): Sdf => (p) => Math.min(...parts.map((s) => s(p)));
export const subtract = (a: Sdf, b: Sdf): Sdf => (p) => Math.max(a(p), -b(p));
export const intersect = (a: Sdf, b: Sdf): Sdf => (p) => Math.max(a(p), b(p));
export const smoothUnion = (a: Sdf, b: Sdf, k: number): Sdf => (p) => {
  const da = a(p);
  const db = b(p);
  const h = clamp(0.5 + (0.5 * (db - da)) / k, 0, 1);
  return mix(h, db, da) - k * h * (1 - h);
};
export const smoothSubtract = (a: Sdf, b: Sdf, k: number): Sdf => (p) => {
  const da = a(p);
  const db = -b(p);
  const h = clamp(0.5 - (0.5 * (da - db)) / k, 0, 1);
  return mix(h, da, db) + k * h * (1 - h);
};
export const shell = (s: Sdf, thickness: number): Sdf => (p) => Math.abs(s(p)) - thickness;
export const displace = (s: Sdf, amount: number, freq: number, seed = 0): Sdf => (p) =>
  s(p) + (noise3(p[0] * freq, p[1] * freq, p[2] * freq, seed) - 0.5) * amount;
export const twist = (s: Sdf, k: number): Sdf => (p) => {
  const a = k * p[1];
  const c = Math.cos(a);
  const sn = Math.sin(a);
  return s([c * p[0] - sn * p[2], p[1], sn * p[0] + c * p[2]]);
};

export const transform = (s: Sdf, at: V3, rotation: V3 = [0, 0, 0], size = 1): Sdf => (p) =>
  s(scale(unrotate(sub(p, at), rotation), 1 / size)) * size;

export type SceneObject = { sdf: Sdf; mat: number; gain?: number; bounds?: { center: V3; radius: number } };

export const scene = (objects: readonly SceneObject[]): SceneSdf => (p) => {
  let best = Infinity;
  let mat = 0;
  let gain = 1;
  for (const o of objects) {
    const d = o.sdf(p);
    if (d < best) {
      best = d;
      mat = o.mat;
      gain = o.gain ?? 1;
    }
  }
  return [best, mat, gain];
};

export const normalAt = (s: SceneSdf, p: V3, e = 0.002): V3 => {
  const k1 = s(add(p, [e, -e, -e]))[0];
  const k2 = s(add(p, [-e, -e, e]))[0];
  const k3 = s(add(p, [-e, e, -e]))[0];
  const k4 = s(add(p, [e, e, e]))[0];
  return normalize([k1 - k2 - k3 + k4, -k1 - k2 + k3 + k4, -k1 + k2 - k3 + k4]);
};

export const surfacePoints = (s: Sdf, center: V3, radius: number, count: number, random: () => number): V3[] => {
  const out: V3[] = [];
  let guard = 0;
  while (out.length < count && guard < count * 20) {
    guard += 1;
    const u = random() * 2 - 1;
    const a = random() * Math.PI * 2;
    const r = Math.sqrt(1 - u * u);
    let p: V3 = add(center, scale([r * Math.cos(a), u, r * Math.sin(a)], radius * (0.2 + random() * 0.8)));
    for (let k = 0; k < 12; k += 1) {
      const d = s(p);
      if (Math.abs(d) < 0.003) break;
      const e = 0.003;
      const n = normalize([s(add(p, [e, 0, 0])) - d, s(add(p, [0, e, 0])) - d, s(add(p, [0, 0, e])) - d]);
      p = sub(p, scale(n, d));
    }
    if (Math.abs(s(p)) < 0.02) out.push(p);
  }
  return out;
};
