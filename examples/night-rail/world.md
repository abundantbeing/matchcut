# World sheet

**The film I would make for any brand today:** a dark night, a glowing train rushing past the camera, letters that roll in, a boom on each cut. For any *railway* I would make a split-flap departure board. Neither is made here.

| choice | from the brand | decided |
|---|---|---|
| material | "Everything we make is printed" | three printing plates on one uncoated sheet, really separated and multiplied, each a hair out of register |
| light | "Flat. No shadows." | none. Night is not dark light, it is more ink |
| space | posters, a carriage window | one flat sheet, seen straight on |
| color | 65 / 25 / 6 / 4 | paper is the ground; ink coverage rises to midnight and falls by morning. One red mark on screen, ever |
| type | huge, tight, flush left, read from a platform | words are printed on the sheet and travel with it, like carriages. They never fade, type on or roll |
| shape | logo disc, its cut line, quarter circles, 45 degrees | the disc, the horizon line, the quarter-circle hill |
| camera | the passenger at the window | locked off. The horizon never leaves its height, slightly below the middle, exactly where the logo is cut |
| pace | "Exact, dry, calm", constant speed, exact stops | 100 beats a minute. No easing curve at all: position is linear, 18 px a frame for the train, 36 for the big plates. Habit: stops dead |
| joins | points switch, flaps turn, a ticket is punched | 1 the world departs and the red signal stays. 2 points switch at 45 degrees. 3 the window rolls over the bed. 4 half the night turns over on the horizon like a flap. 5 the sun is punched out and leaves the logo |
| sound | rails, station, paper, flat voice | rail joints as the only pulse, a small pipe organ as the train's horn and breath, vibraphone as the station chime, ratchet, punch, paper |

## Three worlds

1. **The board** (first thought). A mechanical departure board turns its flaps through the five stops. Everything is a cell. *Dropped: any station, any airline.*
2. **The ticket.** Seen from above, one ticket is printed, dated, folded, torn and punched; the night is seen through its holes. *Strong material, but a ticket does not travel, and this brand does nothing else.*
3. **The horizon.** The line that cuts the logo is the rail, the horizon, the hinge and the stencil bridge, and never moves. One red disc rides it: signal lamp, train, sleeping head, sun, full stop. **Chosen: it is the logo acted out over 11 hours, so no other brand can wear it, and it explains the tagline without saying it.**

## Storyboard, 25 beats at 100 = 15.0 s (as built)

| beat | s | seen | idea | words | becomes |
|---|---|---|---|---|---|
| 0 | 0.0 | a giant 21:40 already running in along the line. Stops dead at 0.9, its second line at 1.5 | the time is the train | Departs 21:40. Bring a book. | at 1.8 the red lamp of the colon drops onto the line |
| 3.5 | 2.1 | the lamp stays, the world leaves. Fog hills overprinted by the stations; the later the hour, the bigger it is set | you are the red disc | 23:15 Aldermoor, 01:52 Fell Junction | the points switch at 4.5, the line dives at 45 degrees |
| 9.4 | 5.6 | the line runs into a bed drawn to its real proportion. The disc rolls along it pulling the blanket and stops on the pillow at 7.0 | the passenger is in bed | The bed is 200 by 80. | a disc much too large comes in from the right |
| 14.25 | 8.55 | the window: ink night, fog hills, paper moon | the surprise: the window is the logo and does not fit the frame | The window is larger. | from 9.9 the upper half of the night turns over on the horizon |
| 17.25 | 10.35 | the sleeper's head is the sun over the sea | arrived | 08:40 Port Vesper | at 11.55 the sun is punched out of the sheet |
| 20 | 12.0 | the hole, with its paper bridge, is the logo; the sheet runs on one length | | | rows couple up behind it |
| 20.8 | 12.5 | logo, line, offer. At 13.5 the red disc arrives as the full stop, then 1.5 s still | | Halsey Night Rail. Sleep the distance. Berth One. From 89. halseyrail.example | |

Left out on purpose: Saltham 05:30 (nobody is awake to see it) and the breakfast line.

Measured with `matchcut qa --brand brand.json`: paper 62.7, Rail ink 24.4, Fog 12.1, Signal 0.7. Fog is above the brand's 4 because of the hills, the sea and the misregister where it overprints the ink.
