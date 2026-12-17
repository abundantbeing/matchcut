# Looks

A look paints the light field. The same shots work in every look, so pick by feel, then tune.

| Look | Reads as | Fits | Tune |
|---|---|---|---|
| `ascii` | a terminal, code, hacker films, data | developer tools, CLIs, AI agents, security, infra | `cell` (12 to 18), `contrast`, `edge` (off by default; 0.25 to 0.4 swaps in outline glyphs at hard edges, which reads as letter noise below a cell of 20), `ramp`, `onTwos` for a stop-motion beat |
| `dither` | print, early Mac, game boy, editorial | design tools, indie apps, retro brands, anything monochrome | `pixel` (3 to 6), `pattern` (`bayer8`, `floyd`, `atkinson`), `levels` 2 to 4 |
| `pixel` | a game, a chip, a sprite | games, consumer apps, playful launches | `pixel` (6 to 12), `levels` |
| `halftone` | a poster, a magazine, a comic | marketing, media, commerce, brands with print roots | `cell` (8 to 14), `shape` (`dot`, `square`, `diamond`), `max` |
| `lines` | a scope, a scanner, a seismograph | audio, hardware, analytics, monitoring | `gap` (5 to 9), `weight`, `lift` for a raised relief |
| `smooth` | light itself, glass, a premium render | end cards, luxury and finance, the brand moment | `sample` (2 to 4); pair with `bloom` 0.6 to 1 |

## Picking

- **The product's own medium first.** A terminal tool in `ascii`; a design tool in `dither` or `halftone`.
- **The brand second.** A brand with one strong colour and black reads in every look. A brand with many colours
  reads best in `smooth` or `halftone`; ASCII and dither flatten it to two or three levels per material.
- **A turn third.** Switch look on a hero beat to mark it (ASCII film, smooth end card). Two switches a film at most.
- **Materials carry colour.** `MAT.brand` is the primary, `MAT.accent` the accent, `MAT.ink` text and UI, `MAT.grid`
  and `MAT.deep` the world, `MAT.danger` the problem, `MAT.glass` reflections. Keep the subject in `brand` and the
  world in `grid` or `deep`, so the eye finds the subject in any look.

## Post

`grain` 0.04 to 0.06 everywhere; `vignette` 0.35 to 0.5; `bloom` 0.3 in pattern looks and up to 1 in `smooth`;
`scanlines` only for a screen. A hero hit is a `bloom` spike (base + 1 to 1.5, falling over 4 frames) on the frame the subject lands: it brightens only what is lit. `flash` lifts the whole frame, so keep it at 0.2 to 0.35 for a frame that is already full, never an empty one and never on every cut; QA `washes` catches the rest.
