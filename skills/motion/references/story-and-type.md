# Story shapes, words and pace

A strong launch film is one idea said three ways: a question or a stake, the thing doing its work, and a payoff
that changes how the opening reads. This page is the shapes that keep working, how copy behaves inside them, and
the pace measured across 39 current 45-second launch studies at 1080p60.

## Story shapes

Pick one. A film that tries two reads as two films. A scene for one feature has its own method, from reading the
product to the quick test: `feature-scenes.md`.

| Shape | Beats | When it fits |
|---|---|---|
| **Question, answer** | a plain question the viewer cannot answer, the work, the answer, the mark | a feature that settles something people wonder about |
| **One number** | the number arrives, what it costs or saves, something we know beside it, the mark | the claim is a measurement: a speed, a count, a distance |
| **Process to product** | raw material, the steps fast, the finished thing lit like a hero | a tool that makes things |
| **One sentence** | a single line spread across the shots, a few words each, the last word on the payoff | a claim with a turn in it |
| **Same words, new meaning** | an opening line, the work, the same line again, now true in a new way | a product that changes a habit |
| **The missing answer** | a question with a gap where the customer should be, into the gap, one stop per question the feature answers, the gap filled | a feature that decides whether someone is found, chosen or let in |
| **Then and now** | a harmless act today, forward to the harm, back to today, the product at work, the same future failing | a feature that protects against something that happens later |

The cards in `direct()` carry each of these (`ask-first`, `one-number`, `one-sentence`, `callback`), so drawing a
card is how a seed picks a shape.

Every shape ends the same way: the payoff, then the mark. The mark gets a calm beat of its own and never shares a
frame with the busiest moment.

## Copy

- **One accent word per line.** Write the key word between stars, `Write your invite *once*.`, and the type
  system sets it in the brand's accent colour. `matchcut check` warns when a line has two: two accents cancel out.
- **A sentence can span shots.** Two or three words per beat, each beat with its own picture, the line finishing
  on the payoff. Each part still gets its reading time, which `check` measures per beat.
- **Numbers are pictures.** Set a hero number huge and its unit small beside it, in a second face if the brand has
  one. Count it up with `counter(from, to, t, digits, ',')`, which groups thousands, so 1847 reads as 1,847. Only
  real numbers: the claim's source goes in `film.json` notes.
- **Words can be made of the world.** A word built from what the scene is made of (`relief` into stone,
  `samplePoints` of the letters into sand or sparks, a mask lit from behind) lives in the shot instead of sitting on
  it. Use it once or twice a film, on the beats that matter.
- **Ask a real question.** "How high does lava go?" beats "Discover powerful insights". If the question could open
  anyone's film, rewrite it.

## Pictures

- **Too close.** Cut to the smallest real detail of the subject, filling the frame, with `defocus` melting
  everything off the focus plane. It resets the eye between two wide shots and makes code-built surfaces look
  physical.
- **Something we know.** A scale payoff puts the subject beside a thing everyone can size: a person, a door, a
  tower. A number only becomes a feeling against something known.
- **Evidence draws itself.** A route grows along the ground with `tracePath`, a count climbs, a bar fills while
  the camera moves. Proof that builds in front of the viewer is believed more than proof that appears.
- **Light grounds work for flat beats.** 32 of the 39 measured films spend more than half their frames off black,
  and 22 average brighter than mid-grey. The field is light painted on a ground, so a lit mesh needs a dark ground
  (`checkBrand` warns on a light one), but type cards, plans, routes and line art read as ink on paper. Give those
  shots their own light brand (`mergeBrand({ colors: { bg: '#F3EFE6', ink: '#16140F' } })`) and keep the dark brand
  for the 3D shots: each switch between paper and dark is a cut that lands by itself. Draw the line art on those
  shots with `inkPath` in the shot's `overlay`, so it is a crisp pen line and not the grain of the look.
- **The drawing becomes the thing.** Trace the subject's lines on paper from the very camera the next shot opens
  on, match cut, and let the same lines glow over the lit object for half a second before they fade. The viewer
  sees the plan turn into the object.
- **Alternate scale and flatness.** Big flat type cards between deep 3D shots give the eye somewhere to rest and
  make the next 3D shot hit harder.
- **Motion from the start.** Most of the measured films are already moving in their first second. The cover frame
  is still the poster: open on it already moving.

## Pace, measured

The medians across the 39 films, each 45 s long. Use them as ranges, not targets.

| Measure | Median | Middle 80% |
|---|---|---|
| hard cuts in 45 s | 10 | 1 to 25 |
| mean time between hard cuts | 4.1 s | |
| longest single shot | 12.8 s | |
| frames that are nearly still | 28% | |
| longest still hold | 2.3 s | |
| holds over 1 s | 3 | |
| mean brightness | 0.56 | |
| loudness, integrated | -14.5 LUFS | |
| loudness range | 3.7 LU | |
| true peak | -1.9 dBTP | |

What the numbers say:

- **Most changes are not cuts.** Ten hard cuts in 45 s means most of the change happens inside shots: type
  building, the camera travelling, one picture becoming the next. matchcut's joins do this; keep bare cuts for
  hits on the beat.
- **Short reading holds are fine.** About a quarter of the frames are nearly still, but no hold runs past about
  2.5 s. That is the limit `still-hold` and QA's `still` already enforce.
- **Loud and level.** Every film masters near -14 LUFS with a narrow range and a peak under -1 dBTP, which is what
  `matchcut master` targets.

## What makes it fail

- A question no one asked, or an answer that is only the product's name.
- A number with no source, or with nothing beside it to give it a size.
- Every word in the accent colour, or a different accent colour per beat.
- A sentence split so its parts make no sense alone.
- A black ground under every beat because it is the default, when the flat beats would read better on paper.
