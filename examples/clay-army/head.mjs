import * as mc from 'matchcut';
const g = (x, s) => Math.exp(-((x / s) ** 2));
const cl = mc.clamp01;
const features = (p) => (u, v) => {
  const au = Math.abs(u);
  const brow = p.brow ?? 0.33;
  let d = 0;
  d += 0.006 * g(v - brow, 0.08) * g(au, 0.75);
  d -= 0.012 * g(au - 0.38, 0.22) * g(v - (brow - 0.17), 0.12);
  d += 0.009 * g(au - 0.38, 0.15) * g(v - (brow - 0.18), 0.065);
  d -= 0.0028 * g(au - 0.38, 0.16) * g(v - (brow - 0.13), 0.018);
  d += 0.0016 * g(au - 0.38, 0.12) * g(v - (brow - 0.215), 0.03);
  d += 0.0055 * g(au - 0.37, 0.1) * g(v - (brow - 0.175), 0.04);
  const t = cl((brow - 0.05 - v) / 0.55);
  const bridge = cl((brow - 0.02 - v) / 0.12);
  const nose = (p.nose ?? 1) * (v > -0.27 ? bridge * (0.003 + 0.021 * t ** 1.3) : 0.024 * g(v + 0.27, 0.05));
  d += nose * g(u, 0.14 + 0.1 * t);
  d += 0.006 * g(au - 0.2, 0.07) * g(v + 0.25, 0.05);
  const c = -0.37 + (p.curl ?? 0.9) * u * u;
  d += 0.0045 * g(v - c, 0.04) * g(au - 0.26, 0.16) * cl((au - 0.05) / 0.05);
  const m = p.mouth ?? 0;
  d += 0.006 * g(u, 0.3) * g(v + 0.46 + m, 0.035);
  d -= 0.004 * g(u, 0.24) * g(v + 0.5 + m, 0.014);
  d += 0.007 * g(u, 0.24) * g(v + 0.56 + m, 0.04);
  d -= 0.004 * g(u, 0.26) * g(v + 0.65 + m, 0.035);
  d += 0.004 * (p.cheek ?? 1) * g(au - 0.62, 0.22) * g(v + 0.02, 0.18);
  d += 0.011 * g(u, 0.32) * g(v + 0.8, 0.1);
  return d;
};
export const clayHead = (p = {}, o = {}) => {
  const seg = o.segments ?? 160;
  const rings = o.rings ?? 120;
  const F = features(p);
  const pos = [];
  const idx = [];
  for (let r = 0; r <= rings; r += 1) {
    const phi = -Math.PI / 2 + (r / rings) * Math.PI;
    const s = Math.sin(phi);
    const c = Math.cos(phi);
    const y = s > 0 ? 0.125 * s : 0.14 * s;
    const low = Math.max(0, -s);
    const a = 0.078 * c * (1 - 0.4 * low ** 1.6);
    const b = 0.098 * c * (1 - 0.12 * low ** 2);
    for (let k = 0; k <= seg; k += 1) {
      const th = (k / seg) * Math.PI * 2 - Math.PI;
      const sx = Math.sin(th);
      const cz = Math.cos(th);
      const x = a * sx;
      let z = -b * cz + 0.012;
      const front = cl((cz - 0.15) / 0.45);
      const u = x / 0.078;
      const v = y / 0.13;
      const hairline = cl((v - 0.47 + 0.25 * (1 - front)) / 0.05);
      let d = front * F(u, v) + hairline * (0.003 + 0.0006 * Math.sin(th * 90 + v * 6));
      pos.push(x + sx * d, y, z - cz * d);
    }
  }
  const stride = seg + 1;
  for (let r = 0; r < rings; r += 1) {
    for (let k = 0; k < seg; k += 1) {
      const a = r * stride + k;
      idx.push(a, a + 1, a + stride, a + 1, a + stride + 1, a + stride);
    }
  }
  const skin = mc.meshFrom(pos, idx, { normalize: false });
  const ear = mc.transformMesh(mc.sphereMesh(1, { segments: 16, rings: 10 }), ([x, y, z]) => [x * 0.008, y * 0.027, z * 0.016]);
  const knot = mc.transformMesh(mc.sphereMesh(1, { segments: 24, rings: 12 }), ([x, y, z]) => [x * 0.03, y * 0.028, z * 0.032]);
  return mc.mergeMeshes([{ mesh: skin }, { mesh: ear, at: [0.074, -0.005, 0.022] }, { mesh: ear, at: [-0.074, -0.005, 0.022] }, { mesh: knot, at: [0.032, 0.125, 0.035] }]);
};
