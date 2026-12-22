# Plotwell Autoplan

A 25 second feature film for an invented calendar app, drawn entirely in code, cut in five acts:

1. **Hook:** 26 tasks drop onto an empty week while a counter climbs.
2. **Tension:** the blocks jam into each other, clashes flash red and the grid shakes: "No room. No plan."
3. **Reveal:** the screen goes dark, a phone rises and a finger presses Autoplan; the camera dives into the button.
4. **Proof:** three beats, each one claim. Every chip flies into its slot in the week. A board meeting lands on
   Tuesday and the plan moves around it. The camera pushes into a locked deep-work block.
5. **Payoff:** "6 hours back in your week", a breath, then the mark, the name and where to get it.

```bash
npm install
npm run frames   # stills of the cut
npm run render   # out/film.mp4 at 1920 x 1080
```

There are no plates: every frame is canvas, so a full render takes minutes. The film is light, so its post options
set `bloom: 0` to keep the paper white. `MATCHCUT_DRAFT=1` renders at half size. Manrope is an OFL Fontsource package
installed by `npm install`.
