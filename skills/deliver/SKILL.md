---
name: deliver
description: Use when a film is rendered and has to go out - mastering with a cover frame first, -14 LUFS audio, H.264 for every platform, a phone copy, frame QA (black openings, frozen holds, fast pans that strobe, flashing, washed-out hits, content on the edges, a camera inside a wall, loudness) and contact sheets - or when an upload looks washed out, plays out of sync, is too loud or quiet, or shows the wrong poster.
---

# deliver

```sh
npx matchcut sheet out/film.mp4 --every 0.5                       # every half second on one image
npx matchcut qa out/film.mp4                                      # the frame checks
npx matchcut master --video out/film.mp4 --audio score.wav --cover out/frame-00015.png --cover-mode poster --out out/film-x.mp4
npx matchcut qa out/film-x.mp4 --require-audio --aspect 16:9
npx matchcut qa out/film-x-phone.mp4 --require-audio --aspect 16:9
```

Use the brief's ratio for both files, not the ratio reported by the encoder. For a portrait launch, for example,
pass `--aspect 9:16`. This checks the displayed shape after pixel aspect and rotation. Play the decoded opening,
the widest move and the lockup to catch letterboxing, stretched subjects or cut-off type inside a correct canvas.

`--cover-mode poster` embeds the still without adding it to playback. Use it when the first shot already has a
purpose. Keep the image as a separate file too: not every player or social app displays embedded artwork.
Use `--cover-mode preroll` for a deliberate on-screen cover (the default with `--cover`: 0.5 s hold, 0.2 s fade,
audio delayed by the hold). The master normalises sound in two passes to -14 LUFS with a true peak under -1
dBTP, encodes H.264 High in BT.709, and makes a phone copy at 720p or below, smaller than the master and under
`--phone-mb` (28 by default).
Every step is measured and printed as a check: duration, codec, sound sync by cross-correlation, loudness, peak,
phone size. A failed check exits with an error.

## Per platform

| Platform | Ship |
|---|---|
| X | the master; 16:9 or 1:1; 140 s or less for non-Premium posts |
| LinkedIn | the master; captions on screen; 30 to 90 s |
| YouTube | the master; a separate 1280 x 720 thumbnail from the cover |
| Instagram, TikTok, Shorts | a vertical film (`format: 'vertical'`), not a crop: copy inside `safeRect(FORMATS.vertical, [...])` |
| A README or a chat | the phone copy; a GIF or WebP loop only when asked |

## Before saying it is done

- Watch the contact sheet of the shipped file, and the cover, every hero frame and the end at full size.
- `qa` passes on the shipped file, not only on the render. For a known render length, also pass `--frames N`
  for the expected number of picture frames at the output frame rate. A full music track or attached poster
  can hide a truncated picture if you check only the MP4’s overall duration.
- For a scored film, use `--require-audio` on both exports. It checks that the playback track survives a mono
  fold-down. Play the decoded files too: listen for the first hit, each cut and the last note. An audible click
  can pass the peak check even if the music is absent. Leave the flag off for a deliberately silent loop.
- A `washes` warning means a hit flash lifted an empty frame to grey. Give the hit to `bloom` instead, which only
  brightens what is lit, or move the hit to the frame where the subject lands.
- An `odd-frames` warning means one frame matches neither the frame before nor the frame after. At a join it is
  usually a scene drawn one frame early or late. Step through the frames there and fix the scene's start time.
- A `pans` warning means most of the frame changed every frame for most of a second: a fast camera move over fine
  detail such as stripes, type or traces, which strobes at 24 fps. Shorten the move's travel or slow its middle.
- A film timed in 30 fps frames can ship as a true 60 fps master: read time through one function and scale the
  sequence offsets, never interpolate frames (`editor/references/cuts-that-read.md`).
- The person decides where it goes. Posting, uploading and publishing need their yes.
