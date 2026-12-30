---
name: brand-kit
description: Use before making any film, cover, end card or visual for a product or company - to read its real brand (name, colours, fonts, logo files) from its repo or website into brand.json, read its whole design system (colour shares, type, shape, material, voice, motion, what it never does) and derive the film's world from it, so every film is made of its brand and two brands never get the same film in different colours. Also use when a film looks off-brand, generic, templated or like another brand's film, colours clash in ASCII or dither looks, or text is unreadable on the background.
---

# brand-kit

A film for someone's product wears their brand, not ours. Read it; never invent it.

```sh
npx matchcut brand .                          # a repo: CSS variables, Tailwind and theme files, fonts, logo files
npx matchcut brand https://example.com        # a site: its CSS colours, fonts and icons
npx matchcut brand . --out brand.json         # write it for the film
```

The scan votes: colours named by role in CSS (`--primary`, `--accent`, `--background`) win, then the colours used
most. It prints what it found and every issue `checkBrand` raises.

## Check it

| Issue | What to do |
|---|---|
| ink on bg under 7:1 | captions will not read on a phone: use the brand's own lightest text colour, or ask |
| primary on bg under 3:1 | the subject will not glow in pattern looks: use the lighter tint the check suggests, or the accent |
| a light ground | light-field looks glow on dark grounds: use the brand's darkest colour, or a near-black tinted by primary |
| accent within 40 degrees of primary | the turn will not stand out: pick another brand colour from the scan, or ask |
| danger close to primary | a break will not read as a break: use a red the brand already uses, or ask |
| no name | ask for the product's name as it is written |
| no mark or wordmark | the lockup sets the name in the display face; ask for the logo file before inventing one |

Fonts that are not installed fall back to Space Mono in Node renders; register the brand's own font files in the
scene's `fonts`.

## Read the whole design system

Colours and fonts are the start. A film is made of the brand, so read everything there is: a DESIGN.md, tokens,
CSS, the site, the logo file, packaging, photos, the words they write. Write `brand.md`, one fact per row, each with
where it was found:

| Read | Look for |
|---|---|
| what it is | the thing itself, who uses it, where, at what hour, with which hands |
| colour | exact values and the **share** each has on their own pages. Which colour is the ground? |
| type | families, weights, case, spacing, and how big the biggest word gets |
| shape | corner radius, line weight, the logo's own geometry, the grid |
| material | paper, glass, ink, cloth, screen, photo, drawing: what it would feel like to touch |
| voice | three real sentences they wrote: loud or quiet, long or short, funny or exact |
| motion | any motion rules; if none, how the real product moves |
| never | what they say they don't do |

Where a fact is missing, say so and choose from the facts beside it. Where two disagree, write both, choose one
reading and say which. Sizes in a design system are for a page: decide the scale once (a 1920 frame is often a page
drawn at twice its size) and write it down. Put the colours and their shares in `brand.json` (`"shares"`, and
`"ground"` when the ground is not `bg`) so `matchcut qa film.mp4 --brand brand.json` can measure the finished film
against them.

## Derive the world, then draw it in its material

`references/world-sheet.md` turns `brand.md` into the film's world: the material, light, space, camera, pace, joins
and sound, each pointing at a fact. Write down the film you would make for any brand today and the film anyone
would make for this trade first, and make neither. `references/renderers.md` picks how to draw that material: a
printed brand is drawn with `press` (each ink its own plate over paper), a soft product in a ray-marched or
Blender world, an app from its own screens. Repainting a renderer you already have is how films end up alike.

Two tests decide whether it worked, on the storyboard and again on the finished film:

- **The swap test.** Take the logo and the name off. Would someone who knows the brand still name it? Put another
  brand's logo on. Does it now look wrong? If either answer is no, the film is a template: go back to the sheet.
- **The sibling test.** Put it beside the last film you made. A shared background, a way that words arrive, a join
  or a sound the brand didn't ask for is a habit. Change it.

## Rules

- **Their files, their call.** Logos and fonts come from the person or their public repo or site. Keep them out
  of matchcut and out of any public repo that is not theirs.
- **Ask, don't guess,** when the scan finds nothing for a role. One question with what was found.
- **Say what you chose.** One line: the five colours, the fonts, the logo file, and where each came from.
