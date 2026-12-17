# Ambre Nocturne

A 25 second launch film for an invented perfume house, Maison Ilvare, cut in five acts:

1. **Hook:** an abstract macro of amber liquid glowing against a warm back light, with the house name.
2. **Tease:** "Made for the hours after midnight", in italics over drifting gold dust.
3. **Reveal:** the bottle stands in the dark as a silhouette, the back light comes up through the juice and the rim
   lights catch the glass while the camera turns.
4. **Proof:** three notes, each on its own shot: the gold cap gliding past a light card (top note), the shoulder of the
   bottle (heart note), and the amber column seen from the floor as its rim lights rise (base note).
5. **Payoff:** a breath of black, the camera's slow orbit of the whole bottle, and the lockup.

```bash
npm install
npm run plate    # Blender renders the five shots into plates/<shot> at 1280 x 720
npm run frames   # stills of the cut
npm run render   # out/film.mp4 at 1920 x 1080
```

`scene.py` holds every shot; `matchcut blender scene.py --shot glide` renders one. The plates need Blender on PATH,
`MATCHCUT_BLENDER` pointing at it, or a Python with `pip install bpy` (`npx matchcut doctor` says which it found).
`MATCHCUT_PLATES` points the film at plates rendered elsewhere and `MATCHCUT_DRAFT=1` renders at half size. Cormorant
Garamond is an OFL Fontsource package installed by `npm install`.
