---
name: brand-kit
description: Use before making any film, cover, end card or visual for a product or company - to read its real brand (name, colours, fonts, logo files) from its repo or website into brand.json, check it, and fill the gaps honestly. Also use when a film looks off-brand, colours clash in ASCII or dither looks, or text is unreadable on the background.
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

## Rules

- **Their files, their call.** Logos and fonts come from the person or their public repo or site. Keep them out
  of matchcut and out of any public repo that is not theirs.
- **Ask, don't guess,** when the scan finds nothing for a role. One question with what was found.
- **Say what you chose.** One line: the five colours, the fonts, the logo file, and where each came from.
