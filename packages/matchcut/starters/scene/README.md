# Launch film

A film made in code with [matchcut](https://github.com/abundantbeing/matchcut).

- `film.json` holds the story: beats, timing, copy, the look of each beat and where it will run.
- `brand.json` holds the name, colours and fonts. Run `npx matchcut brand <your repo or site> --out brand.json` to fill it.
- `shots.mjs` turns each beat into a shot in one world with one camera, painted through the beat's look, and joins
  the shots with the transition each beat names (`out` in `film.json`).

```sh
npm install
npm run check
npm run render
npm run sheet
npm run qa
npm run cues
npm run master -- --audio mix.wav
```

Change the copy and timing in `film.json` first, then the shots in `shots.mjs`. Keep each `copyWindow` in sync
with the animation: count from zero within the beat, starting at the first whole, clear line and stopping just
before the outgoing join. The hook decodes by local frame 26 and the wipe starts at 71, leaving 45 frames for
three words at 30 fps. For a longer hook, finish the decode sooner or give it more room before the wipe. Check
the result with `npm run check`. `npm run cues` writes the brief for the music and sound; put real licensed music
and recorded sound on it.
