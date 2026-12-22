import { basis, project, type Basis, type Cam } from '../camera/camera.js';
import { MAT, type Field, type Mask } from '../field/field.js';
import { rotate, add, type V3 } from '../math/vec.js';

export type ExtrudeOptions = {
  width?: number;
  depth?: number;
  layers?: number;
  center?: V3;
  rotation?: V3;
  gain?: number;
  faceMat?: number;
  sideMat?: number;
  step?: number;
  reveal?: number;
};

export const extrude = (f: Field, cam: Cam | Basis, m: Mask, opts: ExtrudeOptions = {}): void => {
  const b = 'forward' in cam ? cam : basis(cam, f.width, f.height);
  const w = opts.width ?? 4;
  const h = (w * m.height) / m.width;
  const layers = opts.layers ?? 10;
  const depth = opts.depth ?? 0.4;
  const c = opts.center ?? [0, 0, 0];
  const rot = opts.rotation ?? [0, 0, 0];
  const gain = opts.gain ?? 1;
  const step = opts.step ?? 2;
  const reveal = opts.reveal ?? 1;
  if (gain <= 0) return;
  for (let l = layers - 1; l >= 0; l -= 1) {
    const zl = (l / Math.max(1, layers - 1)) * depth;
    const isFace = l === 0;
    const lum = isFace ? 1 : 0.18 + 0.3 * (1 - l / layers);
    const mat = isFace ? (opts.faceMat ?? MAT.brand) : (opts.sideMat ?? MAT.deep);
    for (let y = 0; y < m.height; y += step) {
      for (let x = 0; x < m.width; x += step) {
        const a = m.alpha[y * m.width + x];
        if (a < 0.5) continue;
        if (x / m.width > reveal) continue;
        const local: V3 = [(x / m.width - 0.5) * w, -(y / m.height - 0.5) * h, zl];
        const p = project(b, add(c, rotate(local, rot)));
        if (!p) continue;
        const ix = Math.floor(p[0] / f.sampleW);
        const iy = Math.floor(p[1] / f.sampleH);
        if (ix < 0 || iy < 0 || ix >= f.cols || iy >= f.rows) continue;
        const i = iy * f.cols + ix;
        if (p[2] >= f.z[i]) continue;
        f.z[i] = p[2];
        f.lum[i] = lum * gain * a;
        f.mat[i] = mat;
      }
    }
  }
};
