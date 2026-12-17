import type { Sdf } from '../sdf/sdf.js';
import type { V3 } from '../math/vec.js';
import type { Mesh } from './mesh.js';

export type SurfaceOptions = { min: V3; max: V3; resolution?: number };

const CORNERS: V3[] = [
  [0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1],
];
const EDGES: [number, number][] = [
  [0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7],
];

export const sdfMesh = (sdf: Sdf, o: SurfaceOptions): Mesh => {
  const span = [o.max[0] - o.min[0], o.max[1] - o.min[1], o.max[2] - o.min[2]];
  const step = Math.max(...span) / (o.resolution ?? 96);
  const n = span.map((s) => Math.max(1, Math.ceil(s / step)));
  const px = n[0] + 1;
  const py = n[1] + 1;
  const pz = n[2] + 1;
  const at = (i: number, j: number, k: number): V3 => [o.min[0] + i * step, o.min[1] + j * step, o.min[2] + k * step];
  const value = new Float32Array(px * py * pz);
  for (let k = 0; k < pz; k += 1) for (let j = 0; j < py; j += 1) for (let i = 0; i < px; i += 1) value[i + px * (j + py * k)] = sdf(at(i, j, k));
  const cell = new Int32Array(n[0] * n[1] * n[2]).fill(-1);
  const pos: number[] = [];
  const d = new Float32Array(8);
  for (let k = 0; k < n[2]; k += 1) {
    for (let j = 0; j < n[1]; j += 1) {
      for (let i = 0; i < n[0]; i += 1) {
        let inside = 0;
        for (let c = 0; c < 8; c += 1) {
          d[c] = value[i + CORNERS[c][0] + px * (j + CORNERS[c][1] + py * (k + CORNERS[c][2]))];
          if (d[c] < 0) inside += 1;
        }
        if (inside === 0 || inside === 8) continue;
        let sx = 0;
        let sy = 0;
        let sz = 0;
        let count = 0;
        for (const [a, b] of EDGES) {
          if (d[a] < 0 === d[b] < 0) continue;
          const t = d[a] / (d[a] - d[b]);
          sx += CORNERS[a][0] + (CORNERS[b][0] - CORNERS[a][0]) * t;
          sy += CORNERS[a][1] + (CORNERS[b][1] - CORNERS[a][1]) * t;
          sz += CORNERS[a][2] + (CORNERS[b][2] - CORNERS[a][2]) * t;
          count += 1;
        }
        cell[i + n[0] * (j + n[1] * k)] = pos.length / 3;
        pos.push(o.min[0] + (i + sx / count) * step, o.min[1] + (j + sy / count) * step, o.min[2] + (k + sz / count) * step);
      }
    }
  }
  const idx: number[] = [];
  const cellAt = (i: number, j: number, k: number) => cell[i + n[0] * (j + n[1] * k)];
  for (let axis = 0; axis < 3; axis += 1) {
    const u = (axis + 1) % 3;
    const v = (axis + 2) % 3;
    const e = [0, 0, 0];
    e[axis] = 1;
    const g = [0, 0, 0];
    for (g[2] = 0; g[2] < pz; g[2] += 1) {
      for (g[1] = 0; g[1] < py; g[1] += 1) {
        for (g[0] = 0; g[0] < px; g[0] += 1) {
          if (g[axis] >= n[axis] || g[u] < 1 || g[v] < 1 || g[u] >= n[u] || g[v] >= n[v]) continue;
          const a = value[g[0] + px * (g[1] + py * g[2])];
          const b = value[g[0] + e[0] + px * (g[1] + e[1] + py * (g[2] + e[2]))];
          if (a < 0 === b < 0) continue;
          const q = (du: number, dv: number) => {
            const w = [g[0], g[1], g[2]];
            w[u] -= du;
            w[v] -= dv;
            return cellAt(w[0], w[1], w[2]);
          };
          const c0 = q(0, 0);
          const c1 = q(1, 0);
          const c2 = q(1, 1);
          const c3 = q(0, 1);
          if (c0 < 0 || c1 < 0 || c2 < 0 || c3 < 0) continue;
          if (a < 0) idx.push(c0, c1, c2, c0, c2, c3);
          else idx.push(c0, c2, c1, c0, c3, c2);
        }
      }
    }
  }
  const positions = Float32Array.from(pos);
  const normals = new Float32Array(positions.length);
  const h = step * 0.5;
  let radius = 0;
  for (let p = 0; p < positions.length; p += 3) {
    const x = positions[p];
    const y = positions[p + 1];
    const z = positions[p + 2];
    const gx = sdf([x + h, y, z]) - sdf([x - h, y, z]);
    const gy = sdf([x, y + h, z]) - sdf([x, y - h, z]);
    const gz = sdf([x, y, z + h]) - sdf([x, y, z - h]);
    const l = Math.hypot(gx, gy, gz) || 1;
    normals[p] = gx / l;
    normals[p + 1] = gy / l;
    normals[p + 2] = gz / l;
    radius = Math.max(radius, Math.hypot(x, y, z));
  }
  return { positions, indices: Uint32Array.from(idx), normals, radius };
};
