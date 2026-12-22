import { basis, project, projectedSize, type Basis, type Cam } from '../camera/camera.js';
import { blob, MAT, type Field } from '../field/field.js';
import { clamp01, ease } from '../math/ease.js';
import { hash } from '../math/hash.js';
import { add, normalize, scale, sub, type V3 } from '../math/vec.js';

export type ShardsOptions = {
  origin?: V3;
  progress: number;
  force?: number;
  gravity?: number;
  spin?: number;
  gain?: number;
  mat?: number;
  seed?: number;
  size?: number;
};

export const shards = (f: Field, cam: Cam | Basis, points: readonly V3[], opts: ShardsOptions): void => {
  const b = 'forward' in cam ? cam : basis(cam, f.width, f.height);
  const o = opts.origin ?? [0, 0, 0];
  const t = clamp01(opts.progress);
  const force = opts.force ?? 3;
  const gravity = opts.gravity ?? 1.2;
  const gain = opts.gain ?? 1;
  const seed = opts.seed ?? 4;
  if (gain <= 0 || t <= 0) return;
  const k = ease.expoOut(t);
  for (let n = 0; n < points.length; n += 1) {
    const p = points[n];
    const dir = normalize(sub(p, o));
    const speed = force * (0.5 + hash(n, seed, 1));
    const jitter: V3 = [hash(n, seed, 2) - 0.5, hash(n, seed, 3) - 0.5, hash(n, seed, 4) - 0.5];
    const flown = add(add(p, scale(dir, speed * k)), scale(jitter, k));
    const pos: V3 = [flown[0], flown[1] - gravity * t * t, flown[2]];
    const s = project(b, pos);
    if (!s) continue;
    const flicker = 0.6 + 0.4 * Math.abs(Math.sin((opts.spin ?? 9) * t + n));
    const lum = gain * (1 - t * 0.85) * flicker;
    blob(f, s[0], s[1], Math.max(1.5, projectedSize(b, (opts.size ?? 0.05) * (0.5 + hash(n, seed, 5)), s[2])), lum, opts.mat ?? MAT.accent);
  }
};
