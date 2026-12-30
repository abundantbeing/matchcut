# Draw it in its own material

Pick the renderer that makes **that material** well. Changing only the colour of a renderer you already have is how
films end up alike.

| World | Draw it with | What makes it good |
|---|---|---|
| print, poster, map, chart | `press` in matchcut, on canvas 2D | each ink drawn on its own plate, a few pixels out of register, multiplied over paper. Leave 3 to 6 px of paper around a spot colour, or the shift reads as a bevel |
| cut paper, felt, a layered stage | canvas 2D layers | each layer its own soft offset shadow, texture and small wobble |
| clay, ceramic, fruit, toys, soft products | a ray-marched distance field (in C or C++), or Blender | soft shadows, light bouncing off the ground, rounded joins, rough and glossy parts, a little depth of field |
| glass, metal, a real product | Blender plates (`product-film`) | big soft lamps, dark edges, one slow move |
| screens and apps | the real pages, recorded or rebuilt from their own code (`ui-reel`, `one-take`) | the real words and numbers, one thing at a time |
| drawing, writing, comics | strokes with pressure (`inkPath`) | draw along the path and redraw every few frames so the line lives |
| type alone | font outlines as paths | the letterforms act: weight, width, cropping |
| light, signal, code | a matchcut look (ASCII, dither, halftone, lines) | only when the brand is made of light or text; never as a house style |

## Notes that save hours

- **Soft 3D in C or C++:** trace several rays at once, give every object a bounding box, and test per screen tile only
  what that tile or its shadows can touch. A calm 1080p frame is then about a second on one core.
- **What makes it look expensive:** shadows tinted with the ground's own colour so they are never grey, hidden corners
  that take the colour of what hides them, one real window in every glossy reflection, highlights that roll off
  softly, four or more samples a pixel, and a lit ground measured against the brand's own value.
- **Motion blur** does more for a studio look in 3D than anything else: several moments spread over half a frame for
  whatever moves more than 2 px a frame, moving shadows included. Print and paper stay sharp.
- **Any renderer joins matchcut** by writing raw frames: pipe them into ffmpeg, then `matchcut master` and
  `matchcut qa`. A scene that only paints (`export default { width, height, fps, frames, paint }`) renders with
  `matchcut render` and `frames` directly.
- **Render one file per second** and skip those that exist, so a fix costs a second of film, not all of it.
- **Type** is drawn at the output size from the brand's own font files (Fontsource packages for open fonts, never
  committed). A fallback font is a bug.
- **Grain, texture and noise** take a fixed seed (`hash`, `rng`), or they flicker and parts rendered apart don't
  match. The `frames-repeat` lint rule fails `Math.random` in a scene.
- **Leave out what the material would not do.** Paper doesn't glow. Clay doesn't glitch.
