import { createCanvas, GlobalFonts } from '@napi-rs/canvas'
import { fontsource } from 'matchcut/node'
import { writeFileSync } from 'node:fs'
GlobalFonts.registerFromPath(fontsource('@fontsource/fredoka', { weight: 600, from: import.meta.url }).path, 'F6')
GlobalFonts.registerFromPath(fontsource('@fontsource/fredoka', { weight: 400, from: import.meta.url }).path, 'F4')
const cover = (W, H, paint) => { const c = createCanvas(W, H), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; paint(x); const d = x.getImageData(0, 0, W, H).data, f = new Float32Array(W * H); for (let i = 0; i < f.length; i++) f[i] = d[i * 4] / 255; return f }
const save = (n, layers) => writeFileSync(n, Buffer.concat(layers.map(f => Buffer.from(f.buffer))))
const W = 1400, H = 700, em = 236, word = 'ddmorning'
const probe = createCanvas(9, 9).getContext('2d'); probe.font = `${em}px F6`
const o = probe.measureText('o').width, full = probe.measureText('oddmorning').width, x0 = (W - full) / 2, base = 400
const egg = (x, cx, cy, r) => { x.beginPath(); for (let i = 0; i <= 200; i++) { const a = i / 200 * Math.PI * 2, k = r * (1 + .10 * Math.cos(2 * a) + .065 * Math.sin(3 * a) + .05 * Math.cos(5 * a) - .045 * Math.sin(4 * a)); x.lineTo(cx + k * Math.cos(a), cy + k * Math.sin(a)) } x.fill() }
const ox = x0 + o * .48, oy = base - em * .245
save('gen/lid.bin', [cover(W, H, x => { x.font = `${em}px F6`; x.fillText(word, x0 + o, base) }), cover(W, H, x => egg(x, ox, oy, em * .285)), cover(W, H, x => { x.beginPath(); x.arc(ox + em * .035, oy - em * .02, em * .115, 0, 7); x.fill() })])
const CW = 1800, CH = 414
save('gen/card.bin', [cover(CW, CH, x => { x.textAlign = 'center'; x.font = '112px F6'; x.fillText('The Saturday Box, from 14 a week', CW / 2, 182); x.font = '108px F4'; x.fillText('oddmorning.example', CW / 2, 322) })])
