import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = fileURLToPath(new URL('.', import.meta.url))
const at = (...p) => path.join(here, ...p)
const W = 1920, H = 1080, FPS = 60, SECONDS = 15
const LINES = ['Saturday,', 'by eight.', 'Eggs first.', 'Opinions later.', 'One makes', 'no sense.', "That's the", 'good one.', 'oddmorning', 'Get up for this.']
const binary = at('out', process.platform === 'win32' ? 'render.exe' : 'render')
const tags = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv']
const tagged = 'scale=out_color_matrix=bt709:out_range=tv,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709'

const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { cwd: here, stdio: 'inherit' })
  if (r.status !== 0) throw new Error(`${path.basename(cmd)} ${args.slice(0, 2).join(' ')} failed`)
}
const python = () => {
  const found = [process.env.MATCHCUT_PYTHON, 'python3', 'python'].filter(Boolean).find((c) => spawnSync(c, ['-c', 'import numpy, scipy, soundfile, PIL'], { stdio: 'ignore' }).status === 0)
  if (!found) throw new Error('needs a Python with numpy, scipy, soundfile and pillow: pip install numpy scipy soundfile pillow, or set MATCHCUT_PYTHON')
  return found
}

const prep = () => {
  mkdirSync(at('gen'), { recursive: true })
  mkdirSync(at('out'), { recursive: true })
  run(process.execPath, [at('glyphs.mjs'), ...LINES])
  run(python(), [at('fields.py')])
  run(process.execPath, [at('printed.mjs')])
  const T = JSON.parse(readFileSync(at('times.json'), 'utf8'))
  const B = 60 / T.bpm
  writeFileSync(at('gen', 'times.h'), `const float BEAT=${B.toFixed(6)}f;\n` + Object.entries(T.beats).map(([k, v]) => `const float T_${k}=${(v * B).toFixed(6)}f;\n`).join(''))
  run(process.env.CXX ?? 'c++', ['-O3', '-ffast-math', '-march=native', '-std=c++17', '-Wno-psabi', '-o', binary, at('render.cpp'), '-lpthread'])
}

const pipe = (times, sub, out, args) => new Promise((ok, bad) => {
  const r = spawn(binary, [String(W), String(H), String(availableParallelism()), String(sub), ...times], { cwd: here, stdio: ['ignore', 'pipe', 'inherit'] })
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', ...args, out], { stdio: ['pipe', 'inherit', 'inherit'] })
  r.stdout.pipe(ff.stdin)
  ff.on('close', (code) => (code === 0 ? ok() : bad(new Error(`ffmpeg exited ${code} for ${out}`))))
})

const film = async () => {
  if (!existsSync(binary)) prep()
  mkdirSync(at('out', 'parts'), { recursive: true })
  for (let s = 0; s < SECONDS; s += 1) {
    const part = at('out', 'parts', `${String(s).padStart(2, '0')}.mp4`)
    if (existsSync(part)) continue
    const started = Date.now()
    await pipe([`${s}:${(1 / FPS).toFixed(9)}:${FPS}`], 1, part + '.tmp.mp4', ['-vf', tagged, '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-g', '60', '-pix_fmt', 'yuv420p', ...tags, '-f', 'mp4'])
    renameSync(part + '.tmp.mp4', part)
    console.log(`second ${s + 1} of ${SECONDS} in ${((Date.now() - started) / 1000).toFixed(0)} s`)
  }
  writeFileSync(at('out', 'parts', 'list.txt'), Array.from({ length: SECONDS }, (_, s) => `file '${String(s).padStart(2, '0')}.mp4'`).join('\n') + '\n')
  run('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', at('out', 'parts', 'list.txt'), '-c', 'copy', '-movflags', '+faststart', at('out', 'film.mp4')])
}

const stills = async (times) => {
  if (!existsSync(binary)) prep()
  for (const t of times) await pipe([t], 1, at('out', `still-${t}.png`), ['-frames:v', '1'])
}

const sound = () => {
  const py = python()
  const sampler = fileURLToPath(new URL('../../skills/score/assets/sampler.py', import.meta.url))
  const struck = ['Cabasa', 'Cajon', 'Claps', 'Claves', 'Hand Bells, Nepalese', 'Shaker, Small', 'Slit Drum', 'Woodblock'].map((d) => `Idiophones/Struck Idiophones/${d}`)
  run(py, [sampler, 'fetch', 'vcsl', 'Chordophones/Composite Chordophones/Strumstick', 'Membranophones/Struck Membranophones/Frame Drum', ...struck])
  run(py, [at('score.py')])
  run(py, [at('hits.py')])
}

const [mode, ...rest] = process.argv.slice(2)
const modes = { prep, film, stills: () => stills(rest.length ? rest : ['1.2', '6.0', '9.5', '14.5']), sound }
if (!modes[mode]) {
  console.error(`node make.mjs ${Object.keys(modes).join('|')}`)
  process.exit(1)
}
await modes[mode]()
