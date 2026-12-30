import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const here = fileURLToPath(new URL('.', import.meta.url))
const sampler = fileURLToPath(new URL('../../skills/score/assets/sampler.py', import.meta.url))
const folders = [
  'Idiophones/Struck Idiophones/Vibraphone',
  'Idiophones/Struck Idiophones/Woodblock',
  'Idiophones/Struck Idiophones/Brake Drum',
  'Idiophones/Struck Idiophones/Cajon',
  'Idiophones/Struck Idiophones/Claves',
  'Idiophones/Struck Idiophones/Ratchet',
  'Idiophones/Struck Idiophones/Shaker, Large',
  'Aerophones/Edge-blown Aerophones/Pipe Organ',
  'Membranophones/Struck Membranophones/Bass Drum 1',
]
const python = [process.env.MATCHCUT_PYTHON, 'python3', 'python'].filter(Boolean).find((c) => spawnSync(c, ['-c', 'import numpy, scipy, soundfile'], { stdio: 'ignore' }).status === 0)
if (!python) {
  console.error('the score needs a Python with numpy, scipy and soundfile: pip install numpy scipy soundfile, or set MATCHCUT_PYTHON')
  process.exit(1)
}
for (const args of [[sampler, 'fetch', 'vcsl', ...folders], ['score.py']]) {
  const r = spawnSync(python, args, { cwd: here, stdio: 'inherit' })
  if (r.status !== 0) process.exit(r.status ?? 1)
}
