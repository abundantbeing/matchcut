# matchcut

A motion engine for launch, feature and brand films made in code. You describe a world in 3D, point a real camera at
it, and paint the light it sees in a look: ASCII, dither, pixel, halftone, scan lines or clean shaded 3D. Then the same
package checks the film, scores it, renders it with ffmpeg and masters it for the platforms it goes to.

It is free, MIT licensed and needs no account. It runs in Node with a native canvas, or in the browser and Remotion.

The package is not on npm yet, so start from a clone of the repo:

```bash
git clone https://github.com/abundantbeing/matchcut.git
cd matchcut && npm ci && npm run build
npx matchcut new ../my-film
cd ../my-film && npm install
npm run check && npm run render
```

## The idea

Every frame is three small steps, so any look works with any world:

1. **A light field.** Worlds write luminance, a material id and depth into a grid of cells: `stars`, `planet`,
   `city`, `tunnel`, `floorGrid`, `swarm`, `shards`, `extrude` (a word or logo pushed into 3D) and `march` (any
   signed-distance object you build from `sphere`, `box`, `torus`, `union`, `twist` and friends). Meshes draw in
   with a depth buffer: `lathe` (a profile turned into a solid), `relief` (a mask carved into a slab) or an OBJ,
   STL or PLY file through `parseMesh`. `heightfield` raises a surface toward the camera from a height function (a
   face, a coin, terrain), `sdfMesh` turns any signed-distance shape into a closed mesh (a sculpted head blended
   from `ellipsoid`, `capsule`, `smoothUnion` and `smoothSubtract`) and `transformMesh` bends, stretches or places
   any mesh. All of them are lit with a key and a back light, or broken into points that scatter and morph. `haze`,
   `defocus` and `graduate` give the field air, a focal plane and a dark side for copy.
2. **A look** paints that field: `ascii`, `dither`, `pixel`, `halftone`, `lines` or `smooth`. Materials take the
   brand's colours (`MAT.brand`, `MAT.accent`, `MAT.ink`, `MAT.danger`, `MAT.deep`, `MAT.glass`, `MAT.grid`).
3. **Post** adds bloom, vignette, grain, scan lines and a flash on a cut. Labels are drawn last and the light under
   them is knocked back, so copy reads over a busy world.

Type goes through one `typeSystem` per film: every caption enters the same way, and a word between stars
(`Write it *once*.`) is set in the accent colour. `counter(from, to, t, digits, ',')` counts a number up with its
thousands grouped, and `tracePath(field, points, t)` draws a route or a graph line as far as `t` and returns its
head, so proof can build on screen. On a light paper shot, draw line art in the shot's `overlay` with
`inkPath(ctx, points, t, { color, width })` instead: it strokes a crisp vector line, where a field line breaks into
the grain of the look.
For film titles over a photographed or rendered product, `title(ctx, frame, 'Arca', { at, size, entrance })` sets
crisp type in the overlay that comes into focus letter by letter (`focus`), tracks in (`track`), rises (`rise`) or
fades, holds sharp and leaves with a blur.
For a brand made of print, `press({ width, height, paper, inks })` gives one pen per ink: draw each ink's shapes on
its own pen, then `print(ctx)` lays them on textured paper a few pixels out of register and multiplies where they
overlap, so two inks read as ink and not as flat colour (`examples/night-rail`).

The camera is a real pinhole camera with moves that read like film grammar: `push`, `dolly`, `orbitAround`,
`craneBack`, `rushThrough`, `fall`, `follow`, `shake`, joined with `sequence`.

## A scene in 20 lines

```js
import * as mc from 'matchcut';
import { renderScene } from 'matchcut/node';

const brand = mc.mergeBrand({ name: 'Orbit', palette: { primary: '#ff7a1a', accent: '#2ee6a6' } });
const camera = mc.orbitAround({ target: [0, 0, 0], start: 0, speed: 0.01, radius: [9, 7], height: 1.5 });

const scene = {
  width: 1280,
  height: 720,
  fps: 30,
  frames: 90,
  brand,
  look: { look: 'ascii' },
  post: { bloom: 0.4, vignette: 0.4, grain: 0.04 },
  draw(f, frame) {
    const b = mc.basis(camera(frame), f.width, f.height);
    mc.stars(f, b, frame, { gain: 0.5 });
    mc.planet(f, b, { center: [0, 0, 0], radius: 3, spin: frame * 0.01 });
    mc.label(f, f.width / 2, f.height - 80, 'Orbit 2.0 is live', { size: 40, mat: mc.MAT.ink, align: 'center' });
  },
};

await renderScene(scene, { out: 'hello.mp4', stills: [45] });
```

`look` and `post` can also be functions of the frame, so a film can change look on every beat.

## A film is a spec

A film is a list of beats in seconds, each of a kind: `cover`, `hook`, `problem`, `reveal`, `feature`, `proof`,
`brand`, `cta`, `end` or `transition`. Each beat has
its copy, its look and whether it is a hero moment. `beatAt(spec, frame)` tells a scene which beat it is in, and
`checkFilm(spec)` runs the rules that make launch films work:

- the film opens on a cover frame, lands its claim in a hook in the first 3 seconds and shows the brand;
- every line of copy is short, on screen long enough to read at its word count, and has at most one accent word;
- nothing holds still for too long, and hero beats sit on bar lines when the film has a tempo;
- the film ends on what to do next (a URL, a command or a call to action);
- each platform it is for (`x`, `linkedin`, `youtube`, `shorts`, `reels`, `tiktok`, `producthunt`, `site`) gets a
  format it prefers (`landscape`, `square`, `portrait`, `vertical`), a length under its limit, and on-screen words
  where it autoplays muted.

When a line animates in or out, mark its uninterrupted reading time on the beat in `film.json`. Set
`"copyWindow": [24, 75]` if the whole line first reads at frame 24 and starts disappearing at frame 75.
Count whole frames from zero within this beat, not from the start of the film. The end is exclusive and can
equal the beat's frame count. Without this field, `copy-length` uses the full duration as before.

At 30 fps, a three-second beat has 90 frames. That window leaves 51 clear frames. "Find every take in seconds."
needs 65 at three words per second plus half a second. Finish the entrance at frame 10 instead of 24, or cut
the line to "Find every take." Update the window to match the shot: it tells `checkFilm` what to check, not
the renderer when to draw.

`checkBrand(brand)` warns about ink that will not read on the ground, a primary that disappears, an accent too close
to the primary and a missing name or mark. `scoreFromFilm(spec)` writes a plan for the soundtrack from the beats:
energy per beat, hits on the heroes, a stop before the first reveal and the end card, in a key and palette that a
list of past films can steer away from.

## The command line

| Command | What it does |
|---|---|
| `matchcut doctor` | checks Node, ffmpeg, ffprobe and the canvas renderer |
| `matchcut new <dir> [--remotion]` | starts a film from the starter: `film.json`, `brand.json` and `shots.mjs` |
| `matchcut brand <folder\|url>` | reads colours, fonts and a mark from a repo or a site into `brand.json` |
| `matchcut check <film.json\|film.mjs>` | runs the film and brand checks |
| `matchcut cues <film>` | writes `cues.json`: the acts, a whoosh on each moving transition, a hit on every hero, the riser into the drop and the lockup bell, for the sound designer and `earshot timeline --cues` |
| `matchcut score <film> [--avoid used.json]` | plans a temp score for the code band, to time the cut; `master` refuses the result unless `--allow-temp-score` |
| `matchcut render <scene.mjs>` | renders to H.264 with BT.709 colour, with `--from`, `--to` and `--stills` |
| `matchcut direct <concept.json> [--seed N]` | plans an original film from a prompt and its beats: two cards that change how the subject is seen, timings, a camera move per beat and a join per beat, different on every seed |
| `matchcut board <scene.mjs>` | a timed board before motion is built: one still per shot held for its length, its name and timecode burned in, over `--audio track.wav`, with the shot list beside it as Markdown; `--keys hero:40` picks a shot's frame |
| `matchcut joins <scene.mjs>` | stills across every join, hard cuts included, and how each one lands (`strong`, `soft`, `flat`, `washed`, and `seamless` or `jump` for a `continue`); fails on flat, washed or jump |
| `matchcut text <scene.mjs>` | samples visible canvas text every 4th frame outside joins, plus any named copy proofs: fails a line held over another line for half a second or copy held off the frame, sums up the lines too small for a phone, and boxes the worst frames on a sheet (`--every`, `--out`, `--json`) |
| `matchcut frames <scene.mjs>` | stills of chosen frames without rendering video: `--at 0,90`, `--count 8` or `--beats`; `--raw` shows a shot with no join over it |
| `matchcut looks [scene.mjs]` | one frame in every look, side by side, to pick a look fast |
| `matchcut sheet <video>` | a contact sheet, one frame a second; use `--at 0,0.8,3` for exact decoded timestamps |
| `matchcut qa <video> [--require-audio] [--aspect 16:9] [--brand brand.json]` | checks the cover frame, black, long holds, a single frame that fits neither side of a join, flashing, a flash that washes the blacks to grey, content on the edges, a camera inside a wall, loudness and true peak, and with `--brand` each brand colour's share of the film |
| `matchcut master --video v.mp4` | optional cover (`--cover-mode poster` keeps frame zero), -14 LUFS and -1.5 dBTP, H.264 High, and a phone copy at 720p or below; refuses a temp score |
| `matchcut blender <scene.py> --out plates/hero` | renders a Blender scene built with the studio kit into a plate, a folder of frames, with `--size`, `--samples`, `--frames`, `--only` and `--force`; finds Blender on the PATH, `MATCHCUT_BLENDER`, or a Python with `bpy` |

## Prove essential copy at playback size

Add `copyProof` to the scene and run `matchcut text film.mjs --json`. Set the limits for each layout.
The example checks one line at 360 px playback width, not every tiny label inside the product.

```js
export default {
  ...scene,
  copyProof: [{ frame: 180, text: 'Ready to print', previewWidth: 360, minInkHeight: 12, minTrackingEm: -0.02 }],
};
```

Frames are absolute. Checks inside the requested range run even between regular samples or during joins.
`minInkHeight` measures transformed glyph ink, not font size. Optional `minTrackingEm` checks canvas letter
spacing in px or em. Optional `safe` takes a source-pixel box `{ x, y, w, h }` such as `safeRect(...)`; by
default the whole frame is available. A clipped or undersized line fails. Name a single settled `fillText`
call on the final canvas. Absent, duplicate and compressed calls cannot prove a line and fail the check.
Paths, per-letter animation and text already inside an image need a visual check. Watch the encoded result
at playback size for contrast, touching glyphs and anything covering the line.

## In Remotion

`matchcut new <dir> --remotion` adds a Remotion project over the same shots. `matchcut/remotion` has
`LightCanvas` (a field and look drawn per frame), `SafeArea`, `GlassPanel`, `Pin3D`, `DecodeText`, `KineticLine`,
`BeatSequence` and `useBeat`. Remotion is optional: the Node renderer needs only ffmpeg. Remotion is free for
individuals and companies of up to three people; check its licence before a larger team uses it.

## In Node

Use `matchcut qa final.mp4 --aspect 16:9` to hold a master and its smaller share copy to the same brief.
The check uses the displayed ratio after pixel-aspect and rotation metadata, not resolution or whether
the image inside the frame has bars. Use each deliverable's own ratio for separate native edits.

Use `matchcut qa final.mp4 --require-audio` or `qa({ file, requireAudio: true })` on a scored master and its
phone copy. This fails a missing or unmeasurable playback track, or one whose mono true peak stays below
-40 dBTP. It checks the default track (otherwise the first), so an audible alternate cannot hide a mute mix.
Omit it for intentionally silent pictures. A passing peak does not prove that the music is balanced or in sync.

Use `matchcut qa final.mp4 --brand brand.json` to measure the film against its brand: every pixel is given to the
nearest brand colour, the share of each is printed, and the check warns when another colour takes over the ground
or a colour strays far from the `shares` the brand gives it. `colourShares(file, { colors, shares, ground })` does
the same in code.

`matchcut/node` has `renderScene`, `qa`, `contactSheet`, `still`, `frameSheet`, `master`, `loudness`, `scanRepo`,
`scanUrl`, and `fontsource` and `useFonts`, which load an OFL font from a Fontsource npm package so no font file is
committed.
`blender` renders a scene into a plate and `plate` draws its frames under a shot (`underlay`), so a product lit in
Blender sits beneath matchcut's titles, grade and lockup. `matchcut/blender/matchcut_studio.py` is the studio kit the
scene imports, and `matchcut blender scene.py --shot core` renders one named shot into `plates/core`. In a film that
cuts between plates, give each shot `local: true`: its draw, look, underlay and overlay then count frames from the
shot's own start instead of the film's.
Rendering uses [`@napi-rs/canvas`](https://github.com/Brooooooklyn/canvas) (MIT); install it next to matchcut. The
ASCII look ships [Space Mono](https://fonts.google.com/specimen/Space+Mono) under the SIL Open Font License, so its
glyphs match the table they were measured from.

## With an agent

The [matchcut repo](https://github.com/abundantbeing/matchcut) has agent skills that use this package: `motion`
(looks, camera, worlds and launch rules), `product-film`, `one-take`, `brand-kit`, `deliver`, `score`, `ui-reel`, `keyframes` and `clip-prompts`.
They work with code alone, with recorded product footage, with generated stills or clips, or with all of them.

## Requirements

Node 22 or newer and ffmpeg with ffprobe on the PATH. Python 3 with numpy, scipy and soundfile only for the score
skill's music.
Blender 4.2 or newer, or Python with `pip install bpy`, only for product plates.

## Licence

MIT. Space Mono is under the SIL Open Font License 1.1 (`fonts/OFL.txt`).
