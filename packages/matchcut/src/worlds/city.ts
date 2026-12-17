import { basis, ray, type Basis, type Cam } from '../camera/camera.js';
import { MAT, type Field } from '../field/field.js';
import { hash } from '../math/hash.js';
import { dot, type V3 } from '../math/vec.js';

export type CityOptions = {
  size?: number;
  block?: number;
  street?: number;
  maxHeight?: number;
  seed?: number;
  gain?: number;
  windows?: number;
  fog?: number;
  sun?: V3;
  heightAt?: (bx: number, bz: number) => number;
  hot?: (bx: number, bz: number) => number;
  maxSteps?: number;
};

const defaultHeight = (seed: number, maxHeight: number) => (bx: number, bz: number): number => {
  const r = hash(bx, bz, seed);
  const centre = Math.exp(-(bx * bx + bz * bz) / 260);
  return (0.4 + r ** 3 * maxHeight) * (0.35 + centre);
};

export const city = (f: Field, cam: Cam | Basis, opts: CityOptions = {}): void => {
  const b = 'forward' in cam ? cam : basis(cam, f.width, f.height);
  const half = (opts.size ?? 60) / 2;
  const block = opts.block ?? 1;
  const street = opts.street ?? 0.28;
  const gain = opts.gain ?? 1;
  const fog = opts.fog ?? 0.025;
  const sun = opts.sun ?? [-0.5, 0.8, -0.3];
  const heightAt = opts.heightAt ?? defaultHeight(opts.seed ?? 11, opts.maxHeight ?? 7);
  const hot = opts.hot;
  const windows = opts.windows ?? 0.6;
  const maxSteps = opts.maxSteps ?? 220;
  if (gain <= 0) return;
  const cache = new Map<number, number>();
  const heightOf = (bx: number, bz: number): number => {
    const key = (bx + 4096) * 8192 + (bz + 4096);
    let h = cache.get(key);
    if (h === undefined) {
      h = Math.abs(bx * block) > half || Math.abs(bz * block) > half ? 0 : heightAt(bx, bz);
      cache.set(key, h);
    }
    return h;
  };
  const inset = street / 2;
  for (let row = 0; row < f.rows; row += 1) {
    for (let col = 0; col < f.cols; col += 1) {
      const i = row * f.cols + col;
      const rd = ray(b, (col + 0.5) * f.sampleW, (row + 0.5) * f.sampleH);
      const ox = b.pos[0] / block;
      const oy = b.pos[1];
      const oz = b.pos[2] / block;
      const dx = rd[0] / block;
      const dz = rd[2] / block;
      let bx = Math.floor(ox);
      let bz = Math.floor(oz);
      const stepX = dx > 0 ? 1 : -1;
      const stepZ = dz > 0 ? 1 : -1;
      const tdx = Math.abs(dx) < 1e-9 ? Infinity : Math.abs(1 / dx);
      const tdz = Math.abs(dz) < 1e-9 ? Infinity : Math.abs(1 / dz);
      let tmx = Math.abs(dx) < 1e-9 ? Infinity : ((dx > 0 ? bx + 1 - ox : ox - bx) * tdx);
      let tmz = Math.abs(dz) < 1e-9 ? Infinity : ((dz > 0 ? bz + 1 - oz : oz - bz) * tdz);
      let t = 0;
      let hit = false;
      let nx = 0;
      let ny = 0;
      let nz = 0;
      let hx = 0;
      let hy = 0;
      let hz = 0;
      let hb = 0;
      let hbz = 0;
      for (let s = 0; s < maxSteps; s += 1) {
        const tNext = Math.min(tmx, tmz);
        const h = heightOf(bx, bz);
        if (h > 0) {
          const x0 = bx + inset;
          const x1 = bx + 1 - inset;
          const z0 = bz + inset;
          const z1 = bz + 1 - inset;
          let tn = t;
          let tf = tNext;
          let axis = -1;
          if (Math.abs(dx) > 1e-9) {
            const ta = (x0 - ox) / dx;
            const tb = (x1 - ox) / dx;
            const lo = Math.min(ta, tb);
            if (lo > tn) {
              tn = lo;
              axis = 0;
            }
            tf = Math.min(tf, Math.max(ta, tb));
          } else if (ox < x0 || ox > x1) tf = -1;
          if (Math.abs(dz) > 1e-9) {
            const ta = (z0 - oz) / dz;
            const tb = (z1 - oz) / dz;
            const lo = Math.min(ta, tb);
            if (lo > tn) {
              tn = lo;
              axis = 2;
            }
            tf = Math.min(tf, Math.max(ta, tb));
          } else if (oz < z0 || oz > z1) tf = -1;
          if (tn <= tf) {
            const yIn = oy + rd[1] * tn;
            const yOut = oy + rd[1] * tf;
            if (yIn <= h && yIn >= 0) {
              hit = true;
              t = tn;
              nx = axis === 0 ? -stepX : 0;
              nz = axis === 2 ? -stepZ : 0;
              ny = 0;
            } else if (yIn > h && yOut <= h && rd[1] < 0) {
              hit = true;
              t = (h - oy) / rd[1];
              nx = 0;
              ny = 1;
              nz = 0;
            }
            if (hit) {
              hx = ox + dx * t;
              hy = oy + rd[1] * t;
              hz = oz + dz * t;
              hb = bx;
              hbz = bz;
              break;
            }
          }
        }
        if (rd[1] < 0 && oy + rd[1] * tNext < 0) {
          const tg = -oy / rd[1];
          if (tg >= t) {
            t = tg;
            hx = ox + dx * t;
            hz = oz + dz * t;
            hy = 0;
            nx = 0;
            ny = 1;
            nz = 0;
            hb = bx;
            hbz = bz;
            hit = true;
            break;
          }
        }
        if (tmx < tmz) {
          t = tmx;
          tmx += tdx;
          bx += stepX;
        } else {
          t = tmz;
          tmz += tdz;
          bz += stepZ;
        }
        if (Math.abs(bx * block) > half + block * 2 && Math.abs(bz * block) > half + block * 2) break;
      }
      if (!hit) continue;
      const world: V3 = [rd[0] * t, rd[1] * t, rd[2] * t];
      const depth = dot(world, b.forward);
      if (depth >= f.z[i]) continue;
      const fogK = Math.exp(-fog * depth);
      const diffuse = Math.max(0, nx * sun[0] + ny * sun[1] + nz * sun[2]);
      let lum: number;
      let mat: number = MAT.ink;
      if (hy <= 0.001 && ny === 1) {
        const gx = hx - Math.floor(hx);
        const gz = hz - Math.floor(hz);
        const onStreet = gx < inset || gx > 1 - inset || gz < inset || gz > 1 - inset;
        lum = onStreet ? 0.1 : 0.05;
        mat = onStreet ? MAT.grid : MAT.deep;
      } else if (ny === 1) {
        lum = 0.32 + diffuse * 0.4;
      } else {
        lum = 0.14 + diffuse * 0.55;
        const u = nx !== 0 ? hz : hx;
        const wx = Math.floor(u * 6);
        const wy = Math.floor(hy * 3);
        const lit = hash(wx + hb * 7, wy, hbz * 13) < 0.28 * windows;
        if (lit && (u * 6) % 1 > 0.25 && (hy * 3) % 1 > 0.3) {
          lum += 0.55;
          mat = MAT.accent;
        }
      }
      const heat = hot ? hot(hb, hbz) : 0;
      if (heat > 0) {
        lum += heat;
        mat = MAT.danger;
      }
      f.lum[i] = lum * fogK * gain;
      f.mat[i] = mat;
      f.z[i] = depth;
    }
  }
};
