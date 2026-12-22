import { createCanvas as makeCanvas, Path2D } from '@napi-rs/canvas';
import { art, svgLayer } from './art.mjs';
const sheetLayout = [
  [280, 297],
  [740, 297],
  [1200, 297],
  [280, 753],
  [740, 753],
  [1200, 753],
];
const dieColor = '#e92573';
const outlines = new Map();
function simplify(points, epsilon) {
  if (points.length <= 2) return points;
  const [x, y] = points[0],
    [u, v] = points[points.length - 1],
    lon = u - x,
    lat = v - y,
    l = lon * lon + lat * lat || 1;
  let far = 0,
    winner = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const [a, b] = points[i],
      d = Math.max(0, Math.min(1, ((a - x) * lon + (b - y) * lat) / l)),
      d2 = (a - x - d * lon) ** 2 + (b - y - d * lat) ** 2;
    if (d2 > far) {
      far = d2;
      winner = i;
    }
  }
  if (far <= epsilon * epsilon) return [points[0], points[points.length - 1]];
  return simplify(points.slice(0, winner + 1), epsilon)
    .slice(0, -1)
    .concat(simplify(points.slice(winner), epsilon));
}
function offset(idx, edge) {
  if (!Number.isInteger(idx) || !art[idx] || !Number.isInteger(edge) || edge < 1 || edge > 4)
    throw new RangeError('Choose one of three designs and a 1 to 4 mm border');
  const k = idx + ':' + edge;
  if (outlines.has(k)) return outlines.get(k);
  const n = 1024,
    tile = makeCanvas(n, n),
    d = tile.getContext('2d');
  d.translate(512, 512);
  d.scale(1.7, 1.7);
  d.translate(-240, -240);
  d.lineJoin = 'round';
  d.lineCap = 'round';
  for (const z of art[idx]) {
    if (!z.path) z.path = new Path2D(z.d);
    d.save();
    if (z.t) {
      d.translate(480, 0);
      d.scale(-1, 1);
    }
    if (z.f !== 'none') d.fill(z.path);
    d.lineWidth = z.w + (2 * edge * 10) / 0.85;
    d.stroke(z.path);
    d.restore();
  }
  const p = d.getImageData(0, 0, n, n).data;
  const links = new Map();
  let first;
  for (let y = 1; y < n - 1; y++)
    for (let q = y * n + 1; q < (y + 1) * n - 1; q++)
      if (p[q * 4 + 3] > 127) {
        if (first === undefined) first = q;
        if (p[(q - n) * 4 + 3] < 128) links.set(q, q + 1);
        if (p[(q + 1) * 4 + 3] < 128) links.set(q + 1, q + 1 + n);
        if (p[(q + n) * 4 + 3] < 128) links.set(q + n + 1, q + n);
        if (p[(q - 1) * 4 + 3] < 128) links.set(q + n, q);
      }
  let q = first,
    pts = [];
  do {
    pts.push([((q % n) - 512) / 1.7 + 240, (Math.floor(q / n) - 512) / 1.7 + 240]);
    q = links.get(q);
    if (q === undefined || pts.length > links.size) throw Error('Open boundary');
  } while (q !== first);
  const mid = pts.length >> 1;
  pts = simplify(pts.slice(0, mid + 1), 0.78)
    .slice(0, -1)
    .concat(simplify(pts.slice(mid).concat([pts[0]]), 0.78).slice(0, -1));
  const avg = (p, q) => p.map((a, i) => +((a + q[i]) * 0.5).toFixed(2)).join(' ');
  let data = 'M' + avg(pts.at(-1), pts[0]);
  pts.forEach((v, i) => {
    data += 'Q' + v.map((x) => +x.toFixed(2)).join(' ') + ' ' + avg(v, pts[(i + 1) % pts.length]);
  });
  const obj = { d: data + 'Z', pts };
  outlines.set(k, obj);
  return obj;
}
const idsFor = (idx, count) => Array.from({ length: count }, (_, i) => (i + idx + (i >= 3 ? 1 : 0)) % 3);
function printSheet(idx, edge, count = 6, layer = 'both') {
  if (count !== 1 && count !== 6) throw new RangeError('Choose one sticker or a sheet of six');
  if (!['ink', 'cut', 'both'].includes(layer)) throw new RangeError('Use ink, cut or both');
  if (!Number.isInteger(idx) || !art[idx]) throw new RangeError('Choose one of three designs');
  const ids = idsFor(idx, count),
    at = count === 1 ? [[740, 525]] : sheetLayout;
  const group = (id, fn) =>
    '<g id="' +
    id +
    '">' +
    ids
      .map((n, i) => '<g transform="translate(' + at[i].join(' ') + ') scale(.85) translate(-240 -240)">' + fn(n) + '</g>')
      .join('') +
    '</g>';
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="148mm" height="105mm" viewBox="0 0 1480 1050"><title>Peel Press • ' +
    count +
    ' up</title>' +
    (layer === 'cut' ? '' : group('Artwork', svgLayer)) +
    (layer === 'ink'
      ? ''
      : group(
          'CutContour',
          (n) => '<path d="' + offset(n, edge).d + '" fill="none" stroke="' + dieColor + '" stroke-width="1.5"/>'
        )) +
    '</svg>'
  );
}

export { offset, printSheet };
