# Joins

Every join is set by the beat it leaves (`out` in `film.json`, or the director's plan) and tuned in that beat's
shot (`out: { ... }` in `shots.mjs`). All of them take `frames`, `at` (x, y from 0 to 1) and `ramp` (how much the
outgoing shot speeds up into the join and the incoming one slows out of it; 1 is none).

| kind | what happens | what the shots need | good after |
|---|---|---|---|
| `smash` | the frame punches in toward `at`, peaks on a flash, and the next shot lands with a jolt and a colour split | an impact or a hard beat at `at`; the next shot strong from its first frame | tension, a hold |
| `shockwave` | a refracting blast ring grows from `at` and leaves the next shot behind it | a source for the blast at `at` | impact, release |
| `shatter` | the frame cracks from `at` and its pieces fly past the camera, revealing the next shot | a hit at `at`; works on any picture, best on a bright one | impact |
| `warp` | speed streaks the frame toward `at` and the next shot pulls out of the streaks | forward motion into the join; `zoom` sets how far | travel, release |
| `match` | the subject holds its place and size while the world around it changes | `from` and `to`: [x, y, size] of the subject in each shot (size as a share of the height) | calm, transform, travel |
| `glitch` | the signal tears into slices and rebuilds as the next shot | digital subjects; textured looks | tension, transform |
| `burn` | light overexposes the frame and the next shot burns in | a bright source; a smooth look | impact, reveal, settle |
| `whip` | the camera's momentum smears both shots across the cut | motion in `angle`'s direction on both sides | travel, release |
| `iris` | a lit aperture snaps open from `at` while the next shot settles in from slightly too close | the subject at `at`; the next shot already showing something | reveal, settle |
| `shape` | the next shot opens through a mask of the subject | `mask` (from `maskFromText` or `maskFromImage`) | lockup |
| `zoom` | a dive into `at` that comes out in the next shot | a point worth diving into | travel |
| `glyph` | the picture breaks into type and rebuilds | an ASCII look | transform |
| `wipe` | a lit edge snaps across | a strong diagonal in the picture | (sparingly) |
| `dissolve` | one image fades into the next | stillness on both sides | settle |
| `cut` | a hard cut | a match in shape, position or music on the frame | impact |
| `continue` | no join at all: one unbroken take carries straight on into the next beat | the next shot starts on exactly the camera, subject and light the last one ended on | calm, reveal (the director never picks it; pin it with `out`) |

## Rules the checks hold

- `transition-variety`: no kind takes more than half the joins; no kind twice in a row.
- `motivated-cuts`: at most a third of joins are hard cuts, and every join says in `carries` what crosses it.
- `npx matchcut joins` reads every join, hard cuts included, from the rendered frames and fails on `flat`,
  `washed` or `jump`:
  - `flat`: almost nothing changes across the join. Give it a stronger event at `at`, a shorter `frames`, or a
    different kind. On a mostly empty frame (type on black), a join that changes far more than the frames around
    it still counts as an event. A `match` keeps the frame alike on purpose, so it needs to stand out half as much
    as other joins.
  - `soft`: the join moves no more than the shots on either side. It compares the join with the frames before it
    and with the incoming shot after its first beat. The first few frames after the join count as the join's
    landing, so an action that the join sets off (a burst, a swell) counts as part of the join.
  - `washed`: more than one frame is nearly white, or any single frame goes almost fully white. A white frame
    hides the picture instead of landing an impact. The `smash` lights its flash from the subject (`radialFlash`),
    so the corners stay dark and the frame keeps its edges. Bright shots get less flash by themselves, because
    every flash is scaled by how much headroom the two shots leave.
  - `jump` (only for `continue`): the picture jumps where it should flow. End the first shot on the camera and
    subject that the next one starts from. A `continue` that flows reads `seamless`.
  - When the incoming shot is nearly empty at the join (a swarm still a single point, type not yet drawn), the note
    says so. A reveal can only land on something: start the shot with its subject already on screen.
- Two shots of the same subject: mark both beats with the same `subject` in the concept, and the director leans
  to a `match`, `zoom` or `smash` and drops `iris`, `shape` and `glyph`, which only work between different things.

## Hiding engine seams

A transition is the best place to swap one state for another: a solid object for its fragments, one look for
another, one world for the next. Put the swap on the flash of a `smash` or `burn`, under the ring of a
`shockwave`, or at the midpoint of a `match`, and the viewer reads one continuous event.
