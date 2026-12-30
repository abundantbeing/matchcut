import { readFileSync } from 'node:fs'

const brand = JSON.parse(readFileSync(new URL('./brand.json', import.meta.url), 'utf8'))
const { bg, ink, primary, accent } = brand.colors
const W = 1920, H = 1080, FPS = 60

export const spec = {
  title: `${brand.name} launch`,
  claim: 'One sentence: what it does now that it did not before.',
  fps: FPS,
  format: 'landscape',
  platforms: ['x', 'linkedin'],
  brand,
  beats: [
    { id: 'moment', kind: 'hook', start: 0, duration: 2.5, name: 'A moment they know', copy: 'An everyday *moment*.', shows: 'The viewer\'s own world, before the product appears.', sound: 'The room the moment happens in.', notes: 'The first of the four moves: a moment the viewer knows.', out: 'match', carries: 'the circle stays where it was' },
    { id: 'loss', kind: 'problem', start: 2.5, duration: 2.5, name: 'What goes wrong', copy: 'Then it *breaks*.', shows: 'The loss, happening, large in frame.', sound: 'One clear sound on the frame it breaks.', notes: 'The turn of the scene: the biggest, clearest picture.', out: 'wipe', carries: 'the ground wipes back to the light' },
    { id: 'work', kind: 'proof', start: 5, duration: 3, name: 'The product at work', copy: '*3* steps, for real.', source: 'replace with the run of the product that gave this number', shows: 'Each real step with its own picture.', sound: 'A sound per step, the pitch rising.', notes: 'The real mechanism, from a run of the product.', out: 'continue', carries: 'the camera keeps moving into the last picture' },
    { id: 'fixed', kind: 'end', start: 8, duration: 2.5, name: 'The same picture, fixed', copy: 'Fixed.', shows: 'The opening picture again, now whole, then the mark.', sound: 'The opening sound, resolved.', notes: 'The feature line is said here, once.' },
  ],
}

const ease = (t) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3
const at = (frame) => spec.beats.find((b) => frame / FPS < b.start + b.duration) ?? spec.beats.at(-1)
const plain = (copy) => copy.replace(/\*/g, '')

const paint = (ctx, frame) => {
  const t = frame / FPS
  const beat = at(frame)
  const local = (t - beat.start) / beat.duration
  ctx.fillStyle = beat.kind === 'problem' ? ink : bg
  ctx.fillRect(0, 0, W, H)
  const k = spec.beats.indexOf(beat)
  const r = 120 + 40 * Math.sin(t * 1.3)
  ctx.fillStyle = beat.kind === 'problem' ? primary : k === 3 ? accent : primary
  ctx.beginPath()
  ctx.arc(W * (0.3 + 0.4 * ease(local)), H * 0.42, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = beat.kind === 'problem' ? bg : ink
  ctx.font = `600 ${Math.round(H * 0.07)}px ${brand.fonts.display}, serif`
  ctx.globalAlpha = ease(local * 4)
  ctx.fillText(plain(beat.copy), W * 0.1, H * 0.8)
  ctx.globalAlpha = 1
}

export default { width: W, height: H, fps: FPS, frames: Math.round(spec.beats.at(-1).start * FPS + spec.beats.at(-1).duration * FPS), paint }
