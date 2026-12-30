# Halsey Night Rail

A 15 second teaser for an invented sleeper train, made only from its design system ([DESIGN.md](DESIGN.md)). Every
choice in the film traces back to a line in that file: it is printed in two inks on uncoated paper because the brand
says everything it makes is printed, it moves at constant speed and stops dead because its trains do, and the one red
mark is the brand's one signal colour.

[![Halsey Night Rail teaser](poster.webp)](review.mp4?raw=true)

The line that cuts the logo is the rail, the horizon, the hinge of the night and the bridge of the stencil, and it
never moves. One red disc rides it: the lamp in the colon of 21:40, the train, the sleeper's head on the pillow, the
sun over the sea and the full stop after the tagline. The film is one take: each scene becomes the next through
something the brand already owns (points switch, a flap turns, a ticket is punched).

## The files, in the order they were made

| File | What it holds |
|---|---|
| [DESIGN.md](DESIGN.md) | the brand's own design system: the only input |
| [brand.md](brand.md) | the facts read from it, each with where it was found, and what was chosen where it was silent |
| [world.md](world.md) | the world sheet: the film anyone would make, three worlds and the one chosen, and the storyboard as built |
| [times.json](times.json) | every moment named once, in beats at 100 BPM, read by both the picture and the score |
| [film.mjs](film.mjs) | the picture, drawn with `press` from matchcut: one plate per ink, out of register, multiplied over paper |
| [score.py](score.py) | the soundtrack, played from public-domain recordings with the `score` skill's sampler and placed on `times.json` |
| [brand.json](brand.json) | the brand's colours and shares, so `qa --brand` can check the film against them |

## Build it

From the repository root run `npm ci` and `npm run build` once, then in this folder:

```sh
npm install
npm run frames     # eight stills of the film in out/frames.png
npm run film       # the score, the picture, the master and its checks
```

`npm run film` needs ffmpeg and a Python with numpy, scipy and soundfile (`MATCHCUT_PYTHON` picks one). The score
downloads the instruments it plays from the Versilian Community Sample Library (CC0, about 400 MB) into `vcsl/`
the first time. The render takes about two minutes on a laptop and writes `out/night-rail.mp4`, its phone copy and
the qa report, with each brand colour's share of the film.
