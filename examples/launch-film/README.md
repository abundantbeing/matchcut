# matchcut launch film

A 24 second launch film for matchcut itself, made only in code with the `matchcut` package: no footage, no image
model. One world holds the whole film: the cut mark, a frame with a seam, turns in space above a floor grid, and
the camera never leaves it.

- **cover:** the mark lit in the brand colours, the wordmark and the line. The camera flies into the frame's screen
  (`zoom`), where the terminal is.
- **hook and write:** `npx matchcut new` types in a terminal in front of the mark, the cursor opens (`iris`) into
  the code that writes the film, and the camera eases aside to show the mark beside it.
- **looks:** the same mark through ascii, dither, halftone and solid. A diagonal wipe (`wipe`) carries one look into
  the next, so the object never jumps.
- **brands:** three made-up brands restyle the same mark, wiped on the same diagonal.
- **proof and cta:** the check report fills in, the ring opens (`iris`) onto the wordmark, and the film ends on the command.

`film.json` holds the beats, what each join carries and how it leaves (`out`); `shots.mjs` draws each shot and
hands them to `mc.filmEdit`, which runs the transitions.

```sh
npm install
npm run check
npm run render
npm run qa
npm run sheet
npm run cues
```

`npm run cues` writes `out/cues.json`, the brief for real music and sound design: a whoosh on the zoom into the
terminal, a riser into the first look that peaks on its hit, and the bell on the lockup. The score skill says how
to fill it.
