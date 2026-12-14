# The Clay Army

A film from the prompt "a short documentary opener about the terracotta soldiers of Xi'an". It opens on a question in
ink on paper while a face draws itself. A match cut lands on a clay face in the same place, the drawn lines glowing
on it for a moment, and a light passes across it, too close to the lens. One unbroken crane pulls back and up until
that face is one soldier in ranks that run into the haze. A wipe returns to paper, where rows of faces draw
themselves, each a little different, for the answer: "8,000 faces from eight moulds."

Everything is made in code. Each head is one surface wrapped around an ellipsoid and raised by a height function
(`head.mjs`): brow, sockets, eyes, nose, moustache, lips and chin are soft bumps, and eight seeded sets of those
numbers are the eight moulds. The bodies (`army.mjs`) are `lathe` armour with stepped plates and limbs set between
two points with `transformMesh`. The paper shots use their own light brand and draw their lines with `inkPath`. The
type is Fraunces from Fontsource, entering one way all film (`rise`).

```bash
npm install
npm run plan
npm run check
npm run joins
npm run render
```

`MATCHCUT_DRAFT=1` renders at half size and `MATCHCUT_SEED` picks another plan.
