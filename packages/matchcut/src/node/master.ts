import { existsSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { ffmpeg, LAUNCH_LOUDNESS, lagSeconds, loudness, loudnormFilter, pcm, probe, ToolError, videoInfo, type LoudnormTarget } from './ffmpeg.js';

export type MasterOptions = {
  video: string;
  out: string;
  audio?: string;
  cover?: string;
  hold?: number;
  fade?: number;
  loudness?: LoudnormTarget;
  crf?: number;
  maxrate?: string;
  phone?: string | false;
  phoneMb?: number;
  allowTempScore?: boolean;
};

export type Check = { name: string; pass: boolean; detail: string };

export type MasterReport = { out: string; mb: number; duration: number; fps: number; phone: { file: string; mb: number } | null; checks: Check[] };

export const PHONE_MAX_KBPS = 6000;

export const SCORE_SIDECAR = '.matchcut.json';

export type ScoreSidecar = { source: string; use: 'temp' | 'final' };

export const scoreSidecar = (audio: string): ScoreSidecar | null => {
  const file = audio + SCORE_SIDECAR;
  if (!existsSync(file)) return null;
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as ScoreSidecar;
  } catch {
    return null;
  }
};

export const PHONE_SCALE = "scale='if(gt(iw,ih),-2,min(720,iw))':'if(gt(iw,ih),min(720,ih),-2)':flags=lanczos";

export const master = (o: MasterOptions): MasterReport => {
  for (const [k, f] of [['video', o.video], ['audio', o.audio], ['cover', o.cover]] as const)
    if (f && !existsSync(f)) throw new ToolError(`--${k} ${f}: no such file`);
  if (o.audio && scoreSidecar(o.audio)?.use === 'temp' && !o.allowTempScore)
    throw new ToolError(`--audio ${o.audio} is a temp score from the code band: it is there to time the cut, not to ship. Score the film with real licensed music and sound (the score skill says how), or pass --allow-temp-score for a review copy.`);
  const target = o.loudness ?? LAUNCH_LOUDNESS;
  const hold = o.cover ? (o.hold ?? 0.5) : 0;
  const fade = o.fade ?? 0.2;
  const v = videoInfo(o.video);
  const fps = v.fps;
  const work = path.dirname(path.resolve(o.out));
  mkdirSync(work, { recursive: true });
  const audioSrc = o.audio ?? (v.audio ? o.video : undefined);
  let audioMaster: string | null = null;
  if (audioSrc) {
    audioMaster = path.join(work, `${path.basename(o.out, path.extname(o.out))}-audio.wav`);
    const filter = `${loudnormFilter(audioSrc, target)},aresample=48000`;
    ffmpeg(['-i', audioSrc, '-vn', '-af', filter, '-c:a', 'pcm_s24le', audioMaster]);
  }
  const enc = ['-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-r', String(fps), '-g', String(Math.round(fps * 2))];
  const inputs: string[] = [];
  if (o.cover) inputs.push('-loop', '1', '-framerate', String(fps), '-t', String(hold + fade), '-i', o.cover);
  inputs.push('-i', o.video);
  if (audioMaster) inputs.push('-i', audioMaster);
  const vi = o.cover ? 1 : 0;
  const ai = vi + 1;
  const norm = `setsar=1,fps=${fps},format=yuv420p,settb=AVTB`;
  let graph = o.cover
    ? `[0:v]scale=${v.width}:${v.height}:force_original_aspect_ratio=increase,crop=${v.width}:${v.height},${norm}[c];[1:v]${norm}[f];[c][f]xfade=transition=fade:duration=${fade}:offset=${hold}[v]`
    : `[0:v]${norm}[v]`;
  if (audioMaster) graph += o.cover ? `;[${ai}:a]adelay=${Math.round(hold * 1000)}:all=1,apad[a]` : `;[${ai}:a]apad[a]`;
  ffmpeg([
    ...inputs,
    '-filter_complex', graph,
    '-map', '[v]',
    ...(audioMaster ? ['-map', '[a]', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000'] : []),
    ...enc,
    '-preset', 'slow', '-crf', String(o.crf ?? 16), '-maxrate', o.maxrate ?? '12M', '-bufsize', '24M',
    '-movflags', '+faststart', '-shortest', o.out,
  ]);
  let phone: MasterReport['phone'] = null;
  const phoneFile = o.phone === false ? null : (o.phone ?? o.out.replace(/\.mp4$/i, '') + '-phone.mp4');
  const phoneMb = o.phoneMb ?? 28;
  if (phoneFile) {
    const total = v.duration + hold;
    const masterKbps = (statSync(o.out).size * 8) / 1000 / total - (audioMaster ? 192 : 0);
    const kbps = Math.max(300, Math.floor(Math.min(PHONE_MAX_KBPS, masterKbps * 0.7, (phoneMb * 8000 * 0.96) / total - (audioMaster ? 128 : 0))));
    const log = path.join(work, 'matchcut-phone-pass');
    const devnull = process.platform === 'win32' ? 'NUL' : '/dev/null';
    const common = ['-vf', PHONE_SCALE, '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-b:v', `${kbps}k`, '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-passlogfile', log];
    ffmpeg(['-i', o.out, '-map', '0:v', ...common, '-pass', '1', '-an', '-f', 'mp4', devnull]);
    ffmpeg(['-i', o.out, '-map', '0:v', ...(audioMaster ? ['-map', '0:a', '-c:a', 'aac', '-b:a', '128k'] : []), ...common, '-maxrate', `${Math.round(kbps * 1.5)}k`, '-bufsize', `${kbps * 2}k`, '-pass', '2', '-movflags', '+faststart', phoneFile]);
    for (const s of ['-0.log', '-0.log.mbtree']) rmSync(log + s, { force: true });
    phone = { file: phoneFile, mb: +(statSync(phoneFile).size / 1e6).toFixed(1) };
  }
  const checks: Check[] = [];
  const check = (name: string, pass: boolean, detail: string) => checks.push({ name, pass, detail });
  const out = probe(o.out);
  const ov = out.streams.find((s) => s.codec_type === 'video');
  const duration = Number(out.format.duration);
  check('duration', Math.abs(duration - (v.duration + hold)) < 2 / fps + 0.06, `${duration.toFixed(3)} s for ${v.duration.toFixed(3)} s of picture${hold ? ` and a ${hold} s cover` : ''}`);
  check('video', ov?.codec_name === 'h264' && ov.pix_fmt === 'yuv420p', `${ov?.codec_name} ${ov?.pix_fmt} ${ov?.width}x${ov?.height}`);
  if (audioMaster) {
    const lag = lagSeconds(pcm(audioMaster, 6), pcm(o.out, 6 + hold + 0.5), hold + 0.25);
    check('audio sync', Math.abs(lag - hold) <= 0.003, `sound starts ${(lag * 1000).toFixed(1)} ms in, picture at ${(hold * 1000).toFixed(0)} ms`);
    const l = loudness(o.out);
    check('loudness', Math.abs(l.I - target.I) <= 1, `${l.I.toFixed(1)} LUFS for a ${target.I} LUFS target`);
    check('true peak', l.TP <= -1, `${l.TP.toFixed(1)} dBTP after AAC, ceiling -1`);
    rmSync(audioMaster, { force: true });
  }
  const mb = +(statSync(o.out).size / 1e6).toFixed(1);
  if (phone) {
    check('phone size', phone.mb <= phoneMb, `${phone.mb} MB of ${phoneMb} MB`);
    check('phone smaller', phone.mb < mb, `phone copy ${phone.mb} MB, master ${mb} MB`);
  }
  return { out: o.out, mb, duration, fps, phone, checks };
};
