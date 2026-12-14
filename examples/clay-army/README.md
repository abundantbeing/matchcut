# The Clay Army

A film from the prompt "a short documentary opener about the terracotta soldiers of Xi'an". It opens on a question in
ink on paper while a face draws itself. A match cut lands on a clay face in the same place, the drawn lines glowing
on it for a moment, and a light passes across it, too close to the lens. One unbroken crane pulls back and up until
that face is one soldier among about 480, standing in corridors between earthen walls in a pit that runs into the
dark. A wipe returns to paper, where rows of faces draw themselves, each a little different, for the answer: "8,000
faces from eight moulds."

Everything is made in code. Each head (`head.mjs`) is sculpted from blended shapes: ellipsoids for the skull, cheeks,
lids and lips, capsules for the brow and moustache, sockets and the mouth cut with `smoothSubtract`, then meshed
with `sdfMesh`, finely for the hero and coarsely for the crowd. Eight seeded sets of brow, nose, curl and jaw are the
eight moulds. The ink drawing is traced from the same shape, so it lands on the clay at the cut. The bodies
(`army.mjs`) are `lathe` armour with stepped plates and limbs set between two points with `transformMesh`; the pit is
a `heightfield` laid flat. The paper shots use their own light brand and draw their lines with `inkPath`. The type is
Fraunces from Fontsource, entering one way all film (`rise`).

```bash
npm install
npm run plan
npm run check
npm run joins
npm run render
```

`MATCHCUT_DRAFT=1` renders at half size and `MATCHCUT_SEED` picks another plan.
