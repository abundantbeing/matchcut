import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';

const ring = 96;
const pitch = 0.7;
const samplesPerTurn = 440;
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const orbit = (teeth, eye, phase) => {
  const centre = (ring - teeth) * pitch;
  const spin = -phase * (ring - teeth) / teeth;
  return [
    centre * Math.cos(phase) + eye * Math.cos(spin),
    centre * Math.sin(phase) + eye * Math.sin(spin),
  ];
};

function stroke(teeth, eye, width, colour, expected) {
  const divisor = gcd(ring, teeth);
  const turns = teeth / divisor;
  const lobes = ring / divisor;
  assert.equal(lobes, expected);
  assert(eye + 1.43 < teeth * pitch - 4.9);
  const steps = samplesPerTurn * turns;
  const tip = (i) => orbit(teeth, eye, 2 * Math.PI * i / samplesPerTurn);
  const points = Array.from({ length: steps + 1 }, (_, i) => tip(i));
  const gap = ([x, y], [a, b]) => Math.hypot(x - a, y - b);
  assert(gap(points[0], points.at(-1)) < 1e-8);
  let miss = 0;
  for (let i = 0; i < steps; i++) {
    const halfway = tip(i + 0.5);
    const radius = Math.max(Math.hypot(...points[i]), Math.hypot(...halfway));
    assert(radius + width / 2 < ring * pitch - 0.83);
    miss = Math.max(miss, gap(points[i], halfway), gap(points[i + 1], halfway));
  }
  assert(miss < width / 2, 'The path can lag beyond the nib radius');
  console.log(teeth, 'teeth,', turns, 'turns,', lobes, 'lobes. Half-sample miss:', miss.toFixed(3), 'mm');
  const line = points.map(([x, y]) => x.toFixed(3) + ',' + (-y).toFixed(3)).join(' ');
  return '<polygon id="wheel-' + teeth + '" points="' + line + '" stroke="' + colour + '" stroke-width="' + width + '"/>';
}

const blue = stroke(42, 22.4, 1.01, '#1033ca', 16);
const red = stroke(52, 25.2, 0.898, '#f7330a', 24);
const art = '<svg xmlns="http://www.w3.org/2000/svg" width="136mm" height="136mm" viewBox="-68 -68 136 136" fill="none" stroke-linejoin="round"><title>Rota layered rosette</title>' + blue + red + '</svg>';
mkdirSync('out', { recursive: true });
writeFileSync('out/Rota.svg', art);
