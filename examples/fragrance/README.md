# Ambre Nocturne

A launch film for an invented perfume house, Maison Ilvare. The camera opens close on the gold cap while a light
card sweeps across the glass, then pulls back into a slow orbit of the whole bottle, amber liquid glowing inside,
and settles on the name and the lockup.

```bash
npm install
npm run plate    # Blender renders plates/amber (216 frames at 1280 x 720)
npm run frames   # stills of the cut
npm run render   # out/film.mp4 at 1920 x 1080
```

The plate needs Blender on PATH, `MATCHCUT_BLENDER` pointing at it, or a Python with `pip install bpy`
(`npx matchcut doctor` says which it found). `MATCHCUT_PLATE` points the film at a plate rendered elsewhere and
`MATCHCUT_DRAFT=1` renders at half size. Cormorant Garamond is an OFL Fontsource package installed by `npm install`.
