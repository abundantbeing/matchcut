# matchcut launch film

A 24 second launch film for matchcut itself, made only in code with the `matchcut` package: no footage, no image
model. One world holds the whole film: the cut mark, a frame with a seam, turns in space above a floor grid, and
the camera never leaves it.

- **cover:** the mark lit in the brand colours, the wordmark and the line. The camera flies into the frame's screen
  (`zoom`), where the terminal is.
- **hook and write:** `npx matchcut new` types in a terminal, then the code that wrote this shot sits beside the
  mark as the camera eases aside.
- **looks:** the same mark through ascii, dither, halftone and solid. A diagonal wipe (`wipe`) carries one look into
  the next, so the object never jumps.
- **brands:** three made-up brands restyle the same mark, wiped on the same diagonal.
- **proof and cta:** the check report fills in, an `iris` opens on the mark, and the film ends on the command.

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
terminal and the shape into the code, the riser and hit on the hero, and the bell on the lockup. The score skill
says how to fill it.
