# From a prompt to an original film

A prompt like "a moon exploding", "our new sync feature" or "a city that grows from a seed" names a subject, not
a film. The film is the one surprising way of seeing that subject, a shape for its energy over time, and joins
that come out of what happens on screen. This is the method. It gives a different film each run because the
choices that matter are drawn from a seed, and it stays good because every choice is checked.

## 1. Draw the cards

```sh
npx matchcut direct concept.json            # a new seed every run; prints the seed, the cards and the plan
npx matchcut direct concept.json --seed 41  # the same plan again
```

`direct()` draws two cards from `CARDS`, a deck of ways to see a subject (scale jump, start inside, the camera is a
piece of it, freeze then release, the words feel it, one continuous take...) and of ways to tell it (ask first, one
true number, one sentence across the shots, the same words with a new meaning; `references/story-and-type.md`).
Read both before writing anything.
Write three one-line concepts for the prompt: one plain, one built on each card. Pick the one you would not have
thought of without the cards, unless it fights the claim. Write the chosen line at the top of `film.json` notes.

Ask of the chosen concept:

- **What is the one image?** The frame someone would screenshot. Every beat builds toward it or out of it.
- **What changes?** A film is a change: whole to broken, seed to city, idea to product, silence to sound. Name the
  before and the after.
- **Where is the camera?** Not "in front of it". Inside, riding a piece of it, under it, a thousand times too far.
- **What does the brand or the copy do?** It should be part of the event (the debris forms the line, the cursor is
  the seed), not a card stapled to the end.

## 2. Write beats as actions

Each beat gets an `action`, which is what happens to the energy, not what is on screen:

| action | energy | the camera usually | joins out of it usually |
|---|---|---|---|
| calm | 0.2 | drifts, orbits, rises | match, iris, dissolve |
| tension | 0.55 | creeps, pushes in, tilts | match, smash, glitch |
| impact | 1.0 | crash-zooms, shakes | shockwave, shatter, burn |
| release | 0.85 | cranes back, pulls out, orbits fast | warp, shockwave, whip |
| travel | 0.75 | rushes through, flies by | warp, whip, match |
| transform | 0.6 | orbits, pushes in | match, shape, glyph |
| reveal | 0.5 | cranes back, pulls out | iris, burn, match |
| settle | 0.3 | drifts, pulls out | burn, iris, dissolve |
| lockup | 0.4 | pushes in, holds | (last beat) |

A film needs a quiet start, a peak after the first third, and a landing: `energy-arc` warns when it does not.
Six to nine beats fit 10 to 15 seconds.

Give each beat a `subject`: the thing the frame is about (the moon, the debris, the words). Two beats in a row with
the same subject never join through an iris, a dissolve, a glyph or a shape, which reveal a new picture and only
fade when the picture stays the same; the director leans on a match cut, a zoom or a smash instead.

```json
{
  "title": "Moon", "claim": "Nothing stays whole", "prompt": "a moon exploding", "look": "smooth", "duration": 11,
  "beats": [
    { "id": "still", "action": "calm", "idea": "the moon, too quiet, a star drifting behind it", "subject": "moon" },
    { "id": "crack", "action": "tension", "idea": "hairline cracks glow through the dark side", "subject": "moon" },
    { "id": "blast", "action": "impact", "idea": "the core flashes and the shell lets go", "subject": "debris" },
    { "id": "ride", "action": "travel", "idea": "the camera rides one chunk out through the debris", "subject": "debris" },
    { "id": "ring", "action": "release", "idea": "the blast ring passes the camera", "subject": "debris" },
    { "id": "line", "action": "lockup", "idea": "the debris settles into the line", "copy": "Nothing stays whole" }
  ]
}
```

## 3. Let the director plan, then overrule it with reasons

`direct(concept)` returns a `FilmSpec` with timings (varied per seed, never shorter than the copy needs), a named
camera move per beat (`shotMove(name, {...})` builds it), and a join per beat with frames and a speed ramp. Each
join is drawn from the transitions that fit the two actions around it, weighted by the cards, never the same kind
twice in a row and less likely each time a kind is reused. `checkFilm` errors when one kind takes over half the
joins. Keep its choice unless the picture says otherwise; when you change one, change it for something the
picture does (`out` on the concept beat pins it).

Then write `shots.mjs` beat by beat. `joinPlan(direction)` gives each shot's `out` (kind, frames, ramp, seed); add
what only you know: `at` (where on screen the event happens), `from` and `to` for a match (the subject's x, y and
size in each shot), `mask` for a shape. Give each shot a `subject(frame)` that returns where its subject sits on
screen (`onScreen(cam, point, radius, W, H)` works it out from the camera), and every join aims at it without
hand-placed numbers: a match lines the two subjects up, an iris opens out of it, a smash breaks there.

## 4. Make every join an event

`references/joins.md` lists what each transition needs from the shots on either side. The short version:

- **The join lives where the action is.** Set `at` to the subject: the impact point, the cursor, the eye.
- **Motion crosses the cut.** If the camera rushes forward into the join, the next shot starts rushing and slows
  (`ramp`). If the subject moves left to right, it keeps moving left to right.
- **A seam is a gift.** A transition hides the frame where one engine state swaps for another (the solid moon for
  its flying fragments). Put the swap on the flash.
- **Contrast in energy.** After a smash, give a beat of slower air; after a long hold, hit hard.

## 5. Prove it before the full render

```sh
npx matchcut joins film.mjs --out out/joins.png   # stills across every join and how hard each one lands
npx matchcut render film.mjs --out out/draft.mp4  # at half size while iterating: set width and height in the edit
```

`joins` scores hard cuts too, and exits with an error on a **flat** or **washed** join. **Flat** means almost
nothing changes across it; **soft** means it moves no more than the shots beside it, often because a shot is still
moving fast as the join lands (calm the first frames after a join so the join stands out); **washed** means the
frame stays nearly white for more than one frame. When the next shot is nearly empty where the join reveals it, the
note says so: put that shot's subject on screen from its first frame. A calm dissolve between settle and lockup may
be soft on purpose; an impact join never should be.

While iterating, `MATCHCUT_DRAFT=1` renders at 960x540 and `MATCHCUT_SEED=N` replays a seed, if the film reads them
as the examples do. Score three seeds of a film before calling the concept done: a concept that only works on one
seed is a fluke.
Open `joins.png` and read each row: you should be able to say what carries across every join from the stills
alone.

## What makes it fail

- The first idea for the prompt, played straight (a moon, then a bang, then a logo).
- One transition used everywhere, or transitions chosen as decoration rather than from what happens.
- A camera that sits in front of the subject for the whole film.
- Copy that sits on top of the event instead of being part of it.
- An explosion with no build, or a build with no release.

## Worked examples

`examples/moon` ("a moon exploding", smooth 3D), `examples/seed-city` ("a city grows from a single seed", dither)
and `examples/message` ("a message crosses the world in an instant", ASCII) are three prompts built this way. Each
has `concept.json`, a `film.mjs` with one shot per beat, and `npm run plan`, `joins` and `render` scripts. Read them
for how a shot is built, not as scenes to reuse.
