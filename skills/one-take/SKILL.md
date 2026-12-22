---
name: one-take
description: Use when a launch film, product film or showcase has to flow as one continuous move with no visible cuts - "make it seamless", "one shot", "everything turns into the next thing" - or when a film reads as a slideshow of screens, a transition is only a zoom that goes blurry or a fade to black, a version number floats away from the name, or the film shows a few examples and hides how many there are.
---

# one-take

The film is one unbroken move. Something on screen in every scene **becomes** the next scene: a pen circle in a
photo becomes the circle in a diagram, a row of lit cabins becomes a wheel, the last lit cable car on a wire
swings down and becomes the hanging lamp. The viewer never sees a join, only things turning into things.

Run the film with `editor`, record screens with `ui-reel`, build it with `motion`. This skill is about the joins,
the scenes between them and what to show.

## Write the chain first

One line per scene, before any motion. Every line names the object that leaves and what it arrives as.

| Scene | Sentence | What the cursor does | Object that leaves | Arrives as |
|---|---|---|---|---|
| toy railway | "A railway for your table." | picks Hillside | the last lit cable car on its wire | the bulb on its cord |
| lamp shop | "A shop for one lamp." | widens the beam | the light itself, filling the frame | the sky of the next page |

If a line says "zoom", "fade" or "wipe" with no object, look at the picture again. The object is usually already in
it: something round, hanging, lit, moving along a line, or repeated in a row.

## Build a join

1. **Match four things on the join frame:** position, size, angle and colour. Draw both pictures at that frame, one
   at half strength over the other, and move the second until they line up.
2. **Match the speed too.** Either both sides are at rest on the join frame, or both move the same way at the same
   rate.
3. **Give it a cause.** A click, a light going out, a wire coming loose. The cause lands on a beat.
4. **Clear the stage in view.** Take the old scene away piece by piece, on the beat (windows go dark one at a time),
   until only the object is left. Then move the object.
5. **Keep it sharp.** Do not enlarge a picture past about 1.7 times its own pixels. For a bigger push, cut the
   object out and draw it separately, or change the scene around it and let the object travel.
6. **Never leave the frame empty.** The object stays lit and moving the whole way across. A black or blank frame
   between two scenes is a cut.

Vary the kind of join. Three dives in a row feel like one trick:

| Join | Works when |
|---|---|
| **Becomes**: one object is redrawn as another | both have the same outline: circle, row, line, card |
| **Last one left**: everything else goes away | the scene has many lights, tiles or rows |
| **Drop, swing or roll**: the object leaves under gravity | something hangs, balances or is held |
| **Flood**: a small area of colour fills the frame and is the next ground | the next scene is a flat colour |
| **Gather**: many things fly into one | a wall of examples ends in a full stop, a dot or the logo |
| **Dive**: into an opening and out in the next | the opening is sharp at full frame; once per film |

In matchcut, a join that needs no effect is `out: 'continue'` and a shared outline is `match` with `from` and `to`
measured from the two shots. `carries` holds the object's name.

## Build a scene

A scene with one click takes about 6 s, one with two clicks 8 to 10 s, and a sentence on its own 2 to 3 s. Each runs in
this order:

1. **One short sentence**, centred, with nothing else on screen but the object that arrived. It is revealed word by
   word, then held for 0.3 s per word plus 0.5 s counted from the last word. At most one hand-made mark on it: a pen loop, a selection box, a colour on one word.
2. **The page assembles around the object** that arrived: picture first, headline, then controls, 0.1 s apart.
3. **A cursor uses it.** One or two real clicks, each on a beat, each with a result big enough to see on a phone.
4. **The camera moves toward the object that leaves**, starting while the last result is still settling.

Screens are recordings of the real page at device scale 3, or 2 at least, never redrawn.

## Choose what to show

- **Ask for a ranking before building.** Show the owner a contact sheet of every candidate and let them pick. They
  know which ones land.
- **Lead with the question.** For a dashboard or tool, the sentence is the question it answers ("Would we pass
  today?"), then the screen, then a click that changes the answer. Prefer questions with stakes to general ones.
- **Go deep on three or four, then show them all.** A deep scene proves quality and a wall proves range. The wall
  shows every example at once with the count in words ("Ten sites. One shot each."). The camera first hops between
  a few of them at reading size, one hop per bar, then pulls back to the whole wall. Enter it by pulling back from the
  screen the last scene ended on, which turns out to be one tile, and leave room above the tiles for the words.
- **Give the strongest picture the most time.** A quieter one stays only if its join is good.

## The name and the version

The lockup is one object: same letterform, same height, same baseline, the gap about a third of a letter's width,
the pair centred together. When the version arrives after the name, the name slides over as it lands so the pair is
centred on the landing frame. Measure it: the space left of the first letter equals the space right of the last.

Open on something already moving on the first frame (a drop falling, a light coming on) and land the name within 6 s.
The opening and the ending use the same world and the same lockup. Hold the ending for at least 2 s with the
install line or address.

## Sound

120 BPM makes a beat 0.5 s and a bar 2 s, so times are easy to place. Put clicks, landings and joins on beats and
new scenes on bars. Keep the groove going through the joins, and mark a join by changing the music with the picture
(night falls and the band goes behind a wall; the lamp comes on and it opens again). Lights, tiles and words that
arrive one by one play a rising run of notes. Where the music comes from is `score`'s job.

## Check it

- `npx matchcut joins` reads every join from the frames: `continue` must read `seamless`.
- `npx matchcut qa` on the export: `odd-frames` finds one frame that belongs to neither side, the usual fault when a
  scene starts a frame early; `black` finds an empty join.
- Tile each join at 8 frames a second from a second before to a second after. In every tile you can point to the
  object.
- Pause on the join frame at full size. A soft picture there breaks step 5.
- Change one join and re-render only that passage with a second either side, then check the whole film again.

## What a note usually means

| The note | What the film did | The fix |
|---|---|---|
| "It just zooms in and gets blurry" | enlarged a picture to hide a cut | find the object, clear the stage, let it travel |
| "Why is the number so far from the name?" | two objects placed separately | one lockup, measured and centred as a pair |
| "You ignored all the other ones" | deep scenes only | add the wall and say the count |
| "You could have shown the compelling ones" | picked by what was easy to join | rank by question and picture first, then find the joins |
| "It feels like a slideshow" | each scene starts from nothing | write the chain; every scene starts on the last one's object |
