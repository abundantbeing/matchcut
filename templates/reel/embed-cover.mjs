import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [videoPath, coverPath, outPath] = process.argv.slice(2);
if (!videoPath || !coverPath) {
  console.error('usage: node embed-cover.mjs <video.mp4> <cover.png> [out.mp4]');
  process.exit(1);
}
if (!fs.existsSync(videoPath)) {
  console.error(`missing video: ${videoPath}`);
  process.exit(1);
}
if (!fs.existsSync(coverPath)) {
  console.error(`missing cover: ${coverPath}`);
  process.exit(1);
}

const ffmpeg = process.env.FFMPEG || 'ffmpeg';
const target = outPath || videoPath;
const temp = target === videoPath ? `${videoPath}.cover.tmp.mp4` : target;

const res = spawnSync(
  ffmpeg,
  [
    '-y',
    '-loglevel',
    'error',
    '-i',
    videoPath,
    '-i',
    coverPath,
    '-map',
    '0:v',
    '-map',
    '0:a?',
    '-map',
    '1:v',
    '-c:v:0',
    'copy',
    '-c:a',
    'copy',
    '-c:v:1',
    'png',
    '-disposition:v:1',
    'attached_pic',
    '-movflags',
    '+faststart',
    temp,
  ],
  { stdio: 'inherit' }
);

if (res.status !== 0) {
  process.exit(res.status ?? 1);
}
if (temp !== target) {
  fs.renameSync(temp, target);
}
console.log(`embedded ${path.basename(coverPath)} -> ${target}`);
