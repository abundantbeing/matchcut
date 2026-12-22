import { basis, project, type Basis, type Cam } from '../camera/camera.js';
import { blob, glow, type Field } from '../field/field.js';
import { MAT } from '../field/field.js';
import { hash } from '../math/hash.js';
import { add, scale, type V3 } from '../math/vec.js';

export type StarsOptions = { count?: number; gain?: number; seed?: number; mat?: number; twinkle?: number; streak?: number };

export const stars = (f: Field, cam: Cam | Basis, frame: number, opts: StarsOptions = {}): void => {
  const b = 'forward' in cam ? cam : basis(cam, f.width, f.height);
  const count = opts.count ?? 900;
  const gain = opts.gain ?? 1;
  const seed = opts.seed ?? 3;
  if (gain <= 0) return;
  for (let k = 0; k < count; k += 1) {
    const u = hash(k, seed, 1) * 2 - 1;
    const a = hash(k, seed, 2) * Math.PI * 2;
    const r = Math.sqrt(1 - u * u);
    const dir: V3 = [r * Math.cos(a), u, r * Math.sin(a)];
    const p = project(b, add(b.pos, scale(dir, 1000)));
    if (!p) continue;
    const size = hash(k, seed, 3);
    const tw = 1 - (opts.twinkle ?? 0.35) * (0.5 + 0.5 * Math.sin(frame * 0.2 + k));
    const lum = (0.25 + size ** 4 * 1.4) * tw * gain;
    if (size > 0.97) blob(f, p[0], p[1], 3 + size * 2, lum, opts.mat ?? MAT.ink);
    else glow(f, p[0], p[1], lum, opts.mat ?? MAT.grid);
  }
};
