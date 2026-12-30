# Launch film

A film made in code with [matchcut](https://github.com/abundantbeing/matchcut), drawn frame by frame on a canvas.
Use this start for flat, printed, paper, sticker or illustrated looks; `matchcut new` without `--paint` starts a
3D light-field film instead.

- `film.mjs` holds the story in `spec.beats` (each beat's name, words, what it shows, its sound, why it is there
  and the source of any number) and `paint(ctx, frame)`, which draws any frame on its own.
- `brand.json` holds the name, colours and fonts. `npx matchcut brand <your repo or site> --out brand.json` fills it.

```sh
npm install
npm run check
npm run storyboard
npm run render
npm run qa
npm run master -- --audio mix.wav
```

The four beats are the four moves of a feature scene: a moment the viewer knows, the loss, the product at work and
the opening picture fixed. Replace them with your film's own, keep every moment in the beats so the storyboard,
the cue sheet and the sound read the same times, and load the brand's fonts with `fontsource` from `matchcut/node`.
