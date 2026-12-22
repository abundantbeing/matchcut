# What the first cuts taught us

A first cut should play from start to finish with readable proof and a coherent soundtrack. These fictional
examples came from separate briefs. We kept the first playable export of each, then fixed failures separately
from subjective edits. The time to first cut is an observation from these runs, not a render-time promise.

| Cut | What failed the first pass | What we chose to refine |
| --- | --- | --- |
| Splitline | The finish-time text was composed but clipped out in the rendered opening. The trailing kart crossed under the footer. | Keep the result visible from frame zero and let the cars carry the first shot instead of opening with controls. |
| Stillwater | The front lip did not occlude the nib correctly, a printed descriptor was covered, and the whale tail exited before it could be read. One render also stopped at frame 748 with a full-length soundtrack. | Let the ink line turn into the early wave; keep the whale as the later payoff. Leave room for the pen and water sounds. |
| Rota | The opening cropped the drafting ring, the wordmark overlapped the sheet, and stowed pens crowded a gear. | Start with the shared board, move in on pen contact, and maintain the same physical set through the swap. |

| Cut | First scored playback | Verified final |
| --- | ---: | ---: |
| Splitline | 6:10 | 9:55 |
| Stillwater | 6:05 | 11:10 |
| Rota | About 9 min | About 12 min |

## Rerun what matters

```sh
node examples/launch-cuts/splitline/visibility.mjs
node examples/launch-cuts/splitline/splits.mjs
node examples/launch-cuts/stillwater/register.mjs
node examples/launch-cuts/stillwater/label.mjs
node examples/launch-cuts/stillwater/decoded-fit.mjs examples/launch-cuts/stillwater/review.mp4
node examples/launch-cuts/rota/rosette.mjs
```

Splitline’s expected raster tests the actual exported headline in a known place, not text in general.
It failed on the first cut at frame 9 and clears the 80% shape-overlap requirement throughout 2.2 s in the
review. Stillwater separates transition registration from physical fit: the print needs clear margins on the
paper, and the paper has to follow the projected glass. The prior flat rectangle failed 58 of 120 pixel probes.
The fitted label clears all 120 in the opening, pullback and end card. Rota's check recomputes where pen and
paper meet from the gear ratios. These are models or tests
of the individual films, not reasons to use the same style, timing, hook, or typography in another project.

Compare a new cut's actual export against what its brief promises. Read the opening at feed size, with sound
off, then listen to the scored edit and decide whether the picture and sound tell the same story. A successful
technical check means the export passed that check, not that anyone is obliged to like the cut.
