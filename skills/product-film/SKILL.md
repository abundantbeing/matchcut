---
name: product-film
description: Use when a brand needs a launch or product film where the product itself is the hero - a bottle, a chip, a phone, a watch, a shoe, a can, a speaker - lit like a studio shoot and cut like an ad, not an explainer. Renders photoreal product plates in Blender (free, CPU or GPU) with the matchcut studio kit, then lays crisp titles, grade, joins and the lockup over them with matchcut. Covers the product build, studio light, the camera move, titles, render budget and the checks.
---

# product-film

A product film sells one object. The object is lit the way a studio lights it, the camera moves the way a
motion-control rig moves, and the words are few, crisp and late. Blender renders each shot as a **plate** (a folder
of frames); matchcut lays the titles, grade, joins and lockup over the plates and renders the film.

A single plate is a shot, not a film. Anything a brand will post is 25 to 60 seconds of several shots in five acts:
hook, tease, reveal, three proofs, payoff. Plan that shape first with `references/film-structure.md`.

```sh
npx matchcut doctor                                # blender: ok (Blender on PATH, MATCHCUT_BLENDER, or pip install bpy)
npx matchcut blender scene.py --out plates/hero --size 640x360 --samples 12 --only 1,90,180,216   # test stills
npx matchcut blender scene.py --shot hero --size 1280x720 --samples 14                           # plates/hero
npx matchcut blender scene.py --shot core --size 1280x720 --samples 14                           # plates/core
npx matchcut frames film.mjs --at 20,100,160,240 --columns 2 --out out/frames.png
npx matchcut render film.mjs --out out/film.mp4
```

Working examples: `examples/fragrance` (a 25 s launch: glass, amber liquid and gold on a dark set, five plates),
`examples/chip` (a 27 s launch: brushed lid, cores that light up, pulses running along traces, five plates) and
`examples/autoplan` (a 25 s feature film for an app, drawn wholly in code on a light ground).

## The run

1. **One object, one idea.** Name the object and the one thing the film says about it in under nine words
   ("eight cores, one chip"). Brands in examples are invented; never imitate a real brand's product or mark.
2. **Build the object from the kit** (`packages/matchcut/blender/matchcut_studio.py`, imported as
   `matchcut_studio`): `rounded_box`, `cylinder` (scale it for ovals), `plane`, `text` (3D type, turned into a
   mesh), and materials `glass`, `liquid`, `metal` (with `anisotropy` for brushed), `plastic`, `floor`,
   `emission`. Real products are mostly rounded boxes and cylinders with soft bevels; the light does the rest.
   Small parts sell scale and realism (a collar under a cap, components around a die). `wave()` is an emissive
   material whose rings of light travel out from a centre, for pulses along traces or ripples across a surface;
   keyframe the socket `wave_radius()` returns to move them.
3. **Light it like a studio** (`references/studio-light.md`): a dark set, two rims, a soft top, reflector cards for
   anything metal or glass, one coloured glow card behind, and lights kept off the floor with `only_lights`.
4. **Plan the shots** (`references/film-structure.md`, `references/product-camera.md`): one hero move with a
   close detail, a reveal and a hero frame with room for the lockup, plus one shot per act around it at a different
   scale each time. Put every shot in one `scene.py` and read the one to build with
   `shot('hero')`; `matchcut blender --shot core` sets it and names the plate folder after it.
5. **Test stills before the plate.** Render 3 to 4 frames at 640x360 with `--only` and look at them. Fix framing,
   light and materials here: a full plate costs about an hour on a 4-core CPU. With a test frame in every shot,
   `matchcut board film.mjs --audio track.wav` plays the film as held stills at its real timing, so shot lengths
   can be moved before any plate is rendered in full (see the `editor` skill).
6. **Render the plate** at 1280x720 or more, 24 fps. Frames already in the folder are skipped, so a stopped
   render resumes.
7. **Write the film**: one matchcut shot per act or proof, each with an `underlay` that draws its plate
   (`plate()` from `matchcut/node`), the smooth look with `over: true`, and `title()` for every line of copy. Give
   every shot `local: true` so its plate and titles count frames from the shot's own start (lint
   `plate-local-frames`). Join the shots with transitions keyed by the outgoing shot, add a half-second breath, and
   end on the hero frame with a slow push and the lockup.
8. **Check** with `matchcut frames` at each title's entrance and settle, then render, `sheet` and `qa`.

## Check printed artwork on the object

A label or printed mark is part of the object, not screen text. Use the actual front panel or the projected
surface as its boundary. Place the design inside the intended printable area with visible breathing room at
the shoulders, glass edges and base. A label that wraps should change its shape, shading and foreshortening
with the surface. Keep light and occlusion continuous across the seam; a front-on card with its own perspective
or lighting does not become a label just because its pixels stay inside the silhouette.

Before the full render, compare the label's drawn outer edge and its internal artwork with the printable
surface in the widest view, tightest detail and closing hero. When the shot moves, also inspect both sides
of the closest approach to an edge. In a repeatable scene, test projected containment and minimum margins,
centering and a deliberate out-of-bounds case. Test the actual label before clipping; an oversized image
hidden by its clip can still be wrong. Separately inspect the same frames in the decoded export at full size.
Matching the label artwork across a transition is a different check and does not prove it fits the object.

## Titles

`mc.title(ctx, frame, text, options)` draws crisp type in a shot's `overlay`, after the grade, so it stays sharp.

| Entrance | Reads as | Use for |
|---|---|---|
| `focus` | each letter blurs into focus from the middle out | fragrance, fashion, beauty, the product name |
| `rise` | letters rise out of a line, like a mask reveal | tech, claims, headlines |
| `track` | wide letter spacing closing in as it fades up | small caps labels, the house name, a date |
| `fade` | plain fade | body lines |

Rules that hold across brands:

- At most three lines of copy before the lockup, each on screen long enough to read twice.
- Copy sits on the dark side of the frame, never across the product.
- The house name and small labels are 22 to 28 px at 1080p, letter-spaced 0.4 to 0.55 em; smaller vanishes on a phone.
- On a light ground set `post: { bloom: 0 }`: the default bloom of 0.8 washes paper to grey (lint `post-names-bloom`).
- The lockup arrives on the hero frame, line by line, 6 to 10 frames apart.
- One family per film, two weights at most; load it from Fontsource.

## Render budget

| Size | Samples | Seconds per frame (4-core CPU) | 9 s at 24 fps |
|---|---|---|---|
| 640x360 | 12 | about 4 | test stills only |
| 1280x720 | 14 | 15 to 18 | about an hour |
| 1920x1080 | 32 | about 60 | a GPU or a long night |

Cycles denoises, so 12 to 16 samples are enough for glass and metal at 720p. Render one plate at a time: two at
once on the same CPU take longer than one after the other.
