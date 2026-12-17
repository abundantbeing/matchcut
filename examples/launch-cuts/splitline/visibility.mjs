import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const local = name => fileURLToPath(new URL(name, import.meta.url))
const run = (binary, args) => execFileSync(binary, args, { maxBuffer: 8 << 20 })
const region = [294, 42, 142, 308]
const size = region[0] * region[1]
const reference = run('ffmpeg', ['-v', 'error', '-i', local('outcome.png'), '-pix_fmt', 'gray', '-f', 'rawvideo', '-'])
const mask = reference.map(v => Number(v > 127))
const expected = mask.reduce((a, v) => a + v, 0)
if (mask.length !== size || expected < 1000) throw new Error('Missing or invalid 0.42s FASTER mask')

const file = process.argv[2] ?? local('review.mp4')
const rate = run('ffprobe', ['-v', 'error', '-select_streams', 'V:0', '-show_entries', 'stream=avg_frame_rate', '-of', 'csv=p=0', file]).toString().trim()
const [n, d] = rate.split('/').map(Number)
if (!(d > 0 && n > 0 && n / d <= 120)) throw new Error('Expected a constant rate up to 120 fps')
const seconds = 2.2
const pixels = run('ffmpeg', ['-threads', '2', '-v', 'error', '-i', file, '-map', '0:V:0', '-an', '-t', String(seconds), '-filter_threads', '1', '-vf', 'scale=640:360:flags=area,format=gray,crop=' + region.join(':'), '-f', 'rawvideo', '-'])
const frames = pixels.length / size
if (!Number.isInteger(frames) || frames < Math.floor(seconds * n / d)) throw new Error('Hook ended early')
let weakest = { iou: 1, frame: 0 }
for (let frame = 0; frame < frames; frame++) {
  let matches = 0
  let union = 0
  for (let i = 0; i < size; i++) {
    const lit = pixels[frame * size + i] >= 130
    if (lit && mask[i]) matches++
    if (lit || mask[i]) union++
  }
  const iou = matches / union
  if (iou < weakest.iou) weakest = { iou, frame }
}
const overlap = (weakest.iou * 100).toFixed(1) + '%'
if (weakest.iou < .8) throw new Error('0.42s FASTER: check frame ' + weakest.frame + ', only ' + overlap + ' mask overlap')
console.log('0.42s FASTER: ' + frames + ' decoded frames, minimum mask overlap ' + overlap)
