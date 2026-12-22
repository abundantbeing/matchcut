# Cuts that read

What gets a cut approved, from rounds of notes on launch films: every picture reads literally to someone seeing it
once, and everything the person already approved stays exactly where they left it. Most rejected cuts break one of
the two.

## Keep a locked list

Write a `LOCKED` block at the top of `board.md` before the first cut and diff every cut against it.

- **Approved copy, word for word, with its animation.** "Types X, deletes back to Y, types Z" is a script: its order,
  words and punctuation are locked. A line the person approved is never improved. When a note says the copy was
  already agreed, find the message, restore it exactly and say so in `notes.md`.
- **Moments they liked**, by time and a short description. They move only when a note names them.
- **The structure.** The name appears in the opening and on the end card, nowhere else.

## Build each picture to this recipe

| Beat | What it is |
|---|---|
| First frame | A cover: the name and the opening line already set, readable as a thumbnail. An approved typed edit starts from that line, so the cover is the first frame of the approved animation, not a flash before it. |
| Several named subjects | One asset made per subject, each with its own layout, photos, palette and copy. When the copy names five businesses, the picture shows five different pages. |
| A point about sameness | Different subjects sharing the same tells: the same gradient hero, glass cards, emoji icons and "Trusted by 10,000+" row. One component with the name swapped reads as a lazy copy, and the point is lost. |
| Many screens | Each arrives on its own beat, off alternating sides at an angle with motion blur, lands, then steps back into a formation with depth (a ring, a tunnel, a wall in perspective) that the camera can move inside. Never a flat fanned deck or a stretched row. |
| A collage | The pieces zoom in from far off on a hit with motion blur, twist into place and keep turning. The shot leaves by rushing into one piece and through it. |
| The product fixing something | Its act in steps on one subject: read it, mark each problem with a thin box and a two-word label, rebuild it in front of the viewer. A count belongs in the interface's own chrome, such as the browser bar, not floating beside it. |
| A turn mid-film | An element carries across (a prompt docks, a page becomes the next shot). Never a title card or a second opening. |
| End card | The name once, the one line, the install line or URL. A held silence before the last hit works. |

A mark has to explain itself without a voiceover. A box with a label does. A line joining two screens, a
see-through stack of pages, a colour flip of one page and a caption nobody approved do not.

## What a note usually means

| The note | What the cut did | The fix |
|---|---|---|
| "That's not what it's supposed to say" | changed approved copy | restore the locked line exactly |
| "Why the same site again?" | one asset stood in for several named subjects | one asset per subject, shared tells only |
| "The lines make no sense" | a mark that needs explaining | a box and a label, or nothing |
| "They're just stretched out" | a flat deck, row or grid | arrivals on the beat, then a formation with depth |
| "Why another intro?" | a title card mid-film | the name only at the start and the end |
| "Needs polish" | too many elements, floating readouts | fewer marks, data in the interface, eased landings |
| "Could be zooming" | a still collage | zoom in from depth on the hit, motion blur, fly through |
| "It just zooms in and gets blurry" | a picture enlarged to hide a cut | let an object in the shot become the next one (`one-take`) |
| "You ignored all the others" | a few examples stood in for many | show a few deeply, then every one together with the count |
| "Why is the number so far from the name?" | the name and version placed separately | one lockup, same height, centred as a pair |
| "It needs a cover" | an empty or fading first frame | a designed cover on frame 0 |

## Before a cut goes out

1. Tile stills at the exact frames each note names and look at them.
2. Render the whole film as a half-size draft with its sound and watch it through.
3. Send it with a short list of what changed, matched to the notes.

## A 60 fps master from a timeline written at 30

A film whose times are written in 30 fps frames can still render true 60 fps frames. Read time through one function
(`film frame = render frame x 30 / render fps`), multiply every sequence offset and clip trim by `render fps / 30`,
and add a 60 fps composition beside the 30 fps one. Check before the long render: every even 60 fps frame matches
the approved 30 fps frame (only grain differs), and every odd frame is new motion. Never make 60 fps by
interpolating frames: it warps type and interface edges.
