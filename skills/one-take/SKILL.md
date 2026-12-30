---
name: one-take
description: Use when a launch film, product film, site tour, app walkthrough or showcase has to flow as one continuous move with no visible cuts - "make it seamless", "one shot", "everything turns into the next thing", each page becoming the next - or when a film reads as a slideshow of screens or boxes, pages float as framed screenshots that zoom out and in, a transition is only a zoom that goes blurry or a fade to black, a version number floats away from the name, or the film shows a few examples and hides how many there are.
---

# one-take

The film is one unbroken move. Something on screen in every scene **becomes** the next scene: a coin
on a counter becomes the full moon, a row of lit windows becomes a progress bar, a dropped marble rolls to a stop
as the dot on a map. The viewer never sees a join, only things turning into things.

Run the film with `editor`, record screens with `ui-reel`, build it with `motion`. This skill is about the joins,
the scenes between them and what to show.

## Write the chain first

One line per scene, before any motion. Every line names the object that leaves and what it arrives as.

| Scene | Sentence | What the cursor does | Object that leaves | Arrives as |
|---|---|---|---|---|
| record shop | "Every pressing, in one crate." | plays a record | the spinning label | the face of a clock |
| shift planner | "Who covers tonight?" | swaps a shift | the last lit row | a lane in a swimming pool |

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
| **A line carries on**: a rule, route or chart line runs out of one scene and draws the next | both scenes have a line, a path or an edge |
| **The words rearrange**: letters of a headline travel and settle as the next label or list | the next scene's words share letters or a length |
| **The same element travels**: a search box, price or button slides, resizes and changes its text while all else changes | one control appears on both pages |
| **Pieces rebuild**: the page's own tiles, rows or cards turn, stack or fall into the next layout | both layouts are built from the same units |
| **The scroll never ends**: the page scrolls on and what comes up belongs to the next one | the pages share a column |

In matchcut, a join that needs no effect is `out: 'continue'` and a shared outline is `match` with `from` and `to`
measured from the two shots. `carries` holds the object's name.

## Pages and screens

A tour of a site or an app is one take too: the frame is always full, the shot never stops, and something the viewer
is already looking at becomes the next page. A page is never shown as a floating picture in a frame.

1. **Read what each page can give:** its one thing (the element people remember it by: a map, a price, a photo, a big
   word), its shapes (circles, bars, rules, a corner radius), its stuff (paper, photo, glass, flat colour, drawing:
   this decides how it moves and breaks, since paper folds, tiles flip, ink spreads and buttons press), and where
   the eye is when its moment is over.
2. **Chain them.** Put neighbours together that share a shape, a colour, a word or a direction. If two links use
   the same trick, change one; if nothing links two pages, change their order.

   | Page | Its moment | Left in the eye | Becomes |
   |---|---|---|---|
   | Menu (a bakery) | a round loaf | the loaf's outline | the clock on the opening-hours page |
   | Routes (a ferry line) | a line drawn across the map | the line | the rule under the timetable's first row |
   | Prices (a print shop) | three stacks of paper | the top sheet, as it lifts | the order form's ground |

3. **Hold it together.**
   - Two things stay put the whole way: the site's own menu bar, and the page's name in one fixed place in the brand's
     type. They change text and colour, never position.
   - Text never crosses text. Whatever scrolls passes behind a solid bar under the name, never through it.
   - Each page is recognisable for at least 1.2 s, still or nearly still, with its real words, colours and spacing:
     recorded at device scale 2 or more, or rebuilt from its own code.
   - A join takes 0.4 to 0.7 s and its middle sits on a beat; a calm brand can take 1 s. One easing curve for the
     whole tour, taken from the brand's motion rules; a brand that moves at constant speed gets none.
   - Small text leaves 0.2 s before the big thing moves, and the new page builds only where the old one has gone.
   - Something big and light coming at the viewer darkens or leaves the frame, or it reads as a flash.
4. **Show what the product does,** in the order someone uses it: the question, the action, the result. One effect
   standing in for a feature (a globe that spins for a security check) tells the viewer nothing. When a feature is
   broad, show its breadth or name what it covers; a scene that shows one small part of it reads as the whole and
   misleads.

## Build a scene

A scene with one click takes about 6 s, one with two clicks 8 to 10 s, and a sentence on its own 2 to 3 s. Each runs in
this order:

1. **One short sentence**, centred, with nothing else on screen but the object that arrived. It is revealed word by
   word, then held for 0.3 s per word plus 0.5 s counted from the last word. At most one hand-made mark on it: a pen
   loop, a selection box, a colour on one word.
2. **The page assembles around the object** that arrived: picture first, headline, then controls, 0.1 s apart.
3. **A cursor uses it.** One or two real clicks, each on a beat, each with a result big enough to see on a phone.
4. **The camera moves toward the object that leaves**, starting while the last result is still settling.

Screens are recordings of the real page at device scale 3, or 2 at least, never redrawn.

## Choose what to show

- **Ask for a ranking before building.** Show the owner a contact sheet of every candidate and let them pick. They
  know which ones land.
- **Lead with the question.** For a dashboard or tool, the sentence is the question it answers ("Which order
  ships late?"), then the screen, then a click that changes the answer. Prefer questions with stakes to general ones.
- **Go deep on three or four, then show them all.** A deep scene proves quality and a wall proves range. The wall
  shows every example at once with the count in words ("Twelve boards. One kit."). The camera first hops between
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
(the scene darkens and the band goes muffled; the next one lights up and it opens again). Lights, tiles and words that
arrive one by one play a rising run of notes. Where the music comes from is `score`'s job.

## Check it

- `npx matchcut joins` reads every join from the frames: `continue` must read `seamless`.
- `npx matchcut qa` on the export: `odd-frames` finds one frame that belongs to neither side, the usual fault when a
  scene starts a frame early; `black` finds an empty join.
- Tile each join at 8 frames a second from a second before to a second after. In every tile you can point to the
  object.
- Pause on the join frame at full size. A soft picture there breaks step 5.
- Change one join and re-render only that passage with a second either side, then check the whole film again.
- Ask of every join whether it would make sense for another brand's film. If it would, it is a stock effect: look
  at the pages and the brand again.

## Common problems and their fixes

| What the viewer sees | The cause | The fix |
|---|---|---|
| A zoom that turns soft, then a new scene | a picture enlarged to hide a cut | find the object, clear the stage, let it travel |
| A version number adrift from the name | two objects placed separately | one lockup, measured and centred as a pair |
| A few examples where there are many | deep scenes only | add the wall and say the count |
| Weaker examples in the longest scenes | picked by what was easy to join | rank by question and picture first, then find the joins |
| A slideshow of screens | each scene starts from nothing | write the chain; every scene starts on the last one's object |
| Pages that shrink into framed pictures and fly about | the page treated as an image, not as its parts | take a part of the page (a shape, a word, a control) and let it become the next page |
| Two lines of text on top of each other mid-join | the new page built before the old one left | small text leaves first; build only where the old page has gone |
| A feature that looks basic | one effect stands in for everything it does | walk through what it does, or show its breadth with the count |
