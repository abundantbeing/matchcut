#!/usr/bin/env node
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import path from 'node:path';

const [fontPath, outPath = 'src/looks/glyphs.ts'] = process.argv.slice(2);
if (!fontPath) {
  console.error('usage: node scripts/glyph-table.mjs <SpaceMono-Regular.ttf> [out.ts]   (needs @napi-rs/canvas in the current folder)');
  process.exit(1);
}
const require = createRequire(path.join(process.cwd(), 'noop.js'));
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');
GlobalFonts.registerFromPath(path.resolve(fontPath), 'GlyphFace');

const SIZE = 120;
const ADVANCE = 0.6125;
const W = Math.round(SIZE * ADVANCE);
const H = SIZE;
const SUB_X = 2;
const SUB_Y = 3;
const chars = [];
for (let c = 33; c <= 126; c += 1) chars.push(String.fromCharCode(c));

const canvas = createCanvas(W, H);
const g = canvas.getContext('2d');
const rows = [];
for (const ch of chars) {
  g.fillStyle = '#000';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#fff';
  g.font = `${SIZE}px GlyphFace`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(ch, W / 2, H / 2);
  const px = g.getImageData(0, 0, W, H).data;
  const cells = new Array(SUB_X * SUB_Y).fill(0);
  const counts = new Array(SUB_X * SUB_Y).fill(0);
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const k = Math.min(SUB_Y - 1, Math.floor((y / H) * SUB_Y)) * SUB_X + Math.min(SUB_X - 1, Math.floor((x / W) * SUB_X));
      cells[k] += px[(y * W + x) * 4] / 255;
      counts[k] += 1;
    }
  }
  const shape = cells.map((v, k) => v / counts[k]);
  const ink = shape.reduce((a, b) => a + b, 0) / shape.length;
  rows.push({ ch, shape, ink });
}
const max = Math.max(...rows.map((r) => Math.max(...r.shape)));
const body = rows
  .filter((r) => r.ink > 0.004)
  .map((r) => `  [${JSON.stringify(r.ch)}, [${r.shape.map((v) => (v / max).toFixed(3)).join(', ')}], ${(r.ink / max).toFixed(4)}],`)
  .join('\n');
writeFileSync(
  outPath,
  `export const GLYPH_SUB_X = ${SUB_X};\nexport const GLYPH_SUB_Y = ${SUB_Y};\nexport const GLYPH_ADVANCE = ${ADVANCE};\n\nexport const GLYPH_TABLE: readonly (readonly [string, readonly number[], number])[] = [\n${body}\n];\n`,
);
console.log(`${rows.length} glyphs -> ${outPath}`);
