import { rng } from '../math/hash.js';
import type { Mask } from '../field/field.js';
import { maskAt } from '../field/field.js';

export type Mesh = { positions: Float32Array; indices: Uint32Array; normals: Float32Array; radius: number };

export type UpAxis = 'y' | 'z' | '-z' | 'x';

export const vertexNormals = (positions: Float32Array, indices: Uint32Array): Float32Array => {
  const n = new Float32Array(positions.length);
  for (let t = 0; t < indices.length; t += 3) {
    const a = indices[t] * 3;
    const b = indices[t + 1] * 3;
    const c = indices[t + 2] * 3;
    const ux = positions[b] - positions[a];
    const uy = positions[b + 1] - positions[a + 1];
    const uz = positions[b + 2] - positions[a + 2];
    const vx = positions[c] - positions[a];
    const vy = positions[c + 1] - positions[a + 1];
    const vz = positions[c + 2] - positions[a + 2];
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    for (const k of [a, b, c]) {
      n[k] += nx;
      n[k + 1] += ny;
      n[k + 2] += nz;
    }
  }
  for (let k = 0; k < n.length; k += 3) {
    const l = Math.hypot(n[k], n[k + 1], n[k + 2]) || 1;
    n[k] /= l;
    n[k + 1] /= l;
    n[k + 2] /= l;
  }
  return n;
};

const reorient = (p: Float32Array, up: UpAxis): void => {
  for (let k = 0; k < p.length; k += 3) {
    const [x, y, z] = [p[k], p[k + 1], p[k + 2]];
    if (up === 'z') [p[k], p[k + 1], p[k + 2]] = [x, z, -y];
    else if (up === '-z') [p[k], p[k + 1], p[k + 2]] = [x, -z, y];
    else if (up === 'x') [p[k], p[k + 1], p[k + 2]] = [-y, x, z];
  }
};

export type MeshOptions = { up?: UpAxis; normalize?: boolean; ground?: boolean };

export const meshFrom = (positions: ArrayLike<number>, indices: ArrayLike<number>, o: MeshOptions = {}): Mesh => {
  const p = Float32Array.from(positions);
  const idx = Uint32Array.from(indices);
  if (idx.length % 3 !== 0) throw new Error('a mesh needs whole triangles: its index count must be a multiple of 3');
  const count = p.length / 3;
  for (let k = 0; k < idx.length; k += 1) if (idx[k] >= count) throw new Error(`triangle ${Math.floor(k / 3)} points at vertex ${idx[k]}, but the mesh has ${count}`);
  reorient(p, o.up ?? 'y');
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (let k = 0; k < p.length; k += 3) {
    for (let a = 0; a < 3; a += 1) {
      lo[a] = Math.min(lo[a], p[k + a]);
      hi[a] = Math.max(hi[a], p[k + a]);
    }
  }
  if (o.normalize !== false && count > 0) {
    const c = [(lo[0] + hi[0]) / 2, o.ground ? lo[1] : (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
    let r = 0;
    for (let k = 0; k < p.length; k += 3) r = Math.max(r, Math.hypot(p[k] - c[0], p[k + 1] - (lo[1] + hi[1]) / 2, p[k + 2] - c[2]));
    const s = r > 0 ? 1 / r : 1;
    for (let k = 0; k < p.length; k += 3) {
      p[k] = (p[k] - c[0]) * s;
      p[k + 1] = (p[k + 1] - c[1]) * s;
      p[k + 2] = (p[k + 2] - c[2]) * s;
    }
  }
  let radius = 0;
  for (let k = 0; k < p.length; k += 3) radius = Math.max(radius, Math.hypot(p[k], p[k + 1], p[k + 2]));
  return { positions: p, indices: idx, normals: vertexNormals(p, idx), radius };
};

const textOf = (src: string | Uint8Array): string => (typeof src === 'string' ? src : new TextDecoder().decode(src));

export const parseObj = (src: string | Uint8Array, o: MeshOptions = {}): Mesh => {
  const pos: number[] = [];
  const idx: number[] = [];
  for (const raw of textOf(src).split('\n')) {
    const line = raw.trim();
    if (line.startsWith('v ')) {
      const [, x, y, z] = line.split(/\s+/);
      pos.push(+x, +y, +z);
    } else if (line.startsWith('f ')) {
      const count = pos.length / 3;
      const vs = line
        .split(/\s+/)
        .slice(1)
        .map((t) => {
          const v = parseInt(t.split('/')[0], 10);
          return v < 0 ? count + v : v - 1;
        });
      for (let k = 1; k + 1 < vs.length; k += 1) idx.push(vs[0], vs[k], vs[k + 1]);
    }
  }
  if (!idx.length) throw new Error('the OBJ has no faces');
  return meshFrom(pos, idx, o);
};

export const parseStl = (src: Uint8Array | string, o: MeshOptions = {}): Mesh => {
  const bytes = typeof src === 'string' ? new TextEncoder().encode(src) : src;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tris = bytes.byteLength >= 84 ? view.getUint32(80, true) : 0;
  const pos: number[] = [];
  if (tris > 0 && 84 + tris * 50 === bytes.byteLength) {
    for (let t = 0; t < tris; t += 1) {
      const base = 84 + t * 50 + 12;
      for (let v = 0; v < 9; v += 1) pos.push(view.getFloat32(base + v * 4, true));
    }
  } else {
    for (const m of textOf(bytes).matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g)) pos.push(+m[1], +m[2], +m[3]);
  }
  if (!pos.length) throw new Error('the STL has no triangles');
  return meshFrom(pos, Array.from({ length: pos.length / 3 }, (_, k) => k), o);
};

const PLY_SIZE: Record<string, number> = { char: 1, uchar: 1, int8: 1, uint8: 1, short: 2, ushort: 2, int16: 2, uint16: 2, int: 4, uint: 4, int32: 4, uint32: 4, float: 4, float32: 4, double: 8, float64: 8 };

const plyRead = (view: DataView, at: number, type: string, little: boolean): number => {
  switch (type) {
    case 'char':
    case 'int8':
      return view.getInt8(at);
    case 'uchar':
    case 'uint8':
      return view.getUint8(at);
    case 'short':
    case 'int16':
      return view.getInt16(at, little);
    case 'ushort':
    case 'uint16':
      return view.getUint16(at, little);
    case 'int':
    case 'int32':
      return view.getInt32(at, little);
    case 'uint':
    case 'uint32':
      return view.getUint32(at, little);
    case 'float':
    case 'float32':
      return view.getFloat32(at, little);
    default:
      return view.getFloat64(at, little);
  }
};

type PlyProp = { name: string; type: string; list?: [string, string] };
type PlyElement = { name: string; count: number; props: PlyProp[] };

export const parsePly = (src: Uint8Array | string, o: MeshOptions = {}): Mesh => {
  const bytes = typeof src === 'string' ? new TextEncoder().encode(src) : src;
  const head = new TextDecoder().decode(bytes.subarray(0, Math.min(bytes.length, 4096)));
  const end = head.indexOf('end_header');
  if (!head.startsWith('ply') || end < 0) throw new Error('not a PLY file');
  const lines = head.slice(0, end).split(/\r?\n/);
  const format = (lines.find((l) => l.startsWith('format')) ?? '').split(/\s+/)[1];
  const elements: PlyElement[] = [];
  for (const l of lines) {
    const t = l.trim().split(/\s+/);
    if (t[0] === 'element') elements.push({ name: t[1], count: +t[2], props: [] });
    if (t[0] === 'property') elements.at(-1)?.props.push(t[1] === 'list' ? { name: t[4], type: t[3], list: [t[2], t[3]] } : { name: t[2], type: t[1] });
  }
  const body = end + 'end_header'.length + (head[end + 10] === '\r' ? 2 : 1);
  const pos: number[] = [];
  const idx: number[] = [];
  const take = (el: PlyElement, values: Map<string, number | number[]>) => {
    if (el.name === 'vertex') pos.push(values.get('x') as number, values.get('y') as number, values.get('z') as number);
    if (el.name === 'face') {
      const vs = (values.get('vertex_indices') ?? values.get('vertex_index')) as number[];
      for (let k = 1; k + 1 < vs.length; k += 1) idx.push(vs[0], vs[k], vs[k + 1]);
    }
  };
  if (format === 'ascii') {
    const tokens = new TextDecoder().decode(bytes.subarray(body)).split(/\s+/).filter(Boolean);
    let at = 0;
    for (const el of elements) {
      for (let r = 0; r < el.count; r += 1) {
        const values = new Map<string, number | number[]>();
        for (const p of el.props) {
          if (p.list) {
            const n = +tokens[at++];
            values.set(p.name, tokens.slice(at, at + n).map(Number));
            at += n;
          } else values.set(p.name, +tokens[at++]);
        }
        take(el, values);
      }
    }
  } else {
    const little = format !== 'binary_big_endian';
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let at = body;
    for (const el of elements) {
      for (let r = 0; r < el.count; r += 1) {
        const values = new Map<string, number | number[]>();
        for (const p of el.props) {
          if (p.list) {
            const n = plyRead(view, at, p.list[0], little);
            at += PLY_SIZE[p.list[0]];
            const list: number[] = [];
            for (let k = 0; k < n; k += 1) {
              list.push(plyRead(view, at, p.list[1], little));
              at += PLY_SIZE[p.list[1]];
            }
            values.set(p.name, list);
          } else {
            values.set(p.name, plyRead(view, at, p.type, little));
            at += PLY_SIZE[p.type];
          }
        }
        take(el, values);
      }
    }
  }
  if (!idx.length) throw new Error('the PLY has no faces');
  return meshFrom(pos, idx, o);
};

export const parseMesh = (name: string, src: Uint8Array | string, o: MeshOptions = {}): Mesh => {
  const ext = name.toLowerCase().split('.').pop();
  if (ext === 'obj') return parseObj(src, o);
  if (ext === 'stl') return parseStl(src, o);
  if (ext === 'ply') return parsePly(src, o);
  throw new Error(`matchcut reads .obj, .stl and .ply meshes, not .${ext}; convert it first (for example with Blender or meshlab)`);
};

export type LatheOptions = { segments?: number; cap?: boolean; normalize?: boolean };

export const lathe = (profile: ReadonlyArray<readonly [radius: number, y: number]>, o: LatheOptions = {}): Mesh => {
  const seg = o.segments ?? 72;
  const pts = [...profile];
  if (o.cap !== false) {
    if (pts[0][0] > 0) pts.unshift([0, pts[0][1]]);
    if (pts.at(-1)![0] > 0) pts.push([0, pts.at(-1)![1]]);
  }
  const pos: number[] = [];
  const idx: number[] = [];
  for (let s = 0; s < seg; s += 1) {
    const a = (s / seg) * Math.PI * 2;
    for (const [r, y] of pts) pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
  }
  const n = pts.length;
  for (let s = 0; s < seg; s += 1) {
    const s1 = (s + 1) % seg;
    for (let k = 0; k + 1 < n; k += 1) {
      const a = s * n + k;
      const b = s1 * n + k;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  return meshFrom(pos, idx, { normalize: o.normalize ?? false });
};

export type ReliefOptions = { columns?: number; depth?: number; width?: number; carve?: boolean; slab?: number; bevel?: number };

export const relief = (m: Mask, o: ReliefOptions = {}): Mesh => {
  const cols = Math.max(2, Math.round(o.columns ?? 240));
  const rows = Math.max(2, Math.round((cols * m.height) / m.width));
  const w = o.width ?? 2;
  const h = (w * rows) / cols;
  const depth = (o.depth ?? 0.06) * (o.carve ? -1 : 1);
  const bevel = Math.max(1, o.bevel ?? 2);
  const height = (u: number, v: number): number => {
    let s = 0;
    let n = 0;
    for (let dy = -bevel; dy <= bevel; dy += 1) {
      for (let dx = -bevel; dx <= bevel; dx += 1) {
        s += maskAt(m, u + dx / cols, v + dy / rows);
        n += 1;
      }
    }
    return s / n;
  };
  const pos: number[] = [];
  const idx: number[] = [];
  for (let r = 0; r <= rows; r += 1) {
    for (let c = 0; c <= cols; c += 1) {
      const u = c / cols;
      const v = r / rows;
      pos.push((u - 0.5) * w, (0.5 - v) * h, -height(u, v) * depth);
    }
  }
  const stride = cols + 1;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const a = r * stride + c;
      idx.push(a, a + stride, a + 1, a + 1, a + stride, a + stride + 1);
    }
  }
  if (o.slab) {
    const base = pos.length / 3;
    const z = o.slab;
    pos.push(-w / 2, h / 2, z, w / 2, h / 2, z, w / 2, -h / 2, z, -w / 2, -h / 2, z);
    idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
  }
  return meshFrom(pos, idx, { normalize: false });
};

export type HeightfieldOptions = { columns?: number; rows?: number; width?: number; height?: number; depth?: number; floor?: number };

export const heightfield = (fn: (u: number, v: number) => number, o: HeightfieldOptions = {}): Mesh => {
  const cols = Math.max(2, Math.round(o.columns ?? 120));
  const w = o.width ?? 2;
  const h = o.height ?? w;
  const rows = Math.max(2, Math.round(o.rows ?? (cols * h) / w));
  const depth = o.depth ?? 1;
  const pos: number[] = [];
  const idx: number[] = [];
  const raw: number[] = [];
  for (let r = 0; r <= rows; r += 1) {
    for (let c = 0; c <= cols; c += 1) {
      const u = (c / cols) * 2 - 1;
      const v = 1 - (r / rows) * 2;
      const z = fn(u, v);
      raw.push(z);
      pos.push((u * w) / 2, (v * h) / 2, -z * depth);
    }
  }
  const stride = cols + 1;
  const floor = o.floor;
  const keep = (...k: number[]): boolean => floor === undefined || k.some((i) => raw[i] > floor);
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const a = r * stride + c;
      if (keep(a, a + 1, a + stride)) idx.push(a, a + 1, a + stride);
      if (keep(a + 1, a + stride + 1, a + stride)) idx.push(a + 1, a + stride + 1, a + stride);
    }
  }
  return meshFrom(pos, idx, { normalize: false });
};

export const transformMesh = (mesh: Mesh, fn: (p: [number, number, number]) => readonly [number, number, number]): Mesh => {
  const pos = new Float32Array(mesh.positions.length);
  for (let k = 0; k < pos.length; k += 3) pos.set(fn([mesh.positions[k], mesh.positions[k + 1], mesh.positions[k + 2]]), k);
  return meshFrom(pos, mesh.indices, { normalize: false });
};

export const boxMesh = (size: readonly [number, number, number], at: readonly [number, number, number] = [0, 0, 0]): Mesh => {
  const [hx, hy, hz] = [size[0] / 2, size[1] / 2, size[2] / 2];
  const pos: number[] = [];
  const idx: number[] = [];
  const faces: [number[], number[], number[]][] = [
    [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
    [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
    [[0, 1, 0], [0, 0, 1], [1, 0, 0]],
    [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
    [[0, 0, 1], [1, 0, 0], [0, 1, 0]],
    [[0, 0, -1], [0, 1, 0], [1, 0, 0]],
  ];
  const h = [hx, hy, hz];
  for (const [n, u, v] of faces) {
    const base = pos.length / 3;
    for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      for (let k = 0; k < 3; k += 1) pos.push(at[k] + (n[k] + u[k] * su + v[k] * sv) * h[k]);
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const flat = meshFrom(pos, idx, { normalize: false });
  for (let f = 0; f < 6; f += 1) for (let c = 0; c < 4; c += 1) flat.normals.set(faces[f][0], (f * 4 + c) * 3);
  return flat;
};

export const sphereMesh = (radius = 1, o: { segments?: number; rings?: number } = {}): Mesh => {
  const rings = Math.max(3, o.rings ?? 16);
  const profile: [number, number][] = [];
  for (let k = 0; k <= rings; k += 1) {
    const a = -Math.PI / 2 + (k / rings) * Math.PI;
    profile.push([Math.cos(a) * radius, Math.sin(a) * radius]);
  }
  return lathe(profile, { segments: o.segments ?? 32, cap: false });
};

export const mergeMeshes = (parts: ReadonlyArray<{ mesh: Mesh; at?: readonly [number, number, number]; scale?: number }>): Mesh => {
  const pos: number[] = [];
  const idx: number[] = [];
  for (const { mesh, at = [0, 0, 0], scale = 1 } of parts) {
    const base = pos.length / 3;
    for (let k = 0; k < mesh.positions.length; k += 3) pos.push(mesh.positions[k] * scale + at[0], mesh.positions[k + 1] * scale + at[1], mesh.positions[k + 2] * scale + at[2]);
    for (let k = 0; k < mesh.indices.length; k += 1) idx.push(mesh.indices[k] + base);
  }
  return meshFrom(pos, idx, { normalize: false });
};

export type PointCloud = { points: Float32Array; normals: Float32Array; count: number };

export const cloudOf = (points: ArrayLike<number> | ReadonlyArray<readonly [number, number, number]>, normal: readonly [number, number, number] = [0, 0, -1]): PointCloud => {
  const flat = typeof (points as ArrayLike<number>)[0] === 'number' ? Float32Array.from(points as ArrayLike<number>) : Float32Array.from((points as ReadonlyArray<readonly number[]>).flat());
  if (flat.length % 3 !== 0) throw new Error('matchcut: cloudOf() needs x, y, z for every point.');
  const count = flat.length / 3;
  const normals = new Float32Array(flat.length);
  for (let k = 0; k < count; k += 1) normals.set(normal, k * 3);
  return { points: flat, normals, count };
};

export const samplePoints = (mesh: Mesh, count: number, seed = 1): PointCloud => {
  const p = mesh.positions;
  const ix = mesh.indices;
  const tris = ix.length / 3;
  const cum = new Float64Array(tris);
  let total = 0;
  for (let t = 0; t < tris; t += 1) {
    const a = ix[t * 3] * 3;
    const b = ix[t * 3 + 1] * 3;
    const c = ix[t * 3 + 2] * 3;
    const ux = p[b] - p[a];
    const uy = p[b + 1] - p[a + 1];
    const uz = p[b + 2] - p[a + 2];
    const vx = p[c] - p[a];
    const vy = p[c + 1] - p[a + 1];
    const vz = p[c + 2] - p[a + 2];
    total += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
    cum[t] = total;
  }
  const r = rng(seed);
  const points = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  for (let k = 0; k < count; k += 1) {
    const target = r() * total;
    let lo = 0;
    let hi = tris - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] < target) lo = mid + 1;
      else hi = mid;
    }
    let s = r();
    let t = r();
    if (s + t > 1) {
      s = 1 - s;
      t = 1 - t;
    }
    const a = ix[lo * 3] * 3;
    const b = ix[lo * 3 + 1] * 3;
    const c = ix[lo * 3 + 2] * 3;
    for (let d = 0; d < 3; d += 1) {
      points[k * 3 + d] = p[a + d] + (p[b + d] - p[a + d]) * s + (p[c + d] - p[a + d]) * t;
      normals[k * 3 + d] = mesh.normals[a + d] + (mesh.normals[b + d] - mesh.normals[a + d]) * s + (mesh.normals[c + d] - mesh.normals[a + d]) * t;
    }
  }
  return { points, normals, count };
};

const morton = (x: number, y: number, z: number): number => {
  let code = 0;
  for (let b = 0; b < 10; b += 1) code += (((x >> b) & 1) * 1 + ((y >> b) & 1) * 2 + ((z >> b) & 1) * 4) * 8 ** b;
  return code;
};

export const spatialOrder = (cloud: PointCloud): Uint32Array => {
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of cloud.points) {
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  const s = 1023 / Math.max(hi - lo, 1e-9);
  const keys = Array.from({ length: cloud.count }, (_, k) =>
    morton(Math.round((cloud.points[k * 3] - lo) * s), Math.round((cloud.points[k * 3 + 1] - lo) * s), Math.round((cloud.points[k * 3 + 2] - lo) * s)),
  );
  return Uint32Array.from(keys.map((_, k) => k).sort((a, b) => keys[a] - keys[b]));
};

export const pairClouds = (a: PointCloud, b: PointCloud): Uint32Array => {
  const oa = spatialOrder(a);
  const ob = spatialOrder(b);
  const pair = new Uint32Array(a.count);
  for (let k = 0; k < a.count; k += 1) pair[oa[k]] = ob[Math.min(b.count - 1, Math.floor((k * b.count) / a.count))];
  return pair;
};
