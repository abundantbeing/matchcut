---
name: editor
description: Use when running a whole film as its editor rather than making one shot - from a brief or a product recording to a first playable cut, then through rounds of notes to a handover. Covers the brief, working backward from the payoff, three openings tried before one is chosen, a timed board cut to the music before any motion is built (matchcut board), stable shot names and numbered cuts (v01, v02), a log of usable fragments, reading holds checked muted at phone size, note rounds that leave locked parts alone, the cue sheet, and a handover that says what could not be checked.
---

# editor

The other skills make shots. This one runs the film: it keeps one brief, one timeline and one numbered cut after
another, so every change is small, every version can be compared with the last, and nothing approved moves by
accident.

## Three ways to work

| Mode | When | Stops at |
|---|---|---|
| **First cut** (default) | a new film with a brief, or just a product | a playable cut, then notes |
| **Board first** | the person asks to see the timing before motion | the timed board, for their timing notes |
| **Notes** | the person sends notes on a cut | the next numbered cut of that same film |

In a first cut, pick the concept, board it and carry on to a playable film without waiting for a yes on each step.
In notes, start from the last cut they approved and touch only what the notes name.

## The brief

Read what they sent before asking anything: the repo, the site, the recording, the copy. Then write the brief in
a few lines and ask only for what the work cannot go on without.

- **Product**, and the exact moment the viewer sees it do what it promises.
- **Who should care**, and what changes for them.
- **The offer, its proof, the call to action**: approved copy quoted exactly, each claim with its source. A claim
  with no source is flagged, never set in type.
- **Length and format**: a launch film runs 25 to 45 s, a feature film 30 to 60 s; with no length given, aim for
  25 to 30 s. With no format, match the main footage, else 16:9.
- **Music, references, tools, budget.** Anything that costs money waits for their yes.
- **Locked** (keep unchanged) and **private** (keep out of the film). Approved copy is locked with its animation:
  "types X, deletes back to Y, types Z" is a script. Keep the list at the top of `board.md`
  (`references/cuts-that-read.md`).

## Find the film: work back from the payoff

1. Name the payoff frame: the one picture where the product does the promised thing. Every shot before it exists
   to make that frame land.
2. Write **three openings** in a line each: the first picture, what in it makes the viewer want the next shot, and
   why the payoff only works for this product. Make one of them a literal reading of a word in the brief.
3. Pick one and give one reason. Lay it into the five acts of `product-film/references/film-structure.md`. The
   look, motion and sound come from the brand's own design system through the `brand-kit` world sheet, never from
   the last film: an opening another brand could use unchanged is not an opening yet.
4. Build each picture to read once, to the recipe in `references/cuts-that-read.md`: one made asset per named
   subject, screens that arrive on the beat and gather in depth, marks that explain themselves, and the name only
   in the opening and on the end card.
5. Test the order with stills before building motion: render each plate as a few test frames
   (`blender --only`), then `matchcut board film.mjs --audio track.wav`.

For a launch or feature update, play the first six seconds muted at the intended feed size. Pause at 0, 1
and 3 seconds. Can you point to the product, the action and what changed? If the first clear answer is later,
try cutting straight to that shot. Keep the opening and closing decisions separate when comparing edits.

## The board

`matchcut board` holds one still per shot for exactly that shot's length, with the shot's name and timecode
burned in, over the track, and writes the shot list beside it (`board.md`). Watch it with sound and look for
three things: a stretch where nothing new arrives for more than 3 to 5 s, a line that leaves before it can be
read, and a hit that does not fall on the music. Move shot lengths here, where a change costs seconds, not render
hours. `--keys hero:40` picks which frame of a shot stands for it.

Shot names are the shot `id`s in the edit. Once a shot is on a board its name never changes: notes, logs, cue
sheets and plates all refer to it.

## Cuts are numbered and kept

Every playable film is a cut: `cuts/v01/`, `cuts/v02/` and so on, each holding the film, the master, the board,
the shot list, the cue sheet and a `notes.md` of what changed and why. Never overwrite a cut. The person can
always be shown the last two side by side.

## What counts as a good first cut

The first cut is continuous picture and sound with a clear opening and an intentional ending. It is not a
storyboard with music or a rough cut that leaves basic readability and sync for the person giving notes.

- For a **feature**, show the result or the interaction that creates it, not a menu tour.
- For a **physical product**, show what changes in the material or mechanism. Use a wide enough shot to
  connect the action and result before the close detail.
- For a **brand or story film**, open on the image, gesture or contrast that expresses the idea. It does
  not need feature copy, a product UI, or a rapid montage.

Review the first playable export muted at feed size, then with the mix. Compare music plus effects against
effects alone over the same six to eight seconds when the score may be fighting a physical action. Keep the
version that best directs attention. Silence, room tone and space around a contact are useful choices.
Check the decoded export for format, framing, sound and readable text; report any review you could not do.
For a result label or a physical overlap, sample the actual displayed frames at and around the event, not
just the beat boundary. For example, `matchcut sheet cut.mp4 --at 0,0.3,0.8,1.5,3 --columns 3` decodes
the opening in that order. Compare it with the scene board: type can be geometrically within bounds
and still disappear under a mask, and a moving object can intersect its foreground only between cuts.

For a new example, preserve that first playable file separately. In its short notes, record the time to first
cut, which parts needed manual work, what failed a basic check, and which later changes were taste decisions.
Use the failure to improve a reusable check or default, not to make every edit the same.

## Log what is usable

Renders and generations fail in parts. Before re-rendering a plate or asking for a paid generation, read the log.

| Plate or clip | Shot | Frames in to out | Usable for | Why kept or dropped |
|---|---|---|---|---|

A plate whose camera strobes in its middle may still hold a clean first second. After three failed attempts at
one shot, show the best take and a simpler way to get the picture.

## Motion and type

For each line or graphic decide where the eye starts, what must stay readable, and where the eye goes after the
cut. Set its start and end, timing, easing and **reading hold**: at least the time to read it twice, about 0.3 s
per word plus 0.5 s. Watch the phone copy muted, at phone size: any line read twice because it moved is fixed.
Run `npx matchcut text film.mjs` on every cut: no line may sit on another line or hang off the frame, and its list
of small lines flags what to inspect on a phone. For essential canvas text, add a `copyProof` on the first
and last clear frame of the hold. These use absolute frame numbers; `copyWindow` uses frames within the beat
and excludes its end. Check a decoded frame too: an overlay can cover text after it was drawn.

## Notes rounds

For each note write the time range in the last approved cut, the problem, the smallest fix and what stays locked.
Look in the log and the unused plates before making anything new. When a scene is redone, show its new board
next to the scenes around it before rendering the film, and send short moving clips of the hardest parts before
the full render: people judge motion, not stills. When a note says something was already agreed,
find the message and restore it exactly; answer every question a note asks. Apply the clear notes to the next cut, render
the changed passage with a second either side (`render --from --to`), check it against the last cut and list
exactly what moved. Never change an approved concept to solve an editing note; when two notes disagree, ask.

## Sound

Build the cue sheet from the edit (`matchcut cues`): time, action, sound, file, in, out. Hits land on contacts and
cuts, tails are trimmed, every line of type has room. Judge sound with measurements and `earshot`, never by
claiming to hear it.

## Handover

Watch the shipped master through, then the phone copy muted. Check the claim, the exact copy, the opening, the
lockup, sync and loudness (`qa`). Hand over the master, the phone copy, the cover, the board and shot list, the
cue sheet, the scene source, the decisions and the version log, with the last approved cut marked. Say plainly
what could not be checked: which names, numbers and pages are invented, when the real ones were last checked, and
that the sound was measured, not heard. Publishing is theirs.

## Other tools

An editing app (Premiere, Resolve, Kdenlive), a video model or a paid render service can sit anywhere in this
loop. Use one only when it is there and allowed, check the cost before any paid step, and never claim to have
opened, heard or rendered anything that was not.
