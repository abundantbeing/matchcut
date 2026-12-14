import * as mc from 'matchcut';
import { clayHead } from './head.mjs';

const corners = (profile) => profile.flatMap((p) => (p[2] ? [[p[0], p[1]], [p[0], p[1]]] : [[p[0], p[1]]]));
const oval = (mesh, depth) => mc.transformMesh(mesh, ([x, y, z]) => [x, y, z * depth]);

const limb = (a, b, r0, r1, segments) => {
  const tube = mc.lathe([[r0 * 0.6, 0], [r0, 0.04], [r1, 0.96], [r1 * 0.6, 1]], { segments });
  const d = mc.sub(b, a);
  const len = Math.hypot(...d);
  const up = mc.scale(d, 1 / len);
  const side = mc.normalize(Math.abs(up[1]) > 0.95 ? mc.cross(up, [1, 0, 0]) : mc.cross(up, [0, 1, 0]));
  const fwd = mc.cross(side, up);
  return mc.transformMesh(tube, ([x, y, z]) => mc.add(a, mc.add(mc.scale(up, y * len), mc.add(mc.scale(side, x), mc.scale(fwd, z)))));
};

const PLATES = Array.from({ length: 6 }, (_, k) => 0.98 + k * 0.065);
const armour = (segments) => {
  const p = [[0.27, 0.6, 1], [0.255, 0.66], [0.235, 0.8], [0.215, 0.93, 1]];
  for (const y of PLATES) p.push([0.232 + (y - 0.98) * 0.12, y, 1], [0.222 + (y - 0.98) * 0.12, y + 0.06, 1]);
  p.push([0.25, 1.38], [0.24, 1.45], [0.17, 1.5], [0.07, 1.53, 1], [0.06, 1.6, 1]);
  return oval(mc.lathe(corners(p), { segments }), 0.68);
};

export const soldierMesh = (p = {}, o = {}) => {
  const seg = o.segments ?? 48;
  const near = seg >= 40;
  const lean = p.lean ?? 0;
  const parts = [
    { mesh: mc.boxMesh([0.62, 0.08, 0.5], [0, 0.04, 0]) },
    { mesh: limb([-0.1, 0.08, 0], [-0.11, 0.66, 0], 0.085, 0.075, seg / 2) },
    { mesh: limb([0.1, 0.08, 0], [0.11, 0.66, 0], 0.085, 0.075, seg / 2) },
    { mesh: mc.boxMesh([0.12, 0.06, 0.2], [-0.1, 0.11, -0.04]) },
    { mesh: mc.boxMesh([0.12, 0.06, 0.2], [0.1, 0.11, -0.04]) },
    { mesh: armour(seg) },
    { mesh: limb([-0.25, 1.4, 0], [-0.3, 1.1, -0.02], 0.07, 0.062, seg / 2) },
    { mesh: limb([-0.3, 1.1, -0.02], [-0.12, 0.98 + lean, -0.17], 0.062, 0.05, seg / 2) },
    { mesh: limb([0.25, 1.4, 0], [0.3, 1.1, -0.02], 0.07, 0.062, seg / 2) },
    { mesh: limb([0.3, 1.1, -0.02], [0.12, 0.98 - lean, -0.17], 0.062, 0.05, seg / 2) },
    { mesh: mc.sphereMesh(0.05, { segments: 12, rings: 8 }), at: [-0.1, 0.97 + lean, -0.18] },
    { mesh: mc.sphereMesh(0.05, { segments: 12, rings: 8 }), at: [0.1, 0.97 - lean, -0.18] },
  ];
  const head = clayHead(p, { segments: near ? 140 : Math.max(24, seg), rings: near ? 110 : Math.max(18, Math.round(seg * 0.75)) });
  parts.push({ mesh: mc.transformMesh(head, ([x, y, z]) => [x * 1.05, y * 1.05 + 1.74, z * 1.05 - 0.01]) });
  return mc.mergeMeshes(parts);
};

export const MOULDS = Array.from({ length: 8 }, (_, k) => ({
  brow: 0.3 + 0.06 * mc.hash(k, 21, 1),
  nose: 0.8 + 0.45 * mc.hash(k, 21, 2),
  curl: 0.4 + 1.1 * mc.hash(k, 21, 3),
  mouth: -0.03 + 0.06 * mc.hash(k, 21, 4),
  cheek: 0.6 + 0.9 * mc.hash(k, 21, 5),
  lean: 0.05 * (mc.hash(k, 21, 6) - 0.5),
}));
