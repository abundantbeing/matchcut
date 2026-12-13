import { basis as camBasis, type Basis, type Cam } from '../camera/camera.js';
import { MAT, type Field } from '../field/field.js';
import { ease, clamp01 } from '../math/ease.js';
import { hash } from '../math/hash.js';
import { normalize, type V3 } from '../math/vec.js';
import type { Mesh, PointCloud } from './mesh.js';

export type Pose = { at?: V3; rotate?: V3; scale?: number };

export type MeshLight = {
  key?: V3;
  keyGain?: number;
  back?: V3;
  backGain?: number;
  ambient?: number;
  specular?: number;
  fog?: number;
};

export type Sweep = { axis: V3; at: number; width: number; gain?: number };

export type Clip = { normal: V3; offset: number; edge?: number; edgeGain?: number; edgeMat?: number };

export type MeshDrawOptions = {
  pose?: Pose;
  mat?: number;
  gain?: number;
  light?: MeshLight;
  sweep?: Sweep;
  clip?: Clip;
  wire?: number;
};

export const DEFAULT_LIGHT: Required<MeshLight> = {
  key: [-0.55, 0.55, -0.35],
  keyGain: 0.55,
  back: [0.35, 0.45, 1],
  backGain: 1.25,
  ambient: 0.035,
  specular: 0.35,
  fog: 0.02,
};

const basisOf = (f: Field, cam: Cam | Basis): Basis => ('forward' in cam ? cam : camBasis(cam, f.width, f.height));

const poseFn = (pose: Pose = {}) => {
  const [rx, ry, rz] = pose.rotate ?? [0, 0, 0];
  const s = pose.scale ?? 1;
  const [tx, ty, tz] = pose.at ?? [0, 0, 0];
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);
  const rot = (x: number, y: number, z: number): [number, number, number] => {
    const x1 = x * cz - y * sz;
    const y1 = x * sz + y * cz;
    const y2 = y1 * cx - z * sx;
    const z2 = y1 * sx + z * cx;
    return [x1 * cy + z2 * sy, y2, -x1 * sy + z2 * cy];
  };
  return {
    point: (x: number, y: number, z: number): [number, number, number] => {
      const r = rot(x * s, y * s, z * s);
      return [r[0] + tx, r[1] + ty, r[2] + tz];
    },
    normal: rot,
  };
};

export const posePoint = (pose: Pose, p: V3): V3 => poseFn(pose).point(p[0], p[1], p[2]);

type Shading = {
  key: V3;
  back: V3;
  keyGain: number;
  backGain: number;
  ambient: number;
  specular: number;
  fog: number;
};

const shadingOf = (l: MeshLight = {}): Shading => ({
  key: normalize(l.key ?? DEFAULT_LIGHT.key),
  back: normalize(l.back ?? DEFAULT_LIGHT.back),
  keyGain: l.keyGain ?? DEFAULT_LIGHT.keyGain,
  backGain: l.backGain ?? DEFAULT_LIGHT.backGain,
  ambient: l.ambient ?? DEFAULT_LIGHT.ambient,
  specular: l.specular ?? DEFAULT_LIGHT.specular,
  fog: l.fog ?? DEFAULT_LIGHT.fog,
});

const shadeAt = (s: Shading, nx: number, ny: number, nz: number, vx: number, vy: number, vz: number, depth: number): number => {
  let nl = Math.hypot(nx, ny, nz) || 1;
  nx /= nl;
  ny /= nl;
  nz /= nl;
  let nv = nx * vx + ny * vy + nz * vz;
  if (nv < 0) {
    nx = -nx;
    ny = -ny;
    nz = -nz;
    nv = -nv;
  }
  const diff = Math.max(0, nx * s.key[0] + ny * s.key[1] + nz * s.key[2]);
  const edge = (1 - nv) ** 1.6;
  const back = Math.max(0, nx * s.back[0] + ny * s.back[1] + nz * s.back[2]) * edge;
  const hx = s.key[0] + vx;
  const hy = s.key[1] + vy;
  const hz = s.key[2] + vz;
  nl = Math.hypot(hx, hy, hz) || 1;
  const spec = Math.max(0, (nx * hx + ny * hy + nz * hz) / nl) ** 40;
  const lit = s.ambient + diff * s.keyGain + back * s.backGain + spec * s.specular;
  return lit * Math.exp(-s.fog * depth);
};

export const drawMesh = (f: Field, cam: Cam | Basis, mesh: Mesh, o: MeshDrawOptions = {}): void => {
  const b = basisOf(f, cam);
  const gain = o.gain ?? 1;
  if (gain <= 0) return;
  const mat = o.mat ?? MAT.ink;
  const s = shadingOf(o.light);
  const pf = poseFn(o.pose);
  const n = mesh.positions.length / 3;
  const wx = new Float32Array(n);
  const wy = new Float32Array(n);
  const wz = new Float32Array(n);
  const sx = new Float32Array(n);
  const sy = new Float32Array(n);
  const sd = new Float32Array(n);
  const nx = new Float32Array(n);
  const ny = new Float32Array(n);
  const nz = new Float32Array(n);
  for (let v = 0; v < n; v += 1) {
    const p = pf.point(mesh.positions[v * 3], mesh.positions[v * 3 + 1], mesh.positions[v * 3 + 2]);
    const q = pf.normal(mesh.normals[v * 3], mesh.normals[v * 3 + 1], mesh.normals[v * 3 + 2]);
    wx[v] = p[0];
    wy[v] = p[1];
    wz[v] = p[2];
    nx[v] = q[0];
    ny[v] = q[1];
    nz[v] = q[2];
    const dx = p[0] - b.pos[0];
    const dy = p[1] - b.pos[1];
    const dz = p[2] - b.pos[2];
    const depth = dx * b.forward[0] + dy * b.forward[1] + dz * b.forward[2];
    sd[v] = depth;
    if (depth > 0.02) {
      sx[v] = (b.cx + (b.focal * (dx * b.right[0] + dy * b.right[1] + dz * b.right[2])) / depth) / f.sampleW - 0.5;
      sy[v] = (b.cy - (b.focal * (dx * b.up[0] + dy * b.up[1] + dz * b.up[2])) / depth) / f.sampleH - 0.5;
    }
  }
  const sweep = o.sweep ? { axis: normalize(o.sweep.axis), at: o.sweep.at, width: Math.max(1e-4, o.sweep.width), gain: o.sweep.gain ?? 1.2 } : null;
  const clip = o.clip ? { normal: normalize(o.clip.normal), offset: o.clip.offset, edge: o.clip.edge ?? 0.02, edgeGain: o.clip.edgeGain ?? 1.6, edgeMat: o.clip.edgeMat ?? mat } : null;
  const ix = mesh.indices;
  for (let t = 0; t < ix.length; t += 3) {
    const a = ix[t];
    const c1 = ix[t + 1];
    const c2 = ix[t + 2];
    if (sd[a] <= 0.02 || sd[c1] <= 0.02 || sd[c2] <= 0.02) continue;
    const x0 = sx[a];
    const y0 = sy[a];
    const x1 = sx[c1];
    const y1 = sy[c1];
    const x2 = sx[c2];
    const y2 = sy[c2];
    const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
    if (Math.abs(area) < 1e-9) continue;
    const minX = Math.max(0, Math.ceil(Math.min(x0, x1, x2)));
    const maxX = Math.min(f.cols - 1, Math.floor(Math.max(x0, x1, x2)));
    const minY = Math.max(0, Math.ceil(Math.min(y0, y1, y2)));
    const maxY = Math.min(f.rows - 1, Math.floor(Math.max(y0, y1, y2)));
    if (minX > maxX || minY > maxY) continue;
    const iz0 = 1 / sd[a];
    const iz1 = 1 / sd[c1];
    const iz2 = 1 / sd[c2];
    for (let py = minY; py <= maxY; py += 1) {
      for (let px = minX; px <= maxX; px += 1) {
        let w0 = ((x1 - px) * (y2 - py) - (x2 - px) * (y1 - py)) / area;
        let w1 = ((x2 - px) * (y0 - py) - (x0 - px) * (y2 - py)) / area;
        let w2 = 1 - w0 - w1;
        if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) continue;
        const iz = w0 * iz0 + w1 * iz1 + w2 * iz2;
        const depth = 1 / iz;
        const i = py * f.cols + px;
        if (depth >= f.z[i]) continue;
        w0 = (w0 * iz0) / iz;
        w1 = (w1 * iz1) / iz;
        w2 = 1 - w0 - w1;
        const X = w0 * wx[a] + w1 * wx[c1] + w2 * wx[c2];
        const Y = w0 * wy[a] + w1 * wy[c1] + w2 * wy[c2];
        const Z = w0 * wz[a] + w1 * wz[c1] + w2 * wz[c2];
        let m = mat;
        let edgeLift = 0;
        if (clip) {
          const d = X * clip.normal[0] + Y * clip.normal[1] + Z * clip.normal[2] - clip.offset;
          if (d > 0) continue;
          if (d > -clip.edge) {
            edgeLift = clip.edgeGain * (1 + d / clip.edge);
            m = clip.edgeMat;
          }
        }
        if (o.wire) {
          const e = Math.min(w0, w1, w2);
          if (e > o.wire) continue;
        }
        let vx = b.pos[0] - X;
        let vy = b.pos[1] - Y;
        let vz = b.pos[2] - Z;
        const vl = Math.hypot(vx, vy, vz) || 1;
        vx /= vl;
        vy /= vl;
        vz /= vl;
        let lum = shadeAt(s, w0 * nx[a] + w1 * nx[c1] + w2 * nx[c2], w0 * ny[a] + w1 * ny[c1] + w2 * ny[c2], w0 * nz[a] + w1 * nz[c1] + w2 * nz[c2], vx, vy, vz, depth);
        if (sweep) {
          const d = (X * sweep.axis[0] + Y * sweep.axis[1] + Z * sweep.axis[2] - sweep.at) / sweep.width;
          lum += sweep.gain * Math.exp(-d * d) * (0.35 + lum);
        }
        f.z[i] = depth;
        f.lum[i] = (lum + edgeLift) * gain;
        f.mat[i] = m;
      }
    }
  }
};

export type CloudDrawOptions = {
  pose?: Pose;
  mat?: number;
  gain?: number;
  size?: number;
  light?: MeshLight;
  positions?: Float32Array;
  alpha?: (k: number) => number;
  emissive?: boolean;
  maxRadius?: number;
};

export const drawCloud = (f: Field, cam: Cam | Basis, cloud: PointCloud, o: CloudDrawOptions = {}): void => {
  const b = basisOf(f, cam);
  const gain = o.gain ?? 1;
  if (gain <= 0) return;
  const mat = o.mat ?? MAT.ink;
  const s = shadingOf(o.light);
  const pf = poseFn(o.pose);
  const src = o.positions ?? cloud.points;
  const size = o.size ?? 0.006;
  for (let k = 0; k < cloud.count; k += 1) {
    const al = o.alpha ? o.alpha(k) : 1;
    if (al <= 0) continue;
    const p = pf.point(src[k * 3], src[k * 3 + 1], src[k * 3 + 2]);
    const dx = p[0] - b.pos[0];
    const dy = p[1] - b.pos[1];
    const dz = p[2] - b.pos[2];
    const depth = dx * b.forward[0] + dy * b.forward[1] + dz * b.forward[2];
    if (depth <= 0.05) continue;
    const X = (b.cx + (b.focal * (dx * b.right[0] + dy * b.right[1] + dz * b.right[2])) / depth) / f.sampleW;
    const Y = (b.cy - (b.focal * (dx * b.up[0] + dy * b.up[1] + dz * b.up[2])) / depth) / f.sampleH;
    const q = pf.normal(cloud.normals[k * 3], cloud.normals[k * 3 + 1], cloud.normals[k * 3 + 2]);
    const vl = Math.hypot(dx, dy, dz) || 1;
    const lum = (o.emissive ? Math.exp(-s.fog * depth) : shadeAt(s, q[0], q[1], q[2], -dx / vl, -dy / vl, -dz / vl, depth)) * gain * al;
    const r = Math.min(o.maxRadius ?? Infinity, Math.max(0.5, (b.focal * size) / depth / f.sampleW));
    const c0 = Math.max(0, Math.floor(X - r));
    const c1 = Math.min(f.cols - 1, Math.floor(X + r));
    const r0 = Math.max(0, Math.floor(Y - r));
    const r1 = Math.min(f.rows - 1, Math.floor(Y + r));
    for (let row = r0; row <= r1; row += 1) {
      for (let col = c0; col <= c1; col += 1) {
        const ddx = col + 0.5 - X;
        const ddy = row + 0.5 - Y;
        if (ddx * ddx + ddy * ddy > r * r + 0.25) continue;
        const i = row * f.cols + col;
        if (depth >= f.z[i]) continue;
        f.z[i] = depth;
        f.lum[i] = lum;
        f.mat[i] = mat;
      }
    }
  }
};

export type ScatterOptions = { center?: V3; force?: number; swirl?: number; gravity?: number; seed?: number; spread?: number; delay?: V3 };

export const scatterCloud = (cloud: PointCloud, t: number, o: ScatterOptions = {}, out = new Float32Array(cloud.points.length)): Float32Array => {
  const c = o.center ?? [0, 0, 0];
  const force = o.force ?? 2.4;
  const swirl = o.swirl ?? 1.2;
  const grav = o.gravity ?? 0;
  const seed = o.seed ?? 7;
  const spread = o.spread ?? 0.35;
  const delayAxis = o.delay ? normalize(o.delay) : null;
  for (let k = 0; k < cloud.count; k += 1) {
    const px = cloud.points[k * 3];
    const py = cloud.points[k * 3 + 1];
    const pz = cloud.points[k * 3 + 2];
    const lag = delayAxis ? clamp01(0.5 + 0.5 * (px * delayAxis[0] + py * delayAxis[1] + pz * delayAxis[2])) * 0.5 : 0;
    const u = ease.out(clamp01((t - lag) / (1 - lag)));
    const dx = px - c[0];
    const dy = py - c[1];
    const dz = pz - c[2];
    const d = Math.hypot(dx, dy, dz) || 1;
    const jitter = 1 + spread * (hash(k, seed) * 2 - 1);
    const reach = force * jitter * u;
    const ang = swirl * u * (0.5 + hash(k, seed, 3));
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const ox = dx / d;
    const oz = dz / d;
    out[k * 3] = px + (ox * ca - oz * sa) * reach + (hash(k, seed, 5) - 0.5) * reach * 0.3;
    out[k * 3 + 1] = py + (dy / d) * reach + (hash(k, seed, 6) - 0.5) * reach * 0.3 - grav * u * u;
    out[k * 3 + 2] = pz + (ox * sa + oz * ca) * reach + (hash(k, seed, 7) - 0.5) * reach * 0.3;
  }
  return out;
};

export type MorphCloudOptions = { lift?: number; seed?: number; stagger?: number; axis?: V3 };

export const morphCloud = (a: PointCloud, b: PointCloud, pair: Uint32Array, t: number, o: MorphCloudOptions = {}, out = new Float32Array(a.points.length)): Float32Array => {
  const lift = o.lift ?? 0.35;
  const seed = o.seed ?? 11;
  const stagger = o.stagger ?? 0.35;
  const axis = o.axis ? normalize(o.axis) : ([0, 1, 0] as V3);
  for (let k = 0; k < a.count; k += 1) {
    const j = pair[k];
    const ax = a.points[k * 3];
    const ay = a.points[k * 3 + 1];
    const az = a.points[k * 3 + 2];
    const order = clamp01(0.5 + 0.5 * (ax * axis[0] + ay * axis[1] + az * axis[2]));
    const lag = stagger * (0.6 * order + 0.4 * hash(k, seed));
    const u = ease.inOut(clamp01((t - lag) / Math.max(1e-6, 1 - stagger)));
    const arc = Math.sin(u * Math.PI) * lift;
    out[k * 3] = ax + (b.points[j * 3] - ax) * u + (hash(k, seed, 1) - 0.5) * arc;
    out[k * 3 + 1] = ay + (b.points[j * 3 + 1] - ay) * u + (hash(k, seed, 2) - 0.5) * arc;
    out[k * 3 + 2] = az + (b.points[j * 3 + 2] - az) * u + (hash(k, seed, 3) - 0.5) * arc;
  }
  return out;
};
