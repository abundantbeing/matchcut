# ARCA A1

A 27 second launch film for an invented chip, cut in five acts:

1. **Hook:** a pulse of light runs out along the board traces in the dark.
2. **Tease:** "Every answer your AI ever gave you came from somewhere else", over data streaming away.
3. **Reveal:** the camera pushes in over the chip, the brushed lid lifts away and the eight cores light up.
4. **Proof:** three faster shots, each one claim: a macro over a core with a 45 TOPS counter, a top-down shot as the
   pulse runs inward ("Nothing leaves the chip"), and a low skim that rises into a wide ("All day on one charge").
5. **Payoff:** a breath of black, then the name, the line and the ship date.

```bash
npm install
npm run plate    # Blender renders the five shots into plates/<shot> at 1280 x 720
npm run frames   # stills of the cut
npm run render   # out/film.mp4 at 1920 x 1080
```

`scene.py` holds every shot; `matchcut blender scene.py --shot core` renders one. The plates need Blender on PATH,
`MATCHCUT_BLENDER` pointing at it, or a Python with `pip install bpy` (`npx matchcut doctor` says which it found).
`MATCHCUT_PLATES` points the film at plates rendered elsewhere and `MATCHCUT_DRAFT=1` renders at half size. Inter
Tight is an OFL Fontsource package installed by `npm install`.
