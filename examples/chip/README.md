# ARCA A1

A launch film for an invented chip. The camera pushes in over the board in the dark, the traces light up from the
die outward, the brushed lid lifts away to show the eight cores, and the camera swings round to the name.

```bash
npm install
npm run plate    # Blender renders plates/arca (216 frames at 1280 x 720)
npm run frames   # stills of the cut
npm run render   # out/film.mp4 at 1920 x 1080
```

The plate needs Blender on PATH, `MATCHCUT_BLENDER` pointing at it, or a Python with `pip install bpy`
(`npx matchcut doctor` says which it found). `MATCHCUT_PLATE` points the film at a plate rendered elsewhere and
`MATCHCUT_DRAFT=1` renders at half size. Inter Tight is an OFL Fontsource package installed by `npm install`.
