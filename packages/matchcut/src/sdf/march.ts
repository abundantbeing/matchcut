import { basis as camBasis, project, projectedSize, ray, type Basis, type Cam } from '../camera/camera.js';
import { indexAt, type Field } from '../field/field.js';
import { add, dot, normalize, scale, sub, type V3 } from '../math/vec.js';
import { normalAt, type SceneSdf } from './sdf.js';

export type MarchOptions = {
  maxSteps?: number;
  maxDistance?: number;
  epsilon?: number;
  light?: V3;
  ambient?: number;
  rim?: number;
  specular?: number;
  fog?: number;
  gain?: number;
  bounds?: { center: V3; radius: number } | null;
};

const region = (f: Field, b: Basis, bounds: { center: V3; radius: number }) => {
  const c = project(b, bounds.center);
  if (!c) return { x: 0, y: 0, w: f.width, h: f.height };
  const r = projectedSize(b, bounds.radius, Math.max(c[2] - bounds.radius, 0.05)) * 1.15;
  return { x: c[0] - r, y: c[1] - r, w: r * 2, h: r * 2 };
};

export const march = (f: Field, cam: Cam | Basis, sdf: SceneSdf, opts: MarchOptions = {}): void => {
  const b: Basis = 'forward' in cam ? cam : camBasis(cam, f.width, f.height);
  const maxSteps = opts.maxSteps ?? 72;
  const maxDistance = opts.maxDistance ?? 80;
  const eps = opts.epsilon ?? 0.0015;
  const light = normalize(opts.light ?? [-0.55, 0.7, -0.45]);
  const ambient = opts.ambient ?? 0.1;
  const rimK = opts.rim ?? 0.75;
  const specK = opts.specular ?? 0.55;
  const fog = opts.fog ?? 0.012;
  const gain = opts.gain ?? 1;
  if (gain <= 0) return;
  const box = opts.bounds ? region(f, b, opts.bounds) : { x: 0, y: 0, w: f.width, h: f.height };
  const c0 = Math.max(0, Math.floor(box.x / f.sampleW));
  const r0 = Math.max(0, Math.floor(box.y / f.sampleH));
  const c1 = Math.min(f.cols - 1, Math.ceil((box.x + box.w) / f.sampleW));
  const r1 = Math.min(f.rows - 1, Math.ceil((box.y + box.h) / f.sampleH));
  for (let row = r0; row <= r1; row += 1) {
    for (let col = c0; col <= c1; col += 1) {
      const sx = (col + 0.5) * f.sampleW;
      const sy = (row + 0.5) * f.sampleH;
      const rd = ray(b, sx, sy);
      let t = 0;
      let hit = false;
      let mat = 0;
      let g = 1;
      for (let s = 0; s < maxSteps && t < maxDistance; s += 1) {
        const p = add(b.pos, scale(rd, t));
        const h = sdf(p);
        if (h[0] < eps * Math.max(1, t)) {
          hit = true;
          mat = h[1];
          g = h[2];
          break;
        }
        t += h[0] * 0.9;
      }
      if (!hit) continue;
      const i = indexAt(f, sx, sy);
      const depth = t * dot(rd, b.forward);
      if (i < 0 || depth >= f.z[i]) continue;
      const p = add(b.pos, scale(rd, t));
      const n = normalAt(sdf, p);
      const diff = Math.max(0, dot(n, light));
      const view = scale(rd, -1);
      const rim = (1 - Math.max(0, dot(n, view))) ** 3;
      const half = normalize(add(light, view));
      const spec = Math.max(0, dot(n, half)) ** 36;
      const lit = (ambient + (1 - ambient) * diff) * 0.9 + rim * rimK + spec * specK;
      const fogged = lit * Math.exp(-fog * depth);
      f.lum[i] = fogged * g * gain;
      f.mat[i] = mat;
      f.z[i] = depth;
    }
  }
};

export const toward = (from: V3, to: V3): V3 => normalize(sub(to, from));
