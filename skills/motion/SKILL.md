---
name: motion
description: Use when a launch, feature, product or brand film should be made in code as motion graphics - 3D worlds, ASCII, dither, halftone, pixel, line or smooth light, a flying camera, text that forms from particles, a planet, a city, a tunnel, logos that extrude - for any brand, with or without footage, music or image generation. Builds on the matchcut npm package (Node or Remotion). Covers picking a style that fits the brand and the feature, writing the beats, building shots, and checking every frame.
---

# motion

A matchcut motion film is a short story told with light. Every shot writes light into a field (worlds, text,
particles, 3D shapes), a **look** decides how that light is painted (ASCII, dither, halftone, pixel, lines,
smooth), and a **camera** moves through it. Change the look and the same film becomes another style; change
the brand and it becomes another company's film. Nothing is a template: the shots are code you write for this
product.

```sh
git clone https://github.com/abundantbeing/matchcut.git && cd matchcut && npm ci && npm run build
npx matchcut new ../my-film         # from the clone (matchcut is not on npm yet): a Node project, straight to H.264
npx matchcut new ../my-film --remotion # the same shots, plus a Remotion studio
npx matchcut new ../my-film --paint    # a canvas you paint frame by frame: flat, print, paper, sticker looks
cd ../my-film && npm install
npx matchcut brand <repo or site> --out brand.json
npm run check && npm run render && npm run sheet && npm run qa
```

| File | What it holds |
|---|---|
| `film.json` | the story: beats with `kind`, `start`, `duration`, `copy`, `look`, `hero`, `showsBrand`; `platforms`; `url` |
| `brand.json` | name, colours (`bg`, `ink`, `primary`, `accent`, `danger`), fonts, logo files |
| `shots.mjs` | one function per beat id: the worlds, the camera and the copy for that beat |

## The run

1. **Know what changed, from the product itself.** Read the code, docs or screen of each feature the film shows,
   run it once and keep the real result (`references/feature-scenes.md`, step 1). Then one sentence: what the
   product does now that it did not before. That sentence is the `claim`. If it does not fit in nine words, the
   film is about two things; pick one.
2. **Read the brand** (`brand-kit` skill). Never invent a logo or a colour the brand does not use.
3. **Pick the style from the brand's world**, never from the last film. The `brand-kit` skill's world sheet names the
   material, light, camera, pace and joins; draw that material. A brand made of light, signal or text can take a look
   from `references/looks.md` (one carries the film, at most two others appear as a turn). A printed brand is drawn
   with `press`, a soft product as lit 3D, an app from its real screens (`brand-kit/references/renderers.md`). State
   the choice in one line with the fact it rests on, and run the swap test on the storyboard.
4. **From a prompt, direct before you build.** When the ask is an idea ("a moon exploding") rather than a product
   walkthrough, follow `references/concept-to-film.md`: draw cards with `npx matchcut direct concept.json`, write
   beats as actions with a subject each, let the director plan the camera and the joins, and score every join with
   `npx matchcut joins` (`references/joins.md`) across a few seeds before the full render.
5. **Write the beats** in `film.json`. Set the first image around the most legible action or evidence, then
   arrange reveal, proof, and close to fit the brief. If this is an approval-first board, stop there; otherwise
   render the cut. Use a URL or command only when there is a real one. Copy is
   nine words or fewer per line and gets 1 s per 3 words plus half a second. When a reveal or a join hides
   part of the line, mark `"copyWindow": [24, 75]` on the beat using the actual local frames: the first clear
   frame and the first no longer clear. That example counts 24 through 74. Without it the whole beat counts.
   Run `npx matchcut check film.json` until it has no errors.
6. **Build each shot** in `shots.mjs` from `references/camera-and-worlds.md`: a world for the place, a move for the
   camera, the product's own shape or name for the subject. Use what the person has:

   | They have | Build with |
   |---|---|
   | code only | worlds, SDF shapes, `maskFromText` on the name, `extrude` of the wordmark, `swarm` into the logo |
   | a logo or screenshots | `maskFromImage` into `extrude`, `swarm` or `stamp`; screenshots through a look as a shot |
   | clips or recordings | the `ui-reel` skill for the product shots; this skill for the open, the turns and the end |
   | an image or video model | the `keyframes` and `clip-prompts` skills for a generated cold open; `maskFromImage` a still |
   | music | fit the cut to it with the `score` skill; `npx matchcut cues film.mjs` writes the cue sheet for the sound |

   A prompt can name any subject: chess pieces, a carved wall, a statue. Build it as a lit mesh with depth and
   one type system from `references/subjects-and-meshes.md`, which also lists the free 3D sources and their
   licences.

   Shape the story and the copy with `references/story-and-type.md`: a question and its answer, one true number,
   one sentence across the shots, one accent word per line (`*word*`), and the pace measured across current
   launch films. Every feature scene follows `references/feature-scenes.md`: a moment the viewer knows, the loss,
   the real steps, the opening picture fixed. Give each beat a `name`, what it `shows`, its `sound`, its reason in
   `notes` and the `source` of any number, so the storyboard and the check can read them.

7. **Look before rendering it all.** If the person chose a storyboard, build it now:
   `npx matchcut storyboard film.mjs --audio out/score.wav --brand brand.json` drafts every beat at half size with
   its sound into `storyboard/index.html`, a page they open from disk to play the film, approve a scene or ask for
   a change, and hand the notes back as text or `notes.md`. Redo only the scenes they marked
   (`--only id,id` keeps the old version beside the new one) and render the full film only once every scene is
   approved. `npx matchcut frames film.mjs --beats` writes a still of every beat without
   rendering video (`--raw` shows a shot with no join over it). `npx matchcut looks film.mjs --frame N` shows one frame in every look;
   `npm run render` with `--stills` writes full-size frames of each beat. Read them at full size. Verify each
   `copyWindow` with joins on: add the beat's start frame to each boundary. For a beat starting at frame 90,
   check the example above with `npx matchcut frames film.mjs --at 113,114,164,165`. If the words blur or
   disappear too soon, fix the shot or shorten the copy, update the window and run `check` again.
8. **Text, joins, render, sheet, QA.** `npx matchcut text film.mjs`, `npx matchcut joins film.mjs`, `npm run render`,
   `npm run sheet`, `npm run qa`. `text` reads every line of type the film draws and fails a line held over another
   line or copy held off the frame (its sheet boxes the clash in red); lines too small for a phone are listed as a
   warning. `joins` fails a flat or washed join. QA fails a film that opens black, holds still past 2.5 s, flashes more than
   3 times a second, or puts content on the frame's edge.
9. **Sound and master** (`score`, then `deliver`): `npx matchcut cues film.mjs --out out/cues.json` is the brief;
   real licensed music and recorded sound go on it (the `score` skill, part A), then `npx matchcut master --video
   out/film.mp4 --audio mix.wav --cover out/frame-00015.png`. The code band is a temp track for timing only, and
   `master` refuses it.
10. **Review twice.** The contact sheet and every hero frame at full size, then the finished file. Every problem
   becomes a check, a test or a lint rule before it is fixed, so no later film repeats it.

## Rules

- **The first frame is the cover.** It is what feeds and chat apps show. The brand or the product is on it.
- **Something moves every frame.** Camera drift at the least; no dead holds, no hard stops between beats.
- **Copy reads.** Labels knock the light out behind themselves; keep that on. Keep copy inside `safeRect`.
- **One idea per beat.** A beat that needs two lines of copy is two beats.
- **The feature is real.** Show what the product actually does, step by step, not one effect standing in for it. No
  invented numbers, customers or quotes, and no claim wider or narrower than the product backs: a scene that shows
  one small part of a broad feature reads as all of it.
- **Say a claim once.** A line repeated across two scenes reads as filler; the second scene shows what the first
  claimed. `check` warns when a line comes twice.
- **Every number comes from a run.** A count, score or time on screen is the one the product gave when you ran it,
  named in the beat's `source`. `check` warns when one has none.
- **Pass the quick test** in `references/feature-scenes.md` on the storyboard and on the finished film: cover the
  logo, mute it, look at the turn at phone width, read only the big words, count the claims, trace the numbers.
- **Words read at once.** Settled for 1.2 s or more, whole in frame, never crossed by a line or another word, at a
  size a phone can read. `matchcut text` checks the frames.
- **One clock.** Every moment is named once, in beats, in a file both picture and sound read; every random number
  comes from `hash` or `rng`, so any frame can be drawn alone and parts render in parallel.
- **Free and open.** Everything here is MIT or OFL. Remotion is free for individuals and teams of up to three
  people; larger companies need its company licence, so the Node renderer is the default.
