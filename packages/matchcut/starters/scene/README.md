# Launch film

A film made in code with [matchcut](https://github.com/abundantbeing/matchcut).

- `film.json` holds the story: beats, timing, copy, the look of each beat and where it will run.
- `brand.json` holds the name, colours and fonts. Run `npx matchcut brand <your repo or site> --out brand.json` to fill it.
- `film.mjs` turns each beat into a shot: a world, a camera move and copy, painted through the beat's look.

```sh
npm install
npm run check
npm run render
npm run sheet
npm run qa
npm run master -- --audio score.wav
```

Change the copy and timing in `film.json` first, then the shots in `film.mjs`.
