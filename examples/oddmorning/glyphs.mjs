import { createCanvas, GlobalFonts } from '@napi-rs/canvas'
import { fontsource } from 'matchcut/node'
import { writeFileSync, mkdirSync } from 'node:fs'
mkdirSync('gen', { recursive: true })
GlobalFonts.registerFromPath(fontsource('@fontsource/fredoka', { weight: 600, from: import.meta.url }).path, 'F6')
GlobalFonts.registerFromPath(fontsource('@fontsource/fredoka', { weight: 400, from: import.meta.url }).path, 'F4')
const lines = process.argv.slice(2)
const chars = [...new Set(lines.join('').replace(/ /g, ''))].sort()
const S = 1024, EM = 640, X0 = 150, BASE = 700
const c = createCanvas(S, S), x = c.getContext('2d')
const meta = { S, EM, X0, BASE, glyphs: {}, lines: {} }
for (const ch of chars) {
  x.reset(); x.fillStyle = '#fff'; x.fillRect(0, 0, S, S); x.fillStyle = '#000'; x.font = `${EM}px F6`; x.fillText(ch, X0, BASE)
  meta.glyphs[ch] = { code: ch.charCodeAt(0), adv: x.measureText(ch).width / EM }
  writeFileSync(`gen/g${ch.charCodeAt(0)}.png`, await c.encode('png'))
}
x.font = `${EM}px F6`
for (const l of lines) meta.lines[l] = [...l].map((ch, i) => (x.measureText(l.slice(0, i + 1)).width - x.measureText(ch).width) / EM).concat(x.measureText(l).width / EM)
writeFileSync('gen/glyphs.json', JSON.stringify(meta))
console.log(chars.join(''), Object.entries(meta.lines).map(([k, v]) => k + ' ' + v.at(-1).toFixed(2)).join('\n'))
