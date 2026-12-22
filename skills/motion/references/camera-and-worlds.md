# Camera and worlds

## Camera grammar

A move is a function of the frame. Chain them with `sequence([{ from, move, blend }])`; `blend` is frames of
crossfade between two moves (0 for a cut).

| Move | Use it for |
|---|---|
| `push({ cam, start, duration, distance })` | the cover and every title: a slow push says "look" |
| `dolly({ from, to, start, duration })` | a feature shot: the camera travels while the subject stays |
| `orbitAround({ target, start, speed, radius: [far, near] })` | a reveal: closes in while circling the hero |
| `fall({ target, high, low })` | arriving: from space to the product, from the sky to the city |
| `craneBack({ from, to })` | the end: pull back to show the whole |
| `rushThrough({ from, distance })` | a transition: fly through the subject into the next beat |
| `follow({ from, pitch, lift })` | travel along a path, a grid, a road |
| `hold(cam)` | never alone; add `shake` or a slow `push` |

Lenses: `FOCAL_50MM_1080` is natural; `focalForMm(24)` is wide and fast, `focalForMm(85)` flattens a product.

## Worlds

| World | Place | Notes |
|---|---|---|
| `stars(f, cam, frame)` | space, depth for free | `streak` for speed |
| `floorGrid(f, cam, { y })` | the classic infinite floor | `scroll` to travel without moving the camera |
| `tunnel(f, { travel })` | speed, a transition, a data pipe | `shape: 'rect'` with the frame's aspect frames text |
| `planet(f, cam, { center, radius })` | scale, the world, users everywhere | `landFraction`, `graticule`, `lights` for cities |
| `city(f, cam)` | a place people live and work | raycast, cheap at any height |
| `swarm(f, cam, pair(from, to), { progress })` | particles forming the name, a logo, a shape | `pointsFromMask` makes the targets |
| `extrude(f, cam, mask)` | a 3D wordmark or logo | `reveal` 0 to 1 writes it in |
| `shards(f, cam, points, { progress })` | a burst, a break, an impact | on a hero beat |
| `march(f, cam, scene([...]))` | any 3D shape from SDFs | `torus`, `box`, `sphere`, `ellipsoid`, `capsule`, `smoothUnion`, `smoothSubtract`, `twist` |
| `disperse(f, amount)` | the end of a beat: lit samples swirl out | the transition out of a busy shot |

Text: `maskFromText` for shapes made of words; `label` for copy (crisp, in the brand's mono face, knocked out
of the light behind it); `decode` and `typewriter` for type that writes itself.
