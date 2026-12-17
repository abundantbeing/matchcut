import * as mc from 'matchcut';

const at = (s, p) => (q) => s([q[0] - p[0], q[1] - p[1], q[2] - p[2]]);
const E = (r, p) => at(mc.ellipsoid(r), p);
const S = (r, p) => at(mc.sphere(r), p);
const C = (a, b, r) => mc.capsule(a, b, r);
const both = (fn) => [fn(1), fn(-1)];
const blend = (k, ...parts) => parts.reduce((a, b) => mc.smoothUnion(a, b, k));
const chain = (pts, r) => pts.slice(1).map((p, k) => C(pts[k], p, r));

export const headSdf = (p = {}, o = {}) => {
  const curl = p.curl ?? 1;
  const nose = p.nose ?? 1;
  const jaw = p.jaw ?? 1;
  const brow = p.brow ?? 0;
  const skull = blend(0.03, E([0.074, 0.084, 0.094], [0, 0.03, 0.012]), E([0.066 * jaw, 0.07, 0.074], [0, -0.028, -0.016]));
  const chin = E([0.03 * jaw, 0.022, 0.026], [0, -0.09, -0.056]);
  const cheeks = both((s) => E([0.024, 0.017, 0.02], [s * 0.04, -0.012, -0.05]));
  const browRidge = C([-0.04, 0.029 + brow, -0.073], [0.04, 0.029 + brow, -0.073], 0.0085);
  let head = blend(0.016, skull, chin, ...cheeks, browRidge);
  for (const s of [1, -1]) head = mc.smoothSubtract(head, E([0.018, 0.0095, 0.013], [s * 0.03, 0.013 + brow * 0.5, -0.09]), 0.015);
  const eyes = both((s) => E([0.0145, 0.0072, 0.012], [s * 0.03, 0.012 + brow * 0.5, -0.0805]));
  const lids = both((s) => [E([0.0152, 0.0036, 0.0105], [s * 0.03, 0.0168 + brow * 0.5, -0.0812]), E([0.0125, 0.0026, 0.009], [s * 0.03, 0.0074 + brow * 0.5, -0.0808])]);
  const bridge = C([0, 0.024, -0.088], [0, -0.03, -0.103 - 0.006 * (nose - 1)], 0.0075 + 0.001 * nose);
  const tip = S(0.012 + 0.002 * (nose - 1), [0, -0.034, -0.1 - 0.006 * (nose - 1)]);
  const alae = both((s) => E([0.011, 0.0085, 0.01], [s * 0.0135, -0.039, -0.092]));
  const lipU = E([0.022, 0.0065, 0.012], [0, -0.0585, -0.084]);
  const lipL = E([0.019, 0.0075, 0.012], [0, -0.0685, -0.081]);
  const tash = both((s) => [E([0.015, 0.0055, 0.0065], [s * 0.012, -0.0505, -0.0905]), ...chain([[s * 0.023, -0.0515, -0.087], [s * 0.031, -0.047, -0.0825], [s * 0.034, -0.039 + 0.006 * (curl - 1), -0.078]], 0.0046)]);
  const ears = both((s) => E([0.009, 0.025, 0.015], [s * 0.071, 0.002, 0.012]));
  const neck = C([0, -0.06, 0.018], [0, -0.17, 0.022], 0.045);
  head = blend(0.006, head, ...eyes);
  head = blend(0.0045, head, ...lids.flat());
  head = blend(0.01, head, bridge, tip, ...alae);
  head = blend(0.005, head, lipU, lipL);
  head = mc.smoothSubtract(head, at(mc.box([0.017, 0.0009, 0.02], 0.0006), [0, -0.063, -0.092]), 0.002);
  head = blend(0.005, head, ...tash.flat());
  head = blend(0.008, head, ...ears);
  if (o.neck !== false) head = blend(0.008, head, neck);
  const knot = blend(0.01, E([0.03, 0.026, 0.03], [0.026, 0.112, 0.036]), at(mc.torus(0.024, 0.006), [0.026, 0.096, 0.036]));
  if (o.knot !== false) head = blend(0.012, head, knot);
  const hairline = (q) => mc.clamp01((q[1] - 0.04 + 0.6 * Math.max(0, q[2] + 0.02)) / 0.012);
  return (q) => {
    const d = head(q);
    const h = hairline(q);
    if (h <= 0 || o.grooves === false) return d;
    const a = Math.atan2(q[0], -q[2]);
    return d - h * (0.0015 + 0.00035 * Math.sin(a * 90 + q[1] * 40));
  };
};

export const clayHead = (p = {}, o = {}) => {
  const resolution = o.resolution ?? 160;
  return mc.sdfMesh(headSdf(p, { grooves: resolution >= 120 }), { min: [-0.1, -0.17, -0.13], max: [0.1, 0.15, 0.13], resolution });
};

export const outline = (p = {}, o = {}) => {
  const sdf = headSdf(p, { grooves: false, neck: false, knot: false });
  const rows = o.rows ?? 48;
  const top = o.top ?? 0.12;
  const bottom = o.bottom ?? -0.125;
  const side = [];
  for (let k = 0; k <= rows; k += 1) {
    const y = top + ((bottom - top) * k) / rows;
    let best = -1;
    for (let z = -0.12; z <= 0.12; z += 0.01) {
      if (sdf([0, y, z]) > 0) continue;
      let lo = 0;
      let hi = 0.11;
      for (let i = 0; i < 24; i += 1) {
        const mid = (lo + hi) / 2;
        if (sdf([mid, y, z]) < 0) lo = mid;
        else hi = mid;
      }
      best = Math.max(best, lo);
    }
    if (best >= 0) side.push([best, y]);
  }
  return [...side.map(([x, y]) => [-x, y]).reverse(), ...side];
};
