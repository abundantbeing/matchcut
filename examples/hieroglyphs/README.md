# The Voice of Stone

A film from the prompt "hieroglyphs", made only with shapes in code: a carved eye glows gold, the camera pulls back
onto the lit wall it sits in, the glyphs lift off the stone, and a flight down the corridor ends on the claim.

```bash
npm install
npm run plan     # the director's cards, timings, moves and joins
npm run check    # the spec against the launch rules
npm run joins    # stills of every join and how each one lands
npm run render   # out/film.mp4 at 1920 x 1080
```

`MATCHCUT_DRAFT=1` renders at half size and `MATCHCUT_SEED` picks another plan. The fonts (Cinzel and Noto Sans
Egyptian Hieroglyphs) are OFL Fontsource packages installed by `npm install`; no font file is in the repo.
