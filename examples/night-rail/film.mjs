import { readFileSync } from 'node:fs'
import * as mc from 'matchcut'
import { fontsource, nodeCanvas, useFonts } from 'matchcut/node'

await nodeCanvas()
const here = import.meta.url
await useFonts([
  fontsource('@fontsource/barlow-condensed', { weight: 600, family: 'HalseyCond', from: here }),
  fontsource('@fontsource/barlow', { weight: 400, family: 'HalseyText', from: here }),
])

const T = JSON.parse(readFileSync(new URL('./times.json', here), 'utf8'))
export const W = 1920, H = 1080, FPS = 60, DURATION = T.end * 60 / T.bpm
const at = beat => Math.round(beat * 60 / T.bpm * FPS)
const F = Object.fromEntries(Object.entries(T).map(([k, v]) => [k, at(v)]))

const LINE = 594, RULE = 12, TRAIN = 18, DIVE = 13, PLATE = 36
const DOT = 58, DOT_X = 960, DOT_BED = DOT_X + (F.asleep - F.bedStop) * TRAIN
const run = (f, from, to, speed) => Math.max(0, Math.min(f, to) - from) * speed

const { pens, start, print } = mc.press({
  width: W,
  height: H,
  paper: '#efe9da',
  inks: { rail: { color: '#1d2a4d', density: .945 }, fog: { color: '#b9c4c9', offset: [-3, 2], density: .93 }, signal: { color: '#e2442f', offset: [3, -2] } },
})
const { rail, fog, signal } = pens
const plates = Object.values(pens)

const disc = (p, x, y, r) => { p.beginPath(); p.arc(x, y, r, 0, Math.PI * 2); p.fill() }
const cut = (p, paint) => { p.save(); p.globalCompositeOperation = 'destination-out'; paint(p); p.restore() }
const cutAll = paint => plates.forEach(p => cut(p, paint))
const clipAll = (shape, paint) => { plates.forEach(p => { p.save(); p.beginPath(); shape(p); p.clip() }); paint(); plates.forEach(p => p.restore()) }
const moveAll = (move, paint) => { plates.forEach(p => { p.save(); move(p) }); paint(); plates.forEach(p => p.restore()) }
const text = (p, s, x, y, size, face = 'HalseyText', track = 0) => { p.font = `${size}px ${face}`; p.letterSpacing = `${track}px`; p.textAlign = 'left'; p.fillText(s, x, y) }
const sign = (p, s, x, y, size) => text(p, s, x, y, size, 'HalseyCond', -size * .012)

const CELL = .447, COLON = .235
const clock = (p, s, x, y, size) => {
  p.font = `${size}px HalseyCond`; p.letterSpacing = '0px'; p.textAlign = 'center'
  let pen = x
  for (const c of s) {
    if (c === ':') { disc(p, pen + size * COLON / 2, y - size * .165, size * .066); disc(p, pen + size * COLON / 2, y - size * .54, size * .066); pen += size * COLON } else { p.fillText(c, pen + size * CELL / 2, y); pen += size * CELL }
  }
  return pen - x
}
const wide = (s, size) => [...s].reduce((a, c) => a + size * (c === ':' ? COLON : CELL), 0)
const seam = (p, x0, x1, y = LINE) => { p.save(); p.globalCompositeOperation = 'xor'; p.fillRect(x0, y - RULE / 2, x1 - x0, RULE); p.restore() }

const quarter = (p, x, y, r, side) => {
  p.beginPath(); p.moveTo(x, y)
  if (side > 0) { p.arc(x + r, y, r, Math.PI, Math.PI * 1.5); p.lineTo(x + r, y) } else { p.lineTo(x, y - r); p.arc(x, y, r, Math.PI * 1.5, Math.PI * 2) }
  p.closePath(); p.fill()
}

const HILLS = [[0, 300, 1], [300, 420, -1], [730, 560, 1], [1290, 360, -1], [1720, 300, 1], [2020, 200, -1], [2260, 420, 1]]
const hills = (p, shift, y) => { for (const [x, r, side] of HILLS) if (x - shift < W + 10 && x + r - shift > -10) quarter(p, x - shift, y, r, side) }

const BIG = 880, BIG_X = (W - wide('21:40', BIG)) / 2, BIG_Y = 878
const JUNCTION = DOT_X + (F.junction - F.depart) * TRAIN
const DROP = (F.level - F.junction) * DIVE
const LEVEL_X = JUNCTION + DROP
const WORLD_END = (F.junction - F.depart) * TRAIN + DROP + (F.bedStop - F.level) * TRAIN

const BED = { w: 1300, h: 520, pillow: 164, gap: 36 }
BED.x = DOT_BED + BED.pillow / 2 + BED.gap - BED.w
BED.y = LINE - BED.h / 2
const NECK = DOT_BED - BED.pillow / 2 - 24
const WINDOW = { x: 960, y: 477, r: 840 }
const LOGO = { x: DOT_BED, y: LINE - 35, r: 250 }
const SUN = 212
const NAME_X = 726

const dot = (x, y, r = DOT) => { cut(rail, p => disc(p, x, y, r + 3)); cut(fog, p => disc(p, x, y, r + 6)); disc(signal, x, y, r) }
const box = (p, x, y, w, h) => p.rect(x, y, w, h)
const ring = (p, x, y, r) => { p.moveTo(x + r, y); p.arc(x, y, r, 0, Math.PI * 2) }

function bed(edge, sentence) {
  const { x, y, w, h, pillow, gap } = BED
  rail.save(); rail.lineWidth = RULE
  rail.strokeRect(x + RULE / 2, y + RULE / 2, w - RULE, h - RULE)
  fog.fillRect(DOT_BED - pillow / 2, y + gap, pillow, h - gap * 2)
  rail.restore()
  rail.save(); rail.beginPath(); box(rail, x, y, NECK - x, h); rail.clip()
  if (edge > x) rail.fillRect(x, y, edge - x, h)
  rail.globalCompositeOperation = 'xor'
  sign(rail, '200 by 80.', x + 42, LINE + 100, 282)
  rail.restore()
  if (sentence) text(rail, 'The bed is', x, y - 58, 104)
}

function departure(f) {
  const slide = (F.arrive - Math.min(f, F.arrive)) * TRAIN
  clock(rail, '21:40', BIG_X + slide, BIG_Y, BIG)
  const colon = BIG_X + slide + BIG * (CELL * 2 + COLON / 2)
  cut(rail, p => disc(p, colon, BIG_Y - BIG * .54, BIG * .066 + 2))
  text(rail, 'Departs', BIG_X + 30, 176, 104)
  text(rail, 'Bring a book.', BIG_X + 30 + (F.book - Math.min(f, F.book)) * TRAIN, 1016, 104)
  return colon
}

function track(f) {
  const turned = Math.min(1, run(f, F.points - 8, F.points, 1 / 8)) * Math.PI / 4
  rail.save(); rail.lineWidth = RULE; rail.lineJoin = 'miter'
  rail.globalCompositeOperation = 'xor'
  const blade = 236, reach = blade * Math.SQRT1_2
  rail.fillRect(-20, LINE - RULE / 2, JUNCTION + 20, RULE)
  rail.fillRect(JUNCTION + blade, LINE - RULE / 2, 3000, RULE)
  rail.globalCompositeOperation = 'source-over'
  rail.beginPath(); rail.moveTo(JUNCTION + reach, LINE + reach); rail.lineTo(LEVEL_X, LINE + DROP); rail.lineTo(LEVEL_X + 30, LINE + DROP); rail.stroke()
  rail.fillRect(LEVEL_X + 20, LINE + DROP - RULE / 2, BED.x + WORLD_END - LEVEL_X - 20, RULE)
  rail.translate(JUNCTION, LINE); rail.rotate(turned); rail.fillRect(-2, -RULE / 2, blade + 2, RULE)
  rail.restore()
}

function world(f, x, y) {
  moveAll(p => p.translate(-x, -y), () => {
    if (x < 2000) departure(F.depart)
    clock(rail, '23:15', 1960, LINE - 26, 470)
    sign(rail, 'Aldermoor', 1972, LINE + 160, 190)
    clock(rail, '01:52', 2950, LINE - 26, 760)
    const side = JUNCTION - 60, wideBand = 560
    rail.beginPath(); rail.moveTo(side - wideBand + 6, LINE + 6); rail.lineTo(side + 6, LINE + 6); rail.lineTo(side + DROP, LINE + DROP + RULE / 2); rail.lineTo(side + DROP - wideBand, LINE + DROP + RULE / 2); rail.fill()
    rail.save(); rail.globalCompositeOperation = 'xor'; sign(rail, 'Fell Junction', 2972, LINE + 160, 190); rail.restore()
    track(f)
  })
}

function day(f) {
  if (f < F.depart) {
    const colon = departure(f)
    seam(rail, 0, W)
    dot(colon, Math.min(LINE, BIG_Y - BIG * .54 + run(f, F.lampDrop, F.depart, TRAIN)))
    return
  }
  const x = run(f, F.depart, F.junction, TRAIN) + run(f, F.junction, F.level, DIVE) + run(f, F.level, F.bedStop, TRAIN)
  const y = run(f, F.junction, F.level, DIVE)
  const rolled = DOT_X + run(f, F.bedStop, F.asleep, TRAIN)
  const bedX = WORLD_END - x
  if (y < LINE) hills(fog, x * .5 - W - 20, LINE - RULE / 2 - y)
  world(f, x, y)
  moveAll(p => p.translate(bedX, DROP - y), () => { bed(rolled - DOT - 20 - bedX, true) })
  dot(rolled, LINE)
}

const NIGHT_HILLS = [[-60, 300, 1], [240, 380, -1], [620, 330, 1], [1010, 470, 1], [1480, 360, -1], [1840, 300, 1], [2200, 420, 1], [2620, 340, -1]]
function night(f, cx) {
  const { y, r } = WINDOW
  cutAll(p => disc(p, cx, y, r))
  disc(rail, cx, y, r)
  const shift = (f - F.windowStop + 60) * 9
  const range = p => NIGHT_HILLS.forEach(([x, h, side]) => quarter(p, x - shift + 300, LINE - RULE / 2, h, side))
  rail.save(); rail.beginPath(); ring(rail, cx, y, r + 2); rail.clip(); cut(rail, range); rail.restore()
  clipAll(p => ring(p, cx, y, r), () => {
    cut(rail, p => disc(p, 640, 176, 78))
    range(fog)
    seam(rail, 0, W)
    cutAll(p => p.fillRect(BED.x - RULE, BED.y - RULE, BED.w + RULE * 2, BED.h + RULE * 2))
    cut(rail, p => { text(p, 'The window is larger.', BED.x, BED.y + BED.h + 132, 104) })
  })
  cutAll(p => p.fillRect(BED.x, BED.y, BED.w, BED.h))
  bed(NECK, false)
  dot(DOT_BED, LINE)
}

const WAVES = [32, 66, 106, 152, 204, 262, 326, 396, 472]
const GAPS = [[140, 90], [620, 130], [330, 70], [900, 160], [90, 120], [560, 90], [760, 190], [250, 110], [500, 150]]
function morning(f, ox = 0) {
  const risen = f < F.sheet
  moveAll(p => p.translate(-ox, 0), () => {
    sign(rail, 'Port Vesper', 306, 196, 190)
    clock(rail, '08:40', 292, LINE - 26, 440)
    clipAll(p => box(p, 0, 0, W * 2, LINE), () => risen && disc(signal, DOT_BED, LINE, SUN))
    seam(rail, 0, W)
    clipAll(p => { p.moveTo(0, LINE); ring(p, WINDOW.x, WINDOW.y, WINDOW.r) }, () => clipAll(p => box(p, 0, LINE + 6, W, H), () => {
      fog.fillRect(0, LINE, W, H)
      WAVES.forEach((d, i) => {
        const half = SUN * (.94 - i * .095), sway = i % 2 ? 16 : -16, period = 1130, [from, width] = GAPS[i], shift = f * (2 + i % 3) % period
        const gaps = [[DOT_BED - half + sway, DOT_BED + half + sway], ...[0, 1, 2, 3].map(k => [from - shift + k * period, from - shift + k * period + width])].sort((a, b) => a[0] - b[0])
        let pen = 0
        for (const [a, b] of [...gaps, [W, W]]) { if (a - pen > 14) rail.fillRect(pen, LINE + d, a - pen, RULE); pen = Math.max(pen, b) }
      })
    }))
  })
}

function turning(f) {
  const { x, y, r } = WINDOW, angle = run(f, F.flap, F.morning, Math.PI / (F.morning - F.flap)), c = Math.cos(angle)
  const upper = p => { const a = Math.asin((LINE - y) / r); p.arc(x, y, r, a, Math.PI - a, true); p.closePath() }
  const lower = p => { const a = Math.asin((LINE - y) / r); p.arc(x, y, r, a, Math.PI - a); p.closePath() }
  morning(f)
  clipAll(lower, () => night(f, x))
  if (Math.abs(c) < .001) return
  const squash = k => p => { p.translate(0, LINE); p.scale(1, k); p.translate(0, -LINE) }
  moveAll(squash(Math.abs(c)), () => clipAll(c > 0 ? upper : lower, () => {
    cutAll(p => p.fillRect(0, -400, W, H + 800))
    c > 0 ? night(f, x) : morning(f)
  }))
}

function logo(x, f) {
  const { y, r } = LOGO, fall = run(f, F.punch, F.sheet, PLATE)
  cutAll(p => disc(p, x, y, r))
  disc(rail, x, y, r)
  if (fall < r * 2) clipAll(p => ring(p, x, y, r), () => moveAll(p => p.translate(0, fall), () => clipAll(p => ring(p, x, y, r - 6), () => { cutAll(p => p.fillRect(0, 0, W, H)); morning(f) })))
  cutAll(p => p.fillRect(x - r - 2, LINE - RULE / 2, r * 2 + 4, RULE))
}

function arrival(f) {
  const gone = Math.max(0, f - F.sheet)
  if (gone * 60 < W + 60) morning(f, gone * 60)
  logo(LOGO.x - run(f, F.sheet, F.sheetStop, PLATE), f)
  if (!gone) return
  const row = late => (F.sheetStop + late - Math.min(f, F.sheetStop + late)) * PLATE
  seam(rail, NAME_X + row(4), W + 40 + row(4))
  sign(rail, 'Halsey Night Rail', NAME_X + row(4), LINE - 64, 190)
  text(rail, 'Sleep the distance', NAME_X + row(9), LINE + 148, 122)
  sign(rail, 'Berth One. From 89.', NAME_X + row(18), LINE + 290, 122)
  text(rail, 'halseyrail.example', NAME_X + row(27), LINE + 396, 80)
  rail.font = '122px HalseyText'
  const stop = NAME_X + rail.measureText('Sleep the distance').width + 26
  if (f > F.sheetStop) dot(stop + (F.fullStop - Math.min(f, F.fullStop)) * TRAIN, LINE + 148 - 17, 17)
}

export function draw(ctx, t) {
  const f = Math.round(t * FPS)
  ctx.reset?.()
  start()
  if (f < F.flap) day(f)
  const cx = WINDOW.x + (F.windowStop - Math.min(f, F.windowStop)) * PLATE
  if (f < F.flap && cx - WINDOW.r < W) night(f, cx)
  if (f >= F.flap && f < F.morning) turning(f)
  if (f >= F.morning && f < F.punch) morning(f)
  if (f >= F.punch) arrival(f)
  print(ctx)
}

export default { width: W, height: H, fps: FPS, frames: Math.round(DURATION * FPS), paint: (ctx, frame) => draw(ctx, frame / FPS) }
