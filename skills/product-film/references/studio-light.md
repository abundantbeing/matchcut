# Studio light for product plates

Product shots look expensive because of what the surfaces reflect, not because of the model. Glass and metal
show their shape only through the bright and dark shapes they mirror. Light them with shapes, not with a sky.

## The set

| Piece | Kit call | What it does |
|---|---|---|
| Dark floor | `dark_studio(color, roughness)` | a near-black floor with soft reflections; roughness 0.12 to 0.35 |
| Rim pair | `rim_pair(target, spread, depth, height, energy, length)` | two tall thin strips behind and to the sides: a bright edge down each side of the product |
| Top soft | `top_soft(target, height, energy, size)` | a large soft light from above: the top faces and caps read |
| Reflector card | `reflector(at, target, size, strength)` | an emissive card the camera never sees: metal and glass mirror it as a soft bright panel |
| Glow card | `backdrop_glow(camera_at, subject, distance, color, strength)` | a coloured gradient behind the product, on the camera's line: the colour of the brand, and the glow glass refracts |
| Light linking | `only_lights(objects, lights)` | rims, cards and kickers light the product but not the floor, so no hard pools or streaks appear on it |

## What each material needs

- **Gold, chrome, brushed metal**: something bright to mirror, or it renders black. Put one or two reflector cards
  level with the part, off to the side of the camera. A card that sweeps past (animated `location`) makes a
  highlight travel across the metal: the classic product glint.
- **Brushed metal**: `metal(color, roughness=0.2 to 0.3, anisotropy=0.6 to 0.8)` and one long thin light across
  from the camera, high up. The streak it leaves is the shot.
- **Glass**: `glass(roughness=0.01 to 0.02)` with a thick wall: build the bottle and the liquid as two shapes, the
  liquid a little smaller. A curved body (a cylinder scaled flat) makes the liquid darker at the edges and gives it
  depth; a flat box reads like a label.
- **Liquid**: `liquid(color, density)` absorbs light by depth. Density 4 to 6 for perfume, lower for water.
- **Lit traces, screens, LEDs**: `emission(color, strength)`, keyframe `Strength` to switch them on. Two strengths
  (fine detail dim, outlines bright) read as architecture; one strength reads as a maze.

## Keep out of shot

- Lights seen through glass: the kit hides area lights and reflector cards from transmission rays, so a box light
  never shows up inside a bottle as a white slab.
- Pools on the floor: any light near the floor makes a hard-edged rectangle on it. Link that light to the product
  with `only_lights`.
- An even, bright backdrop: keep the glow card's strength at 0.4 to 0.8 and its falloff starting at 0.3 to 0.45, so
  the edges of the frame fall to black.

## Colour

AgX with the Medium High Contrast look (the kit's default) keeps highlights from clipping to white. One brand colour
on the glow card and one neutral warm white on the rims is enough; a second colour belongs on a kicker behind the
product, low, never on the key light.
