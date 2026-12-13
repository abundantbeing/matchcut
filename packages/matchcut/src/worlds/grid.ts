import { basis, ray, type Basis, type Cam } from '../camera/camera.js';
import { MAT, type Field } from '../field/field.js';
import { add, dot, scale } from '../math/vec.js';

export type GridOptions = { y?: number; spacing?: number; width?: number; fade?: number; gain?: number; mat?: number; scroll?: number; major?: number };

export const floorGrid = (f: Field, cam: Cam | Basis, opts: GridOptions = {}): void => {
  const b = 'forward' in cam ? cam : basis(cam, f.width, f.height);
  const y0 = opts.y ?? 0;
  const spacing = opts.spacing ?? 1;
  const w = opts.width ?? 0.035;
  const fade = opts.fade ?? 0.035;
  const gain = opts.gain ?? 0.8;
  const major = opts.major ?? 5;
  const mat = opts.mat ?? MAT.grid;
  if (gain <= 0) return;
  const pixelAngle = f.sampleH / b.focal;
  for (let row = 0; row < f.rows; row += 1) {
    for (let col = 0; col < f.cols; col += 1) {
      const rd = ray(b, (col + 0.5) * f.sampleW, (row + 0.5) * f.sampleH);
      if (Math.abs(rd[1]) < 1e-5) continue;
      const t = (y0 - b.pos[1]) / rd[1];
      if (t <= 0) continue;
      const p = add(b.pos, scale(rd, t));
      const depth = t * dot(rd, b.forward);
      const i = row * f.cols + col;
      if (depth >= f.z[i]) continue;
      const blur = Math.max(w, t * pixelAngle * 1.2);
      const gx = p[0] / spacing;
      const gz = p[2] / spacing + (opts.scroll ?? 0);
      const dx = Math.abs(gx - Math.round(gx));
      const dz = Math.abs(gz - Math.round(gz));
      const lineK = Math.max(0, 1 - Math.min(dx, dz) / (blur / spacing));
      if (lineK <= 0) continue;
      const isMajor = Math.round(gx) % major === 0 || Math.round(gz) % major === 0;
      const lum = lineK * gain * (isMajor ? 1.2 : 0.55) * Math.exp(-fade * depth) * Math.min(1, w / blur + 0.35);
      if (lum < 0.02) continue;
      f.lum[i] = Math.max(f.lum[i], lum);
      f.mat[i] = mat;
      f.z[i] = depth;
    }
  }
};
