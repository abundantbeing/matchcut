import { spawnSync } from 'node:child_process';
import { parseHex } from '../math/color.js';
import type { QaFinding } from './qa.js';

export type Palette = { colors: Record<string, string>; shares?: Record<string, number>; ground?: string };

export type ShareReading = { shares: Record<string, number>; ground: string; findings: QaFinding[] };

const SHARE_W = 160;
const SHARE_H = 90;

export const colourShares = (file: string, palette: Palette, o: { fps?: number } = {}): ShareReading => {
  const roles = Object.keys(palette.colors);
  if (!roles.length) throw new Error('a palette needs at least one colour');
  const ground = palette.ground ?? (roles.includes('bg') ? 'bg' : roles[0]);
  if (!roles.includes(ground)) throw new Error(`the ground "${ground}" is not one of the palette's colours (${roles.join(', ')})`);
  const rgb = roles.map((r) => parseHex(palette.colors[r]));
  const r = spawnSync('ffmpeg', ['-hide_banner', '-v', 'error', '-i', file, '-map', '0:V:0', '-vf', `fps=${o.fps ?? 4},scale=${SHARE_W}:${SHARE_H}:flags=area`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 30 });
  const px = r.stdout as Buffer;
  if (r.status !== 0 || !px?.length) throw new Error(`ffmpeg could not read ${file}`);
  const counts = new Array<number>(roles.length).fill(0);
  for (let i = 0; i + 2 < px.length; i += 3) {
    let best = 0;
    let bestD = Infinity;
    for (let k = 0; k < rgb.length; k += 1) {
      const d = (px[i] - rgb[k][0]) ** 2 + (px[i + 1] - rgb[k][1]) ** 2 + (px[i + 2] - rgb[k][2]) ** 2;
      if (d < bestD) {
        bestD = d;
        best = k;
      }
    }
    counts[best] += 1;
  }
  const total = counts.reduce((a, b) => a + b, 0) || 1;
  const shares = Object.fromEntries(roles.map((role, k) => [role, +((100 * counts[k]) / total).toFixed(1)]));
  const findings: QaFinding[] = [];
  const top = roles.reduce((a, b) => (shares[b] > shares[a] ? b : a));
  if (top !== ground)
    findings.push({ check: 'palette', level: 'warn', detail: `${top} covers ${shares[top]}% of the film and the ground, ${ground}, only ${shares[ground]}%: the brand's ground should stay the ground` });
  for (const [role, want] of Object.entries(palette.shares ?? {})) {
    if (!(role in shares)) throw new Error(`a share is given for "${role}", which is not one of the palette's colours`);
    if (Math.abs(shares[role] - want) > Math.max(8, want / 2))
      findings.push({ check: 'palette', level: 'warn', detail: `${role} covers ${shares[role]}% of the film; the brand gives it about ${want}%` });
  }
  return { shares, ground, findings };
};
