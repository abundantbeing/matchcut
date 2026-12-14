# Subjects, meshes, depth and type

A film can be about anything: a chess board, a wall of hieroglyphs, a statue, a moon. The subject is the one thing
the camera cares about, and the film is good when that thing looks heavy, lit and real, and the type over it looks
set by a designer. This page is how to get there with the engine.

## Pick a subject that carries a story

Write the claim first, then ask what single object could say it without words.

| Prompt | Subject | Why it works |
|---|---|---|
| kings and queens | chess pieces at colossal scale | crowns are simple shapes that match across a cut, and a king can fall |
| hieroglyphs | one carved eye, then the wall it sits in | a small mark grows into a place, and the glyphs can lift off the stone |
| a moon exploding | the moon against its own sunlight | one body, one light, and a break that the light shows |

Rules that the two examples follow:

- One subject per beat, and two beats of one subject join through a `match`, a `zoom` or a `smash`.
- Shape matches sell a cut: the king's cross against the sun becomes the queen's ball against the sun.
- A one-take crane (`continue`) between two beats reads expensive. End the first shot on the camera that the
  next one starts from, then check it reads `seamless` in `npx matchcut joins`.
- The last beat lands on stillness: the fallen king seen from above, the claim under it.

## Meshes

Build shapes in code first; they have no licence to check.

- `lathe(profile)` turns a list of `[radius, y]` points into a solid of revolution: chess pieces, vases, columns,
  bottles. List a corner point twice to get a crisp edge instead of a rounded one.
- `relief(mask, { depth })` carves a mask into a slab: a glyph, a logo, a word cut into stone.
- `heightfield(fn, { width, height, depth, floor })` raises a surface toward the camera from a height function of
  `u, v` in -1..1: a face, a coin, a seal, a patch of terrain. Sculpt with sums of soft bumps (a brow, sockets, a
  nose) and drop the flat ground with `floor`.
- `sdfMesh(sdf, { min, max, resolution })` turns a signed-distance shape into a closed mesh, for anything that
  must hold up from every side and close to the lens: a sculpted head, a hand, a statue. Blend it from
  `ellipsoid`, `sphere` and `capsule` with `smoothUnion`, cut sockets and mouths with `smoothSubtract`, and use
  small blend radii (a few millimetres on a head) for lids, lips and ears so they stay crisp. Resolution 160 to 200
  for a hero close-up (about 10 s), 60 to 80 for a crowd. Bumps made by a height function wrapped on an ellipsoid
  read as a cartoon at close range; a shape built from parts reads as sculpture.
- `transformMesh(mesh, fn)` moves every point and recomputes the light: stretch a sphere into an ear, bend a tube
  into an arm, or set a limb between two points.
- `boxMesh`, `sphereMesh` and `mergeMeshes` add the small parts (a cross, a coronet, battlements).
- `parseMesh(name, bytes)` reads OBJ, STL and PLY when a real scan is worth it. Check its licence first (below).
- `drawMesh(field, cam, mesh, { pose, mat, gain, light, sweep, clip })` draws with a depth buffer, so nearer
  surfaces hide farther ones. `pose` is `{ at, rotate: [x, y, z], scale }`.
- `samplePoints(mesh, count)` turns a surface into a point cloud; `scatterCloud`, `morphCloud` and `pairClouds`
  blow it apart, fly it in, or morph one shape into another. `drawCloud(..., { emissive: true })` makes the
  points glow.

### Light the subject from behind

Dark objects on black read only by their rim. `MeshLight` has a key light and a back light. The rim on a
surface is the back light times how sideways it faces the camera, so **a back light straight behind the camera's
axis gives no rim at all**. Put the back light off to the side of the subject, raise `backGain` (2 to 3), keep the
key low (0.3 to 0.5), and keep `ambient` near 0.03. A `flare` behind the subject, drawn before it, makes the
eclipse that the chess film opens on.

## Depth

- `haze(field, { start, density })` thins the far distance into the dark, so a world gets air.
- `defocus(field, { focus, aperture, max })` blurs by distance from the focal plane. Only nearer samples spread
  their blur over a sample, so a soft background never bleeds over a sharp edge in front of it.
- `graduate(field, { edge, start, amount })` darkens one side of the frame, where the copy will sit.
- `shake(cam, frame, hitFrame, strength, frames)` jolts the camera on an impact.

## Type

Set every line of a film with one `typeSystem({ entrance, duration, stagger, font, weight })`. One film, one
entrance: `wipe` (a rule that wipes the line up), `rise` (each word rises into place) or `fade`. Lines that each
animate in their own way read as unfinished. `caption(f, frame, x, y, text, { at, until, size })` staggers the
words, holds them for at least `holdFrames(text)`, and exits.

Fonts come from [Fontsource](https://fontsource.org) as npm packages under the SIL Open Font License, and are never
committed to the repo:

```js
import { fontsource, useFonts } from 'matchcut/node';
await useFonts([fontsource('@fontsource/cormorant-garamond', { weight: 600, from: import.meta.url })]);
```

`fontsource` says which weights and subsets a package has when the one asked for is missing, and prints the
`npm install` line when the package is not installed.

## Look at single shots

`npx matchcut frames film.mjs --beats` writes one still from the middle of every beat. Add `--raw` to paint the
shot under a transition on its own, with no join, which is how to check a camera move that runs into a cut.
`--at 160,200,240` picks frames, and `--count 12` spreads frames over the film.

## Free sources and their licences

| Source | Terms | Use |
|---|---|---|
| Shapes made in code (`lathe`, `relief`, SDFs) | yours | the first choice |
| Smithsonian Open Access 3D | many items CC0; filter by "CC0 only" and read each item's usage field | statues, artefacts |
| The Met 3D models | most are Open Access CC0, not all; check each | Egyptian and classical works |
| Poly Haven, ambientCG | CC0, commercial use allowed, no credit needed | HDRIs, textures |
| Stanford 3D Scanning Repository | research use; no commercial use; Buddha, Dragon, Lucy and the Thai statue must not be animated or morphed | only the Bunny and the Armadillo are free to use |

Never ship a Stanford model other than the Bunny or the Armadillo, and leave out any work whose licence is
unclear (the Nefertiti scan, for one). Sources that need an account to download (Sketchfab) are for a person to
fetch, not an agent.
