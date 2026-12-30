import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { ffmpeg, LAUNCH_LOUDNESS, lagSeconds, loudness, loudnormFilter, pcm, probe, ToolError, videoInfo, type LoudnormTarget } from './ffmpeg.js';

export type MasterOptions = {
  video: string;
  out: string;
  audio?: string;
  cover?: string;
  coverMode?: 'preroll' | 'poster';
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

const embedPoster = (file: string, cover: string) => {
  const temp = mkdtempSync(path.join(path.dirname(path.resolve(file)), '.matchcut-poster-'));
  const jpg = path.join(temp, 'poster.jpg');
  const mux = path.join(temp, 'with-poster.mp4');
  try {
    ffmpeg([
      '-i', cover, '-frames:v', '1', '-q:v', '4',
      '-vf', "scale=w='min(iw,1280)':h='min(ih,1280)':force_original_aspect_ratio=decrease,setsar=1",
      '-update', '1', jpg,
    ]);
    ffmpeg([
      '-i', file, '-i', jpg, '-map', '0:V:0', '-map', '0:a:0?', '-map', '1:v:0',
      '-c', 'copy', '-disposition:v:1', 'attached_pic', '-movflags', '+faststart', mux,
    ]);
    const result = probe(mux);
    if (!result.streams.some((stream) => stream.disposition?.attached_pic))
      throw new ToolError('Cannot embed the cover as an MP4 poster.');
    renameSync(mux, file);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
};

export const master = (o: MasterOptions): MasterReport => {
  for (const [k, f] of [['video', o.video], ['audio', o.audio], ['cover', o.cover]] as const)
    if (f && !existsSync(f)) throw new ToolError(`--${k} ${f}: no such file`);
  if (o.audio && scoreSidecar(o.audio)?.use === 'temp' && !o.allowTempScore)
    throw new ToolError(`--audio ${o.audio} is a temp score from the code band: it is there to time the cut, not to ship. Score the film with real licensed music and sound (the score skill says how), or pass --allow-temp-score for a review copy.`);
  if (o.coverMode !== undefined && o.coverMode !== 'preroll' && o.coverMode !== 'poster')
    throw new ToolError('--cover-mode must be poster or preroll.');
  if (o.coverMode === 'poster' && !o.cover) throw new ToolError('--cover-mode poster needs --cover.');
  if (o.coverMode === 'poster' && (o.hold !== undefined || o.fade !== undefined))
    throw new ToolError('--hold and --fade apply only to preroll covers.');
  const poster = o.coverMode === 'poster' ? o.cover : undefined;
  const preroll = o.coverMode === 'poster' ? undefined : o.cover;
  const target = o.loudness ?? LAUNCH_LOUDNESS;
  const hold = preroll ? (o.hold ?? 0.5) : 0;
  const fade = o.fade ?? 0.2;
  const v = videoInfo(o.video);
  const fps = v.fps;
  const work = path.dirname(path.resolve(o.out));
  mkdirSync(work, { recursive: true });
  const audioSrc = o.audio ?? (v.audio ? o.video : undefined);
  let audioMaster: string | null = null;
  if (audioSrc) {
    audioMaster = path.join(work, `${path.basename(o.out, path.extname(o.out))}-audio.wav`);
    const ceiling = (10 ** ((target.TP - 1) / 20)).toFixed(4);
    const filter = `${loudnormFilter(audioSrc, target)},aresample=192000,alimiter=limit=${ceiling}:attack=1:release=60:level=0,aresample=48000`;
    ffmpeg(['-i', audioSrc, '-vn', '-af', filter, '-c:a', 'pcm_s24le', audioMaster]);
  }
  const enc = ['-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-r', String(fps), '-g', String(Math.round(fps * 2))];
  const inputs: string[] = [];
  if (preroll) inputs.push('-loop', '1', '-framerate', String(fps), '-t', String(hold + fade), '-i', preroll);
  inputs.push('-i', o.video);
  if (audioMaster) inputs.push('-i', audioMaster);
  const vi = preroll ? 1 : 0;
  const ai = vi + 1;
  const norm = `scale=out_color_matrix=bt709:out_range=tv,setsar=1,fps=${fps},format=yuv420p,settb=AVTB`;
  let graph = preroll
    ? `[0:v]scale=${v.width}:${v.height}:force_original_aspect_ratio=increase,crop=${v.width}:${v.height},${norm}[c];[1:V:0]${norm}[f];[c][f]xfade=transition=fade:duration=${fade}:offset=${hold}[v]`
    : `[0:V:0]${norm}[v]`;
  if (audioMaster) graph += preroll ? `;[${ai}:a]adelay=${Math.round(hold * 1000)}:all=1,apad[a]` : `;[${ai}:a]apad[a]`;
  ffmpeg([
    ...inputs,
    '-filter_complex', graph,
    '-map', '[v]',
    ...(audioMaster ? ['-map', '[a]', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000'] : []),
    ...enc,
    '-preset', 'slow', '-crf', String(o.crf ?? 16), '-maxrate', o.maxrate ?? '12M', '-bufsize', '24M',
    '-movflags', '+faststart', '-t', String(+(v.duration + hold).toFixed(6)), o.out,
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
    ffmpeg(['-i', o.out, '-map', '0:V:0', ...common, '-pass', '1', '-an', '-f', 'mp4', devnull]);
    ffmpeg(['-i', o.out, '-map', '0:V:0', ...(audioMaster ? ['-map', '0:a', '-c:a', 'aac', '-b:a', '128k'] : []), ...common, '-maxrate', `${Math.round(kbps * 1.5)}k`, '-bufsize', `${kbps * 2}k`, '-pass', '2', '-movflags', '+faststart', phoneFile]);
    for (const s of ['-0.log', '-0.log.mbtree']) rmSync(log + s, { force: true });
    if (poster) embedPoster(phoneFile, poster);
    phone = { file: phoneFile, mb: +(statSync(phoneFile).size / 1e6).toFixed(1) };
  }
  const checks: Check[] = [];
  const check = (name: string, pass: boolean, detail: string) => checks.push({ name, pass, detail });
  if (poster) embedPoster(o.out, poster);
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
