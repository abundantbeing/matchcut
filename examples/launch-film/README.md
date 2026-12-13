# matchcut launch film

A 21 second launch film for matchcut itself, made only in code with the `matchcut` package: no footage, no image
model, no assets. It starts from `npx matchcut new` and changes three things: the brand in `brand.json`, the beats
and copy in `film.json`, and two touches in `shots.mjs` (the feature beat steps through every look and names it, and
the wordmark stays lower case).

```sh
npm install
npm run check
npm run render
npm run qa
npm run sheet
npm run score
```

`npm run score` writes `out/score.json` for the score skill, which writes the music to the beats.
