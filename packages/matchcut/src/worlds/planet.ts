import { basis, project, projectedSize, ray, type Basis, type Cam } from '../camera/camera.js';
import { addShade, MAT, type Field } from '../field/field.js';
import { fbm3, hash } from '../math/hash.js';
import { add, dot, normalize, rotateY, scale, sub, type V3 } from '../math/vec.js';

export type LandFn = (lat: number, lon: number, n: V3) => number;

export type PlanetOptions = {
  center?: V3;
  radius?: number;
  spin?: number;
  tilt?: number;
  sun?: V3;
  land?: LandFn;
  seed?: number;
  landFraction?: number;
  graticule?: number;
  atmosphere?: number;
  lights?: number;
  gain?: number;
  ocean?: number;
};

const landNoise = (n: V3, seed: number, scale: number): number => fbm3(n[0] * scale + 11, n[1] * scale + 3, n[2] * scale + 7, 5, seed);

export const seaLevel = (seed: number, landFraction: number, scale = 1.6, samples = 4096): number => {
  const values = new Float64Array(samples);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let k = 0; k < samples; k += 1) {
    const y = 1 - ((k + 0.5) / samples) * 2;
    const r = Math.sqrt(1 - y * y);
    values[k] = landNoise([r * Math.cos(golden * k), y, r * Math.sin(golden * k)], seed, scale);
  }
  values.sort();
  return values[Math.min(samples - 1, Math.max(0, Math.floor((1 - landFraction) * samples)))];
};

const seaCache = new Map<string, number>();

export const proceduralLand = (seed = 7, landFraction = 0.3, scale = 1.6): LandFn => {
  const key = `${seed}:${landFraction}:${scale}`;
  let sea = seaCache.get(key);
  if (sea === undefined) {
    sea = seaLevel(seed, landFraction, scale);
    seaCache.set(key, sea);
  }
  const level = sea;
  return (_lat, _lon, n) => (landNoise(n, seed, scale) > level ? 1 : 0);
};

export const planet = (f: Field, cam: Cam | Basis, opts: PlanetOptions = {}): void => {
  const b = 'forward' in cam ? cam : basis(cam, f.width, f.height);
  const c = opts.center ?? [0, 0, 0];
  const R = opts.radius ?? 1;
  const gain = opts.gain ?? 1;
  if (gain <= 0) return;
  const land = opts.land ?? proceduralLand(opts.seed ?? 7, opts.landFraction ?? 0.3);
  const sun = normalize(opts.sun ?? [-0.7, 0.35, -0.6]);
  const spin = opts.spin ?? 0;
  const tilt = opts.tilt ?? 0.38;
  const grat = opts.graticule ?? 0.25;
  const ocean = opts.ocean ?? 0.16;
  const centre = project(b, c);
  if (!centre) return;
  const pr = projectedSize(b, R, centre[2]);
  const x0 = Math.max(0, Math.floor((centre[0] - pr * 1.25) / f.sampleW));
  const x1 = Math.min(f.cols - 1, Math.ceil((centre[0] + pr * 1.25) / f.sampleW));
  const y0 = Math.max(0, Math.floor((centre[1] - pr * 1.25) / f.sampleH));
  const y1 = Math.min(f.rows - 1, Math.ceil((centre[1] + pr * 1.25) / f.sampleH));
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  for (let row = y0; row <= y1; row += 1) {
    for (let col = x0; col <= x1; col += 1) {
      const sx = (col + 0.5) * f.sampleW;
      const sy = (row + 0.5) * f.sampleH;
      const i = row * f.cols + col;
      const rd = ray(b, sx, sy);
      const oc = sub(b.pos, c);
      const bb = dot(oc, rd);
      const cc = dot(oc, oc) - R * R;
      const disc = bb * bb - cc;
      if (disc < 0) {
        const miss = Math.sqrt(Math.max(0, dot(oc, oc) - bb * bb)) - R;
        const halo = Math.exp(-miss / (R * 0.06)) * (opts.atmosphere ?? 0.55) * gain;
        if (halo > 0.02 && bb < 0) {
          f.lum[i] = Math.max(f.lum[i], halo);
          if (f.mat[i] === 0 || halo > f.lum[i] * 0.5) f.mat[i] = MAT.brand;
        }
        continue;
      }
      const t = -bb - Math.sqrt(disc);
      if (t <= 0) continue;
      const p = add(b.pos, scale(rd, t));
      const depth = t * dot(rd, b.forward);
      if (depth >= f.z[i]) continue;
      const n = normalize(sub(p, c));
      const tilted: V3 = [n[0], n[1] * ct - n[2] * st, n[1] * st + n[2] * ct];
      const local = rotateY(tilted, -spin);
      const lat = Math.asin(Math.max(-1, Math.min(1, local[1])));
      const lon = Math.atan2(local[0], local[2]);
      const day = Math.max(0, dot(n, sun));
      const rim = (1 - Math.max(0, dot(n, scale(rd, -1)))) ** 2.5;
      const isLand = land(lat, lon, local) > 0.5;
      let lum: number;
      let mat: number;
      if (isLand) {
        lum = 0.14 + day * 0.95;
        mat = day > 0.08 ? MAT.ink : MAT.deep;
        if (day < 0.12 && hash(Math.floor(lat * 90), Math.floor(lon * 90), 5) > 0.82) {
          lum = 0.9 * (opts.lights ?? 1);
          mat = MAT.accent;
        }
      } else {
        lum = ocean * (0.35 + day);
        mat = MAT.deep;
      }
      const gl = (Math.abs(((lat * 180) / Math.PI) % 15) < 0.5 || Math.abs(((lon * 180) / Math.PI) % 15) < 0.5) && grat > 0;
      if (gl) {
        lum = Math.max(lum, grat * (0.5 + day));
        if (!isLand) mat = MAT.grid;
      }
      lum += rim * 0.55;
      f.lum[i] = lum * gain;
      f.mat[i] = mat;
      f.z[i] = depth;
    }
  }
};

export const atmosphereGlow = (f: Field, cx: number, cy: number, r: number, gain = 0.4): void =>
  addShade(f, (x, y) => {
    const d = Math.hypot(x - cx, y - cy) - r;
    if (d < 0 || d > r * 0.35) return null;
    return [Math.exp(-d / (r * 0.07)) * gain, MAT.brand];
  });
