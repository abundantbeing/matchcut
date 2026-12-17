import { spawnSync, type SpawnSyncOptions } from 'node:child_process';

export class ToolError extends Error {}

export const run = (bin: string, args: readonly string[], opts: SpawnSyncOptions = {}): { stdout: string; stderr: string } => {
  const r = spawnSync(bin, args, { encoding: 'utf8', maxBuffer: 1 << 28, ...opts });
  if (r.error) throw new ToolError(`${bin} did not start: ${r.error.message}. Install it and put it on PATH.`);
  if (r.status !== 0) throw new ToolError(`${bin} exited ${r.status}: ${String(r.stderr ?? '').slice(-1500)}`);
  return { stdout: String(r.stdout ?? ''), stderr: String(r.stderr ?? '') };
};

export const has = (bin: string): boolean => {
  const r = spawnSync(bin, ['-version'], { encoding: 'utf8' });
  return !r.error && r.status === 0;
};

export const ffmpeg = (args: readonly string[]) => run('ffmpeg', ['-y', '-hide_banner', '-v', 'error', ...args]);

export type Stream = { codec_type: string; codec_name: string; width?: number; height?: number; sample_aspect_ratio?: string; tags?: { rotate?: string }; side_data_list?: { rotation?: number }[]; r_frame_rate?: string; pix_fmt?: string; profile?: string; sample_rate?: string; channels?: number; disposition?: { default?: number; attached_pic?: number } };

export type Probe = { streams: Stream[]; format: { duration: string; size: string; bit_rate?: string } };

export const probe = (file: string): Probe => JSON.parse(run('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file]).stdout) as Probe;

export const videoInfo = (file: string) => {
  const p = probe(file);
  const v = p.streams.find((s) => s.codec_type === 'video' && !s.disposition?.attached_pic);
  if (!v || !v.width || !v.height) throw new ToolError(`${file} has no video stream`);
  const [n, d] = (v.r_frame_rate ?? '30/1').split('/').map(Number);
  return { width: v.width, height: v.height, fps: n / (d || 1), duration: Number(p.format.duration), audio: p.streams.some((s) => s.codec_type === 'audio'), stream: v, probe: p };
};

export type Loudness = { I: number; LRA: number; TP: number };

export const loudness = (file: string, options: { audioStream?: number; mono?: boolean } = {}): Loudness => {
  const map = options.audioStream === undefined ? [] : ['-map', `0:a:${options.audioStream}`];
  const meter = options.mono ? 'aformat=channel_layouts=mono,ebur128=peak=true' : 'ebur128=peak=true';
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-xerror', '-i', file, '-vn', ...map, '-af', meter, '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.error || r.status !== 0) return { I: NaN, LRA: NaN, TP: NaN };
  const summary = String(r.stderr ?? '').split('Summary:').pop() ?? '';
  const num = (re: RegExp): number => {
    const m = summary.match(re);
    return m ? (m[1] === '-inf' ? -Infinity : Number(m[1])) : NaN;
  };
  return { I: num(/I:\s+(-?[\d.]+|-inf) LUFS/), LRA: num(/LRA:\s+(-?[\d.]+) LU/), TP: num(/Peak:\s+(-?[\d.]+|-inf) dBFS/) };
};

export type LoudnormTarget = { I: number; TP: number; LRA: number };

export const LAUNCH_LOUDNESS: LoudnormTarget = { I: -14, TP: -1.5, LRA: 11 };

export const loudnormFilter = (file: string, target: LoudnormTarget = LAUNCH_LOUDNESS): string => {
  const base = `loudnorm=I=${target.I}:TP=${target.TP}:LRA=${target.LRA}`;
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-vn', '-af', `${base}:print_format=json`, '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1 << 28 });
  const text = String(r.stderr ?? '');
  const json = text.slice(text.lastIndexOf('{'), text.lastIndexOf('}') + 1);
  const m = JSON.parse(json) as Record<string, string>;
  return `${base}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
};

export const pcm = (file: string, seconds: number, rate = 8000): Float32Array => {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-v', 'error', '-t', String(seconds), '-i', file, '-vn', '-ac', '1', '-ar', String(rate), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
  const b = r.stdout as Buffer;
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + Math.floor(b.length / 4) * 4));
};

export const lagSeconds = (a: Float32Array, b: Float32Array, maxSeconds: number, rate = 8000): number => {
  const maxLag = Math.round(maxSeconds * rate);
  let best = -Infinity;
  let lag = 0;
  for (let l = 0; l <= maxLag; l += 1) {
    let s = 0;
    const n = Math.min(a.length, b.length - l);
    for (let i = 0; i < n; i += 2) s += a[i] * b[i + l];
    if (s > best) {
      best = s;
      lag = l;
    }
  }
  return lag / rate;
};
