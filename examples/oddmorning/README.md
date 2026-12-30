# Oddmorning

A 15 second teaser for an invented breakfast box, made only from its design system ([DESIGN.md](DESIGN.md)). The
brand says it is real things on a table in a low morning sun, that things have weight and drop, squash, wobble and sit
still, and that one thing in the box makes no sense. So the film is one take along a breakfast table, every word is
baked from crust and throws a long shadow, and the thing that makes no sense is a square egg that ends up as the
first letter of the name.

[![Oddmorning teaser](poster.webp)](review.mp4?raw=true)

Nothing here is drawn with a matchcut look. A soft, toy-like table needs soft shadows, light bouncing off the ground,
glossy yolks with the kitchen window in them and motion blur, so the picture comes from a small ray-marched renderer in
C++ that writes raw frames. matchcut masters the film and checks it against the brand's colours.

## The files

| File | What it holds |
|---|---|
| [DESIGN.md](DESIGN.md) | the brand's own design system: the only input |
| [brand.md](brand.md) | the facts read from it, with the section each came from |
| [world.md](world.md) | the world sheet: the film not made, three worlds, the surprise and the storyboard |
| [times.json](times.json) | every moment named once, in beats at 104 BPM, read by the renderer and the score |
| [render.cpp](render.cpp), [scene.h](scene.h), [sdf.h](sdf.h), [trace.h](trace.h), [vec.h](vec.h) | the renderer: the scene as distance fields, soft shadows and bounce light, motion blur where things move |
| [glyphs.mjs](glyphs.mjs), [fields.py](fields.py), [printed.mjs](printed.mjs) | the brand's font measured and baked into distance fields, and the lid and card printed as masks |
| [score.py](score.py), [hits.py](hits.py) | the soundtrack from public-domain recordings (a strumstick, a wooden box, wood knocks, a pan), and a check that each sound lands on its moment |
| [make.mjs](make.mjs) | the build: prepare, stills, the film one second at a time, the sound |
| [brand.json](brand.json) | the brand's colours and shares, for `qa --brand` |

## Build it

From the repository root run `npm ci` and `npm run build` once, then in this folder:

```sh
npm install
npm run prep       # measure the type, bake the fields, compile the renderer
npm run stills     # four full-size stills in out/
npm run film       # the score, the film, the master and its checks
```

It needs a C++17 compiler (`CXX` picks one), ffmpeg, and a Python with numpy, scipy, soundfile and pillow
(`MATCHCUT_PYTHON` picks one). The score fetches the instruments it plays from the Versilian Community Sample Library
(CC0) into `vcsl/` the first time. The film renders one second at a time into `out/parts` and skips the seconds that
exist, so a fix costs a second of film: about a minute and a half for each second on four cores.
