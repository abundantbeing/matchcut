import { writeFileSync, mkdirSync } from 'node:fs';
import { offset, printSheet } from './contours.mjs';
for (let i = 0; i < 3; i++)
  for (let b = 1; b <= 4; b++) {
    const { pts } = offset(i, b);
    const max = Math.max(...pts.flat().map((n) => Math.abs(n - 240))) * 0.85;
    if (max >= 228 || max < 148) throw Error('Unsafe die size: ' + max);
    console.log('Design', i + 1, b + 'mm border', pts.length, 'contour points');
  }
mkdirSync('out', { recursive: true });
writeFileSync('out/Peel-Press.svg', printSheet(0, 4));
