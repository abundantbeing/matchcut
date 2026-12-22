# Launch cuts

[Screening room: eleven more final cuts](screening/README.md) includes app features, product launches and motion studies.

Pick a poster to open a full-length review with sound. Download the MP4 if your viewer shows a file page.
These are fictional products. Each folder pairs an editable 60 fps beat plan with a small, runnable part
of the production. The 480p reviews play at 30 fps. Use seconds to compare them with the plans.

| [![Tern fold-flat tray](tern/poster.webp)](tern/review.mp4?raw=true) | [![Shadepath route comparison](shadepath/poster.webp)](shadepath/review.mp4?raw=true) |
| --- | --- |
| [**Tern**](tern/film.json) · 22.50 s · 96 BPM. Follow the clasp from a corner detail to a tray that packs flat. | [**Shadepath**](shadepath/film.json) · 24 s · 100 BPM. See what three extra minutes buy on the walk to the quay. |
| [![Rillo pattern roller](rillo/poster.webp)](rillo/review.mp4?raw=true) | [![Peel Press sticker sheet](peel-press/poster.webp)](peel-press/review.mp4?raw=true) |
| [**Rillo**](rillo/film.json) · 25.60 s · 112.5 BPM. Watch the red roller leave and the blue one take its place. | [**Peel Press**](peel-press/film.json) · 27.73 s · 112.5 BPM. Track one tiger from an editable border to a notebook. |

| [![Splitline kart comparison](splitline/poster.webp)](splitline/review.mp4?raw=true) | [![Stillwater ink and ocean](stillwater/poster.webp)](stillwater/review.mp4?raw=true) | [![Rota gears and rosette](rota/poster.webp)](rota/review.mp4?raw=true) |
| --- | --- | --- |
| [**Splitline**](splitline/film.json) · 25 s. Trace a 0.42 s faster lap to the sector that changed it. | [**Stillwater**](stillwater/film.json) · 24 s. An ink stroke turns into an ocean print and returns to the bottle. | [**Rota**](rota/film.json) · 24 s. Two gears draw one rosette in two colors. |

[First-cut notes](first-cut-notes.md) separate problems the export needed fixed from decisions about style and pacing.

## Adapt an edit

From the repository root, run `npm ci` and `npm run build` once. Copy a plan, replace the claim and
the action in each beat, then run these three checks with the corresponding paths:

```sh
node packages/matchcut/bin/matchcut.mjs check examples/launch-cuts/tern/film.json
node packages/matchcut/bin/matchcut.mjs cues examples/launch-cuts/tern/film.json --out out/tern-cues.json
node packages/matchcut/bin/matchcut.mjs qa examples/launch-cuts/tern/review.mp4 --aspect 16:9 --require-audio
```

The plans omit invented URLs, so `ends-on-action` warns. Give a real launch its destination.
The generated cues are candidates for a new score, not transcriptions of the mixes. The plans describe
the edit, not every drawing, camera or sound needed to rebuild a master.

## Rehearse a mechanism

Try these quick plates with Blender installed. Remove `--only` to render all the local frames. Use
`--force` when revising a plate. These simplified rigs isolate the motion from the finished art direction.

```sh
node packages/matchcut/bin/matchcut.mjs blender examples/launch-cuts/tern/unfold.py --out plates/unfold --only 1,56,117,150
node packages/matchcut/bin/matchcut.mjs blender examples/launch-cuts/rillo/swap.py --out plates/swap --only 1,56,91,150
```

- **Tern, 15.00 to 17.50 s:** the four panels turn around separate hinges. Change the release times
  in [unfold.py](tern/unfold.py) to compare a staggered opening with a simultaneous one.
- **Rillo, 5.87 to 8.53 s:** [swap.py](rillo/swap.py) computes axle rotation from distance divided by
  radius. Change the travel and watch the metal pin. It should roll with the floor, not slide over it.

## Prove the result behind a screen

```sh
node examples/launch-cuts/shadepath/readouts.mjs
node examples/launch-cuts/peel-press/sheet.mjs
```

- **Shadepath:** at 09:00 the short route is 8 minutes with 3% shade. The alternative is 11 minutes
  with 72% shade. [The model](shadepath/town.mjs) recomputes both paths in a fictional town, not a
  real navigation or exposure forecast. The check covers 4,142 combinations of departure, destination
  and preference, including the four readouts used in the film.
- **Peel Press:** [the sheet generator](peel-press/sheet.mjs) checks three illustrations at four
  border widths and writes `out/Peel-Press.svg`. Toggle the Artwork and CutContour groups to compare
  the outlines with the printed sheet. The same six positions drive both layers.
