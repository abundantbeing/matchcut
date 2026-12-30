# The world of the Saturday Box

## The film I would make for any brand today, and did not make
A dark or white void, a 3D logo that turns, floating products with a glow behind them, words that fade in line by line, a whoosh and a boom on every cut.

## The sheet

| choice | fact it points at | decided |
|---|---|---|
| material | "real things on a table: matte ceramic, thick toast, soft cotton, a glossy yolk" | One breakfast table. Everything on screen is a thing lying on it. Nothing is laid over the picture |
| light | "a low sun at half past seven, long soft shadows falling to the right" | One sun, 25 degrees up, from the left. The bars of a kitchen window lie across the table and sit in every glossy thing. Shadows go caramel, never gray |
| space | "Butter, 55%, the ground of almost everything" | One long table, about 60 units, seen from above. No horizon, no wall, no second place |
| color | the share table | Butter is the table. Cream is plates, mug, lid, egg white, card. Tomato is the box, the tomato and the logo. Blue is the cloth, the pan and the odd egg. Yolk only on the yolks |
| type | "Fredoka 600, tight, a third of the page", "Crust, all text" | Words are baked from crust, thick enough to throw a shadow. First lines drop from above, second lines are tossed in from the front so no line crosses another |
| shape | "round enough to pick up, corners 28, no thin lines" | The rounded box, the round thing, and the wobbly egg |
| camera | "photographed", small kitchens | One take on a long lens, always drifting right with the light: low for the box, high for the words, very close for the yolk, straight down for the logo |
| pace | "Short sentences", "warm, a bit silly" | 104 beats a minute. One habit, used by every object: drop, squash, wobble, sit still |
| joins | "things have weight" and the shadows | 1 the box throws its breakfast out and the camera runs after it. 2 the egg rolls into the pan and breaks. 3 a shadow gets there first. 4 the odd egg hops into the hole in the logo |
| sound | small kitchens, a bit silly, things with weight | A strumstick (a three-string toy of a guitar), a wooden box, wood knocks, an enamel tick, a pan that sizzles. One wrong note, G sharp in D, belongs to the odd egg |

## Three worlds

1. **Flat-lay stop motion.** Locked camera straight down, breakfast arranges itself into patterns and words. (The first idea. Dropped: every food brand has it, and it wastes the low sun.)
2. **One long table.** One unbroken take along a table in morning sun. Breakfast is thrown out of the box and rolls right, toward the logo, with the light. **Picked.**
3. **Breakfast in bed.** The duvet is a landscape of striped hills, the box lands in it and everything sinks and bounces. ("You're allowed to eat it in bed.") Dropped: it hides the table and the long shadows that the brand is made of.

Why the second: the shadows already fall to the right, so the light itself says which way to go, and only this brand has an egg in the first letter of its name for the film to end on.

## The surprise
The thing in the box that makes no sense is a **square egg**, speckled, in Morning blue. It cannot roll, so it thumps. It breaks open and is the "o" in the logo. That's the good one.

## Storyboard

| time | what is seen | idea | words | turns into |
|---|---|---|---|---|
| 0.0 to 2.3 | Low and close. The box is already falling. It lands on the striped cloth, squashes, the mug jumps. Camera rises, words drop | it lands on Saturday | Saturday, / by eight. | the lid flies, breakfast jumps out |
| 2.3 to 5.0 | Toast on a plate, a tomato and an egg race right. The egg wins | the order of things | Eggs first. / Opinions later. | the egg hops the rim of the pan and breaks |
| 5.0 to 6.6 | Pan, then very close on the yolk with the window in it. The white bubbles. Two thumps. The yolk shakes by itself | something is coming | none | a shadow slides over the yolk |
| 6.6 to 11.0 | A square egg jumps over the pan, lands close to the lens and sits there for a moment. Then it thumps along the table and the words hop with it | the odd one | One makes / no sense. / That's the / good one. | it hops ahead to the logo |
| 11.0 to 12.3 | Camera straight down. "ddmorning" lands letter by letter. The square egg sits down in the gap, holds its breath | the name has a hole in it | (logo) | it cracks |
| 12.3 to 15.0 | A fried egg is the first "o". Tagline, card, and the tomato arrives last | get up | oddmorning / Get up for this. / The Saturday Box, from 14 a week / oddmorning.example | rests |

## Taken from the brand, shortened or invented
- "Saturday, by eight." is short for "on Saturday before eight".
- "One makes no sense. That's the good one." is short for "One thing in the box makes no sense. That's the good one."
- The square egg, the tomato and the drawing of the logo are invented. The brand only says that one of the four things is a surprise, and describes the logo in words.
- The price has no currency because the brand gives none.

## How to make it again
`npm run prep` measures the letters, bakes their distance fields, prints the lid and the card, writes the times from `times.json` and compiles the renderer. `npm run stills` draws full-size stills, `npm run render` the film one second at a time into `out/parts` (delete a second to draw it again), and `npm run film` adds the score, the master and its checks. Every time lives in `times.json`.
