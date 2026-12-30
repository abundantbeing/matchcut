import { spawnSync } from 'node:child_process';
import { EDGE_MARGIN } from '../spec/platforms.js';
import { loudness, videoInfo } from './ffmpeg.js';
import type { Check } from './master.js';
import { colourShares, type Palette } from './shares.js';

export type QaOptions = {
  file: string;
  cover?: boolean;
  margin?: number;
  maxStill?: number;
  maxFast?: number;
  maxFlashesPerSecond?: number;
  maxFlat?: number;
  loudnessTarget?: number;
  requireAudio?: boolean;
  width?: number;
  aspect?: string;
  frames?: number;
  palette?: Palette;
};

export type QaFinding = { check: string; level: 'error' | 'warn'; at?: number; detail: string };

export type QaReport = { file: string; duration: number; fps: number; checks: Check[]; findings: QaFinding[]; shares?: Record<string, number> };

const MIN_MONO_PEAK = -40;

const parseAspect = (value: string): readonly [bigint, bigint] | undefined => {
  const m = /^([1-9]\d{0,8}):([1-9]\d{0,8})$/.exec(value);
  return m ? [BigInt(m[1]), BigInt(m[2])] : undefined;
};

const aspectLabel = (w: bigint, h: bigint): string => {
  let a = w, b = h;
  while (b !== 0n) [a, b] = [b, a % b];
  return `${w / a}:${h / a}`;
};

const verifyAspect = (info: ReturnType<typeof videoInfo>, requested: string, [x, y]: readonly [bigint, bigint]): Check => {
  const { stream, width, height } = info;
  const sar = stream.sample_aspect_ratio;
  const pixels = !sar || sar === 'N/A' || sar === '0:1' ? [1n, 1n] : parseAspect(sar);
  const rotation = stream.side_data_list?.find((s) => s.rotation !== undefined)?.rotation ?? Number(stream.tags?.rotate ?? 0);
  if (!pixels || rotation % 90 !== 0) return { name: 'aspect', pass: false, detail: 'Cannot verify the display aspect with this pixel aspect or rotation metadata' };
  let w = BigInt(width) * pixels[0], h = BigInt(height) * pixels[1];
  if (rotation % 180 !== 0) [w, h] = [h, w];
  return { name: 'aspect', pass: w * y === h * x, detail: `${aspectLabel(w, h)} display (${width}×${height} stored), expected ${requested}` };
};

const audioProblem = (file: string, audioStream: number, peak: number): string | undefined => {
  const mono = loudness(file, { audioStream, mono: true });
  if (Number.isNaN(mono.TP) || Number.isNaN(peak)) return 'Could not measure the playback track. Check the audio decode and FFmpeg meter.';
  if (mono.TP >= MIN_MONO_PEAK) return;
  const level = mono.TP === -Infinity ? 'silent' : `only ${mono.TP.toFixed(1)} dBTP`;
  return `Playback track is ${level} in mono. Check the mix level and channel polarity.`;
};

const grayFrames = (file: string, w: number, h: number, exact: boolean): Uint8Array[] => {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-v', 'error', '-i', file, '-map', '0:V:0', '-vf', `scale=${w}:${h}:flags=area,format=gray`, ...(exact ? ['-fps_mode', 'passthrough'] : []), '-f', 'rawvideo', '-'], { maxBuffer: 1 << 30 });
  if (r.error || r.status !== 0) throw new Error(`ffmpeg could not decode ${file}`);
  const buf = r.stdout as Buffer;
  const size = w * h;
  const out: Uint8Array[] = [];
  for (let o = 0; o + size <= buf.length; o += size) out.push(new Uint8Array(buf.buffer, buf.byteOffset + o, size));
  return out;
};

const mean = (f: Uint8Array): number => {
  let s = 0;
  for (let i = 0; i < f.length; i += 1) s += f[i];
  return s / f.length / 255;
};

const diff = (a: Uint8Array, b: Uint8Array): number => {
  let s = 0;
  for (let i = 0; i < a.length; i += 1) s += Math.abs(a[i] - b[i]);
  return s / a.length / 255;
};

export const spread = (f: Uint8Array): { low: number; high: number } => {
  const counts = new Uint32Array(256);
  for (let i = 0; i < f.length; i += 1) counts[f[i]] += 1;
  const at = (q: number) => {
    const target = q * f.length;
    let seen = 0;
    for (let v = 0; v < 256; v += 1) {
      seen += counts[v];
      if (seen >= target) return v / 255;
    }
    return 1;
  };
  return { low: at(0.05), high: at(0.95) };
};

export type EdgeTouch = { side: 'top' | 'right' | 'bottom' | 'left'; run: number };

const longestRun = (get: (k: number) => boolean, n: number): number => {
  let best = 0;
  let cur = 0;
  for (let k = 0; k < n; k += 1) {
    cur = get(k) ? cur + 1 : 0;
    if (cur > best) best = cur;
  }
  return best;
};

export const edgeTouches = (f: Uint8Array, w: number, h: number, margin: number, minRun = 0.2, bright = 110): EdgeTouch[] => {
  const mx = Math.max(1, Math.round(w * margin));
  const my = Math.max(1, Math.round(h * margin));
  const lit = (x: number, y: number) => f[y * w + x] >= bright;
  const out: EdgeTouch[] = [];
  const side = (name: EdgeTouch['side'], lines: number, length: number, at: (line: number, k: number) => boolean) => {
    let best = 0;
    for (let line = 0; line < lines; line += 1) best = Math.max(best, longestRun((k) => at(line, k), length));
    if (best / length >= minRun) out.push({ side: name, run: best / length });
  };
  side('top', my, w, (line, k) => lit(k, line));
  side('bottom', my, w, (line, k) => lit(k, h - 1 - line));
  side('left', mx, h, (line, k) => lit(line, k));
  side('right', mx, h, (line, k) => lit(w - 1 - line, k));
  return out;
};

export const flatShare = (f: Uint8Array, w: number, h: number, block = 8, minLevel = 24, maxSpread = 4, bin = 8): number => {
  const cols = Math.floor(w / block);
  const rows = Math.floor(h / block);
  const means = new Float32Array(cols * rows);
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      let sum = 0;
      for (let y = r * block; y < (r + 1) * block; y += 1) {
        for (let x = c * block; x < (c + 1) * block; x += 1) sum += f[y * w + x];
      }
      means[r * cols + c] = sum / (block * block);
    }
  }
  const tones = new Map<number, number>();
  for (let r = 1; r < rows - 1; r += 1) {
    for (let c = 1; c < cols - 1; c += 1) {
      const m = means[r * cols + c];
      if (m < minLevel) continue;
      const near = [means[r * cols + c - 1], means[r * cols + c + 1], means[(r - 1) * cols + c], means[(r + 1) * cols + c]];
      if (near.some((n) => Math.abs(n - m) > maxSpread)) continue;
      const key = Math.round(m / bin);
      tones.set(key, (tones.get(key) ?? 0) + 1);
    }
  }
  let best = 0;
  for (const [key, n] of tones) best = Math.max(best, n + (tones.get(key + 1) ?? 0));
  const inner = Math.max(1, (cols - 2) * (rows - 2));
  return best / inner;
};

export const qa = (o: QaOptions): QaReport => {
  const expected = o.aspect === undefined ? undefined : parseAspect(o.aspect);
  if (o.aspect !== undefined && !expected) throw new Error('aspect must be width:height using positive integers, for example 16:9');
  if (o.frames !== undefined && (!Number.isSafeInteger(o.frames) || o.frames < 1))
    throw new Error('frames must be a positive whole number');
  const info = videoInfo(o.file);
  const w = o.width ?? 320;
  const h = Math.round((w * info.height) / info.width / 2) * 2;
  const frames = grayFrames(o.file, w, h, o.frames !== undefined);
  const fps = info.fps;
  const findings: QaFinding[] = [];
  const aspect = expected ? verifyAspect(info, o.aspect!, expected) : undefined;
  if (aspect && !aspect.pass) findings.push({ check: 'aspect', level: 'error', detail: aspect.detail });
  const count = o.frames === undefined ? undefined : {
    name: 'frames', pass: frames.length === o.frames,
    detail: `${frames.length} decoded picture frames, expected ${o.frames}`,
  };
  if (count && !count.pass) findings.push({ check: 'frames', level: 'error', detail: count.detail });
  const t = (k: number) => +(k / fps).toFixed(2);
  const means = frames.map(mean);

  if (means[0] !== undefined && means[0] < 0.02) findings.push({ check: 'cover-first', level: 'error', at: 0, detail: 'The first frame is black; platforms show it before play.' });

  let blackStart = -1;
  for (let k = 0; k <= means.length; k += 1) {
    const black = k < means.length && means[k] < 0.012;
    if (black && blackStart < 0) blackStart = k;
    if (!black && blackStart >= 0) {
      const len = (k - blackStart) / fps;
      if (len >= 0.3 && k < means.length) findings.push({ check: 'black', level: 'warn', at: t(blackStart), detail: `${len.toFixed(2)} s of black` });
      blackStart = -1;
    }
  }

  const maxStill = o.maxStill ?? 2.5;
  let stillStart = 0;
  for (let k = 1; k <= frames.length; k += 1) {
    const moving = k < frames.length && diff(frames[k], frames[k - 1]) > 0.002;
    if (moving || k === frames.length) {
      const len = (k - stillStart) / fps;
      const isEnd = k === frames.length;
      if (len > maxStill && !(isEnd && len < maxStill * 2)) findings.push({ check: 'still', level: 'warn', at: t(stillStart), detail: `${len.toFixed(1)} s without motion` });
      stillStart = k;
    }
  }

  const maxFast = o.maxFast ?? 0.75;
  let fastFrom = -1;
  for (let k = 1; k <= frames.length; k += 1) {
    const fast = k < frames.length && diff(frames[k], frames[k - 1]) > 0.1;
    if (fast && fastFrom < 0) fastFrom = k;
    if (!fast && fastFrom >= 0) {
      const len = (k - fastFrom) / fps;
      if (len >= maxFast) findings.push({ check: 'pans', level: 'warn', at: t(fastFrom), detail: `${len.toFixed(1)} s where most of the frame changes every frame; a fast move over fine detail strobes at ${Math.round(fps)} fps, so slow it or shorten its travel` });
      fastFrom = -1;
    }
  }

  const steps = frames.map((f, k) => (k ? diff(f, frames[k - 1]) : 0));
  for (let k = 1; k < frames.length - 1; k += 1) {
    const jump = Math.min(steps[k], steps[k + 1]);
    const around = Math.max(steps[k - 1], steps[k + 2] ?? 0);
    if (jump > 0.02 && jump > 1.5 * around && jump > 1.2 * (diff(frames[k + 1], frames[k - 1]) + 0.01)) {
      findings.push({ check: 'odd-frames', level: 'warn', at: t(k), detail: 'one frame matches neither the frame before nor the frame after; at a join it is usually one shot drawn a frame early or late' });
      k += Math.round(fps / 2);
    }
  }

  const swings: number[] = [];
  for (let k = 2; k < means.length; k += 1) {
    const up = means[k - 1] - means[k - 2];
    const down = means[k] - means[k - 1];
    if (Math.abs(up) > 0.1 && Math.abs(down) > 0.1 && Math.sign(up) !== Math.sign(down)) swings.push(k);
  }
  const maxFlashes = o.maxFlashesPerSecond ?? 3;
  for (let a = 0, b = 0; b < swings.length; b += 1) {
    while (swings[b] - swings[a] >= fps) a += 1;
    if (b - a + 1 > maxFlashes) {
      findings.push({ check: 'flashes', level: 'error', at: t(swings[a]), detail: `more than ${maxFlashes} flashes in one second; this can trigger seizures` });
      break;
    }
  }

  const margin = o.margin ?? EDGE_MARGIN;
  const step = Math.max(1, Math.round(fps / 4));
  let crowdedFrom = -1;
  let sides = new Set<string>();
  const samples = [...Array.from({ length: Math.ceil(frames.length / step) }, (_, n) => n * step), frames.length];
  for (const k of samples) {
    const touches = k < frames.length ? edgeTouches(frames[k], w, h, margin) : [];
    if (touches.length && crowdedFrom < 0) {
      crowdedFrom = k;
      sides = new Set();
    }
    for (const t0 of touches) sides.add(t0.side);
    if (!touches.length && crowdedFrom >= 0) {
      const len = (k - crowdedFrom) / fps;
      if (len >= 0.25) findings.push({ check: 'edges', level: 'warn', at: t(crowdedFrom), detail: `something solid runs along the ${[...sides].join(' and ')} edge inside the outer ${(margin * 100).toFixed(1)}% for ${len.toFixed(1)} s` });
      crowdedFrom = -1;
    }
  }

  const maxFlat = o.maxFlat ?? 0.25;
  let wallFrom = -1;
  for (const k of samples) {
    const wall = k < frames.length && flatShare(frames[k], w, h) > maxFlat;
    if (wall && wallFrom < 0) wallFrom = k;
    if (!wall && wallFrom >= 0) {
      const len = (k - wallFrom) / fps;
      if (len >= 0.5) findings.push({ check: 'walls', level: 'warn', at: t(wallFrom), detail: `one flat lit tone fills over ${Math.round(maxFlat * 100)}% of the frame for ${len.toFixed(1)} s; the camera is likely inside or against geometry` });
      wallFrom = -1;
    }
  }

  const spreads = frames.map(spread);
  for (let k = 1; k < spreads.length; k += 1) {
    const lift = spreads[k].low - spreads[k - 1].low;
    const washed = spreads[k].high - spreads[k].low < 0.25 && spreads[k].low < 0.8;
    if (lift > 0.12 && washed) {
      findings.push({ check: 'washes', level: 'warn', at: t(k), detail: 'the blacks lift to a flat grey for a frame; a flash over an empty frame reads as a glitch, so let the hit brighten what is lit (bloom) instead' });
      k += Math.round(fps / 2);
    }
  }

  if (o.requireAudio && !info.audio) findings.push({ check: 'audio', level: 'error', detail: 'No audio track. Master the picture with the final mix.' });
  if (info.audio) {
    const audio = info.probe.streams.filter((s) => s.codec_type === 'audio');
    const audioStream = o.requireAudio ? Math.max(0, audio.findIndex((s) => s.disposition?.default === 1)) : undefined;
    const l = loudness(o.file, { audioStream });
    if (audioStream !== undefined) {
      const detail = audioProblem(o.file, audioStream, l.TP);
      if (detail) findings.push({ check: 'audio', level: 'error', detail });
    }
    const target = o.loudnessTarget ?? -14;
    if (Math.abs(l.I - target) > 1) findings.push({ check: 'loudness', level: 'warn', detail: `${l.I.toFixed(1)} LUFS; launch films sit near ${target} LUFS` });
    if (l.TP > -1) findings.push({ check: 'true-peak', level: 'error', detail: `${l.TP.toFixed(1)} dBTP; keep it at -1 or below` });
  }

  const palette = o.palette ? colourShares(o.file, o.palette) : undefined;
  if (palette) findings.push(...palette.findings);

  const names = ['cover-first', 'black', 'still', 'pans', 'odd-frames', 'flashes', 'washes', 'edges', 'walls', ...(o.requireAudio ? ['audio'] : []), ...(info.audio ? ['loudness', 'true-peak'] : []), ...(palette ? ['palette'] : [])];
  const checks: Check[] = names.map((name) => {
    const hit = findings.filter((f) => f.check === name);
    return { name, pass: hit.every((f) => f.level !== 'error'), detail: hit.length ? hit.map((f) => (f.at !== undefined ? `${f.at}s ${f.detail}` : f.detail)).join('; ') : 'ok' };
  });
  if (aspect) checks.unshift(aspect);
  if (count) checks.unshift(count);
  return { file: o.file, duration: info.duration, fps, checks, findings, ...(palette ? { shares: palette.shares } : {}) };
};
