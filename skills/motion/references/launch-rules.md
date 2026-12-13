# What makes a launch film work

The checks in `matchcut check` and `matchcut qa` come from these. Each rule names its source.

| Rule | Why | Check |
|---|---|---|
| Brand and core message in the first 5 s | Meta and Toluna found ads that did both were 1.7x more likely to drive strong purchase intent, and that holding the brand back cost clarity without adding suspense ([Toluna](https://tolunacorporate.com/what-makes-short-form-video-ads-work-meta-toluna-study/)) | `brand-early`, `hook-early` |
| Brand more than once, not only an end logo | the same study: branding through the ad, not a single end frame, was 1.8x more likely to perform | `brand-early` plus your cut |
| Open on the claim, by 3 s | feeds autoplay; the first seconds decide whether a viewer stays | `hook-early` |
| Words on screen | most feeds autoplay muted; the story has to read without sound | `muted-autoplay`, `copy-length` |
| One line at a time, read at 3 words a second | short copy is read; long copy is skipped | `copy-length` |
| The first frame is a cover | platforms and chat apps show it as the poster | `cover-first` in both |
| Keep moving | a still frame past 2.5 s reads as a frozen video | `still-hold`, QA `still` |
| No strobing | more than 3 flashes a second risks seizures (WCAG 2.3.1) | QA `flashes` |
| Keep content off the edges | feeds crop and overlay their buttons; each platform has a safe zone | `safeRect`, QA `edges` |
| End on what to do | a URL or a command on the last beat | `ends-on-action` |
| -14 LUFS, true peak under -1 dBTP | streaming and social players normalise near -14 LUFS ([Spotify](https://artists.spotify.com/help/article/loudness-normalization)); a lower peak survives AAC | `master` loudness and true-peak |
| H.264 High, yuv420p, AAC LC | what X recommends for uploads: H.264 High profile, 4:2:0, progressive, AAC LC, 30 or 60 fps ([X](https://docs.x.com/x-api/media/quickstart/best-practices)) | `master` video |

Lengths in `PLATFORMS` are conservative: X's API allows longer uploads for some accounts, but a non-Premium
post in the app is capped at 140 s, so matchcut errors past that and warns outside 20 to 60 s.

## Fix the rule, not the video

When a render looks wrong, find the rule that should have caught it, add it (a check, a test, a lint rule),
watch it fail, then fix the film. The next film starts with the rule.
