const mix = (a, b, t) => a + (b - a) * t;
const rng = (seed) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const X = [0, 214, 439, 631, 849],
  Y = [0, 203, 401, 598];
const intersections = Y.flatMap((y) => X.map((x) => [x, y]));
const distances = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const neighbors = intersections.map(([x, y], id) =>
  [id + 1, id - 1, id - X.length, id + X.length].filter(
    (n) => intersections[n] && (intersections[n][0] === x || intersections[n][1] === y)
  )
);
const blocks = [];
const rand = rng(484);
const levels = [
  [0.68, 1.24, 0.52, 1.02],
  [1.13, 1.26, 0.98, 1.25],
  [0.25, 0.25, 0.2, 0.26],
];
const dividedLots = [
  [0, 0, 0, 0],
  [1, 1, 1, 1],
  [0, 0, 0, 0],
];
const rectangle = (i, j) => {
  const l = X[i] ?? (i < 0 ? i * 205 : X[4] + (i - 4) * 205),
    t = Y[j] ?? (j < 0 ? j * 210 : Y[3] + (j - 3) * 210);
  const w = (X[i + 1] ?? l + 205) - l,
    h = (Y[j + 1] ?? t + 210) - t;
  return [l, t, w, h];
};
for (let j = -4; j <= 6; j++)
  for (let i = -5; i < 4; i++) {
    const [l, t, w, h] = rectangle(i, j),
      z = levels[j]?.[i] ?? 0.42 + rand() * 0.84;
    const inset = 33 + Math.floor(rand() * 10);
    const gap = 11 + Math.floor(rand() * 16);
    const y = t + inset,
      hh = h - 2 * inset,
      ww = w - inset * 2;
    const split = rand() < 0.52 || dividedLots[j]?.[i];
    const facadeSeed = Math.floor(rand() * 1e7);
    const box = (x, y, w, h, z) => blocks.push({ x, y, w, h, z, facadeSeed });
    if (split) {
      const k = 0.38 + rand() * 0.23;
      box(l + inset, y, ww * k - gap / 2, hh, z);
      box(l + inset + ww * k + gap / 2, y, ww * (1 - k) - gap / 2, hh, z * 0.92);
    } else box(l + inset, y, ww, hh, z);
  }
function sun(hour) {
  const angle = ((hour - 9) * Math.PI) / 7 - 0.72;
  const scale = 0.65 + Math.abs(hour - 12) * 0.17;
  return [Math.sin(-angle) * 70 * scale, -Math.cos(angle) * 95 * scale];
}
function cast(hour) {
  const [dx, dy] = sun(hour);
  return blocks.map((b) => {
    const a = dx * b.z,
      d = dy * b.z,
      x = b.x,
      y = b.y,
      w = b.w,
      h = b.h,
      l = x + Math.min(a, 0),
      u = y + Math.min(d, 0),
      rr = x + w + Math.max(a, 0),
      bb = y + h + Math.max(d, 0);
    const poly =
      (a < 0) === (d < 0)
        ? [
            [l, u],
            [rr - Math.abs(a), u],
            [rr, u + Math.abs(d)],
            [rr, bb],
            [l + Math.abs(a), bb],
            [l, bb - Math.abs(d)],
          ]
        : [
            [l, u + Math.abs(d)],
            [l + Math.abs(a), u],
            [rr, u],
            [rr, bb - Math.abs(d)],
            [rr - Math.abs(a), bb],
            [l, bb],
          ];
    return { l, u, rr, bb, poly };
  });
}
function covered([x, y], polys) {
  for (const p of polys) {
    if (x < p.l || x > p.rr || y < p.u || y > p.bb) continue;
    let pass = true;
    for (let i = 0; i < 6; i++) {
      const [ax, ay] = p.poly[i],
        [bx, by] = p.poly[(i + 1) % 6];
      if ((bx - ax) * (y - ay) - (by - ay) * (x - ax) < 0) {
        pass = false;
        break;
      }
    }
    if (pass) return true;
  }
  return false;
}
function street(hour) {
  if (!Number.isFinite(hour)) throw new RangeError('Choose a numeric departure time');
  const shades = cast(hour);
  const nearby = shades.filter((s) => s.l < 850 && s.rr >= 0 && s.u < 600 && s.bb >= 0);
  const edges = {};
  for (const [a, links] of neighbors.entries())
    for (const b of links) {
      if (a > b) continue;
      const p = intersections[a],
        e = intersections[b];
      const n = Math.ceil(distances(p, e) / 3);
      let count = 0;
      for (let i = 0; i < n; i++)
        if (covered([mix(p[0], e[0], (i + 0.5) / n), mix(p[1], e[1], (i + 0.5) / n)], nearby)) count++;
      const length = distances(p, e);
      edges[a + '-' + b] = edges[b + '-' + a] = { length, shade: (count / n) * length };
    }
  return { hour, edges, shades };
}
function route({ edges }, mode, dest = 14, origin = 10) {
  if (
    !Object.hasOwn(intersections, dest) ||
    !Number.isInteger(dest) ||
    !Object.hasOwn(intersections, origin) ||
    !Number.isInteger(origin) ||
    dest === origin
  )
    throw new RangeError('Choose two different intersections');
  if (mode !== 'shade' && mode !== 'fast') throw new RangeError('Use fast or shade');
  const dist = intersections.map(() => Infinity),
    prev = [],
    open = new Set(intersections.keys());
  dist[origin] = 0;
  while (open.size) {
    const a = [...open].reduce((a, b) => (dist[b] < dist[a] ? b : a));
    if (a === dest) break;
    open.delete(a);
    for (const b of neighbors[a]) {
      const { length, shade } = edges[a + '-' + b];
      const alt = dist[a] + length + (mode === 'shade' ? 5.4 : 0) * (length - shade);
      if (alt < dist[b]) {
        dist[b] = alt;
        prev[b] = a;
      }
    }
  }
  const ids = [dest];
  let total = 0,
    under = 0;
  while (ids[0] !== origin) {
    const a = ids[0],
      b = prev[a];
    const { length, shade } = edges[a + '-' + b];
    total += length;
    under += shade;
    ids.unshift(b);
  }
  return {
    ids,
    coverage: Math.round((100 * under) / total),
    minutes: Math.round(total / 110),
    length: total,
    path: ids.map((i) => intersections[i]),
  };
}

export { route, street, intersections, neighbors };
