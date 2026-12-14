# A full launch or feature film, 25 to 60 seconds

A single plate is a shot, not a film. A launch film that people watch to the end and share is 25 to 60 seconds of
several shots that build, peak and land. This page is the shape of that film and the pace inside it.

## Two kinds of film

| | Launch film | Feature film |
|---|---|---|
| Sells | the product itself, as an object or a brand | one new thing a product does |
| Hero | the object, lit like a studio shoot | the interface doing the work |
| First picture | a detail of the object, moving, by frame 1 | the problem or the result, by frame 1 |
| Product on screen | in some form within 3 s, whole by about 10 s | the real screen by about 9 s |
| Words | few, late, set like a magazine | one plain line per beat, the claim early |
| Length | 25 to 45 s | 30 to 60 s |

A survey of 80 SaaS feature videos from 68 companies (advids, 2024 to 2026) put the typical one at 1:13 with a
voice, the product screen on at about 0:09 and the product named at about 0:12. Music-only feature films over
45 s leaned on moving type and light screens. Shorter and tighter than that is where a film made in code wins.

## The shape: five acts

| Act | Share | What happens | Pace |
|---|---|---|---|
| **Hook** | 0 to 3 s | the most striking moving picture in the film, or the question; never a logo on black | one shot, already moving |
| **Tease** | 3 to 25% | fragments of the product in extreme close-up, the brand mark small, one line of stake | 2 to 3 s shots |
| **Reveal** | about 25 to 40% | the whole product lands on a hit, the camera pulls back, the name arrives | one long move, 4 to 8 s |
| **Proof** | 40 to 80% | three reasons, each a picture plus two to four words or a number, then a run that speeds up | 3 s, then 2 s, then 1 s shots |
| **Payoff** | last 15 to 20% | a breath (half a second of near-dark or silence), the hero frame, the lockup line by line, what to do | one calm shot, 3 to 5 s |

The film should feel faster each act until the breath, then slow down for the lockup. A drum of shot lengths
that shrinks, 3 s, 2.5 s, 2 s, 1 s, 1 s, then a 4 s hold, is what makes the payoff feel earned.

## Rules that make it land

- **Three proofs, not seven.** Each proof is one picture and one claim. A fourth starts to read as a spec sheet.
- **Every proof shows, then says.** The picture of the thing working comes a beat before its words.
- **Numbers are huge and few.** One number per proof, counted up, its unit small beside it, from a real source.
- **Change the scale every cut.** Macro to wide, wide to macro. Two shots at the same distance in a row read as
  a mistake.
- **Change the light between acts.** The tease is dark and edge-lit; the reveal opens the light; the proof can go
  to a coloured or a paper ground; the payoff returns to the hero light.
- **One idea carries across each join.** A shape, a colour, a direction of travel or a line of light that the next
  shot continues (`motion/references/joins.md`).
- **The mark appears early and late.** Small in the tease, whole in the payoff. Never only at the end.
- **A breath before the lockup.** The busiest moment and the mark never share a frame.
- **End on what to do.** A date, a URL, a command, a price.

## Sound

The picture is cut to a beat even when the film ships silent. Place the reveal on a downbeat, the proofs on bars,
and the breath on a drop to near-silence; `matchcut cues` writes those times for the score.

## Building it with matchcut

Each shot is its own plate or its own code-made world. Render the product shots in Blender, one plate per shot
(`matchcut blender scene.py --shot reveal`), and make the type cards, numbers and interfaces in code, which renders
in seconds. Then one `edit()` lays the shots end to end with joins between them, each shot drawing its plate in
its `underlay` and its words in its `overlay`.

Budget the Blender frames first: on a 4-core CPU a 720p frame costs about 15 s, so 15 s of plate at 24 fps is about
an hour and a half. Spend Blender frames on the reveal and the proof pictures; let code carry the type, the
numbers and the interface, and hold the last plate frame under a slow push where a shot needs to run longer.
