import { blob, MAT, type Field } from '../field/field.js';
import { frac } from '../math/ease.js';

export type TunnelOptions = {
  count?: number;
  shape?: 'circle' | 'rect';
  aspect?: number;
  travel: number;
  gain?: number;
  mat?: number;
  cx?: number;
  cy?: number;
  twist?: number;
  size?: number;
};

export const tunnel = (f: Field, opts: TunnelOptions): void => {
  const n = opts.count ?? 14;
  const gain = opts.gain ?? 1;
  const cx = opts.cx ?? f.width / 2;
  const cy = opts.cy ?? f.height / 2;
  const base = (opts.size ?? 0.18) * f.height;
  if (gain <= 0) return;
  for (let k = 0; k < n; k += 1) {
    const z = frac(k / n - opts.travel);
    const s = 1 / (0.12 + 2.6 * z);
    const near = 1 - z;
    const lum = gain * (0.18 + near ** 2 * 1.1) * Math.min(1, z * 8);
    const rot = (opts.twist ?? 0.25) * z;
    const steps = 160;
    for (let j = 0; j < steps; j += 1) {
      const a = (j / steps) * Math.PI * 2;
      let x: number;
      let y: number;
      if ((opts.shape ?? 'circle') === 'circle') {
        x = Math.cos(a);
        y = Math.sin(a);
      } else {
        const aspect = opts.aspect ?? 1.6;
        const c = Math.cos(a);
        const sn = Math.sin(a);
        const m = 1 / Math.max(Math.abs(c) / aspect, Math.abs(sn));
        x = c * m;
        y = sn * m;
      }
      const rx = x * Math.cos(rot) - y * Math.sin(rot);
      const ry = x * Math.sin(rot) + y * Math.cos(rot);
      blob(f, cx + rx * base * s, cy + ry * base * s, 2 + near * 3, lum, opts.mat ?? MAT.brand);
    }
  }
};
