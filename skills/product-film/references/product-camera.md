# The camera for a product film

One continuous move with three moments reads like a motion-control shot from a real studio. Write the move as a
path function of `t` from 0 to 1 and let `shoot(cam, path, focus=focus)` keyframe every frame.

## Three moments

| Moment | Share of the move | Framing | Lens | Focus |
|---|---|---|---|---|
| Detail | 0 to 0.45 | the most crafted part, still recognisable (cap and shoulder, the lid's etching) | 90 to 100 mm, f/2.8 | on the detail |
| Reveal | 0.4 to 0.7 | the camera eases back or around and the product's shape arrives | lens widens as it moves | pulls from detail to body |
| Hero | 0.7 to 1 | the whole product with dark space on one side for the lockup | 50 to 60 mm | on the body |

- Too close is abstract: a detail that fills the frame with blurred bands says nothing. Keep an edge or silhouette in
  frame from the first frame.
- Blend the moments with eased mixes (`ease_in_out` on overlapping ranges) so the move never stops or jerks.
- An orbit (`orbit(center, radius, height, start, end)`) of 20 to 60 degrees while pulling back shows the product
  turning in the light; grow the radius as it swings so the hero frame has room.
- A part that moves (a lid lifting, a cap turning) moves during the reveal, slower than the camera, and stops before
  the hero frame.
- Hold the hero: matchcut holds the plate's last frame for 1.5 to 2.5 s with a slow 3 % push while the lockup
  writes on.

## Test frames

Render frames at 0, 0.35, 0.6 and 1 of the move first (`--only 1,76,130,216` for 216 frames). Each must be a frame
you would print. If one is not, change the path, not the light.
