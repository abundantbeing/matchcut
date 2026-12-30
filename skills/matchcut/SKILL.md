---
name: matchcut
description: Use when making any short video for a software product or project - a launch film, hackathon entry, demo reel, product walkthrough, feature clip, trailer or social teaser - especially one that should look made by a studio rather than screen-recorded. Covers motion graphics films made entirely in code (3D worlds, ASCII, dither, halftone, pixel, line and smooth looks) for any brand, films built from the real product, films that open on AI-generated cinematic shots and match-cut into the real product, and generated story shorts. Start here; it routes to editor, motion, brand-kit, one-take, keyframes, clip-prompts, ui-reel, score and deliver.
---

# matchcut

A matchcut film earns attention with a picture, then proves itself with the real thing. The signature move: one
object from a generated story can land flat to camera and cut to the same object alive in a real product.
Use that move when the connection earns it. A feature reel, physical product film, or brand piece does not
need a generated cold open to be a Match Cut film.

| Part | Skill |
|---|---|
| Running the whole film as its editor: brief, payoff, timed board, numbered cuts, note rounds, handover | `editor` |
| Motion graphics made in code: worlds, camera, looks, particles, 3D type (the `matchcut` npm package) | `motion` |
| The brand: its design system read into `brand.md` and `brand.json`, and the film's world derived from it | `brand-kit` |
| Stills: style, cast, shots, the hero object (any image model) | `keyframes` |
| Animating stills into clips (MiniMax, Grok, Seedance, Veo, Kling, Wan, Runway, Luma, LTX) | `clip-prompts` |
| Recording the real product at 60 fps and cutting it with a virtual camera | `ui-reel` |
| One unbroken move, where every scene or page turns into the next | `one-take` |
| An original soundtrack, a score played from public-domain recordings, recorded effects, a voiceover | `score` |
| A scene for one feature, from reading the product to the quick test | `motion` (`references/feature-scenes.md`) |
| Mastering, the cover frame, the phone copy, frame QA | `deliver` |

## Work with what they have

| They have | Make |
|---|---|
| a repo and nothing else | a motion film; the brand from `brand-kit`, the music from `score` |
| a running product | a product reel; open on proof, close on the result or next action |
| an image or video model | a matchcut film, or a motion film whose cold open is generated |
| a song | any film, cut to the song with `score` |
| footage or screenshots | a product reel; screenshots can also go through a look as a motion shot |

## Pick the film

| Film | Length | Made from | Skills |
|---|---|---|---|
| **Motion film** | 20 to 45 s | code only: worlds, the name, the logo, the feature as motion graphics | `brand-kit`, `motion`, `score`, `deliver` |
| **Product reel** | 15 to 45 s | the real product doing the thing, then how it works | `ui-reel`, `score` |
| **One-take film** | 45 to 90 s | several real products or examples joined with no visible cut | `one-take`, `ui-reel`, `motion`, `score` |
| **Matchcut film** | 45 to 90 s | a generated cold open, the match cut, the real product | `keyframes`, `clip-prompts`, `ui-reel`, `score` |
| **Story short** | 10 to 30 s | generated shots only (a teaser, a mascot moment) | `keyframes`, `clip-prompts`, `score` |

## Start from what they want

The film can only be as good as what you know about it, so use everything they give you.

1. **Read it all first:** the whole ask, the brand's files, the product itself. A rich brief says who the film is
   for, the feeling, a picture they already see, camera moves, the moments that matter and what to avoid. List
   every idea in it at the top of the board, and before handing over check that each one is on screen or say why
   not.
2. **A thin ask gets a few questions, all at once.** "Make a launch video for this" leaves the film to chance.
   Ask, in one plain message, at most four questions that matter most for this film, each with your suggestion so
   one word answers it: who it is for and where it will be posted; what it should make them feel or do; the
   feature or moment to show; any look, sound or thing to avoid. If they say to just go, pick, say in a line each
   what you picked, and start.
3. **Offer the storyboard in one line:** "Want a storyboard first? You'd see every scene with its sound and could
   change any of them before the full film is made, or I can go straight to the film." With a yes, the full render
   waits until every scene is approved (`motion`, step 7). Without one, carry on.
4. **Then make a complete first cut** with the `editor` skill. State assumptions about format and length instead of
   making them approval gates, and stop only where a step needs permission: paid production or publishing.

Ask in plain text in the chat; nothing here needs a special question tool, so it works the same in any agent.

### A weak ask beside a strong one

Weak: "Make a launch video for my notes app."

Strong: "A 40 second launch film for Tidewater, a notes app that works offline, for people who write on trains
and planes. Open on a phone in a dark train carriage, a list being typed as the tunnel lights pass. Then the same
list on a laptop at home, someone adds a line, and the old way one copy would wipe out the other. Show the merge
really happening: the two lists slide together line by line and the one real clash is shown, not hidden. End on
the list whole and the phone going back in a pocket. Calm, warm, paper and ink like our site, no neon, no stock
music. Our brand files are in /brand."

The second one names the viewer, the feeling, the opening picture, the camera's path, the moment that proves it,
the ending and what to avoid. Each of those becomes a decision the film no longer has to guess.

## The run

1. **Find the hero object.** One thing that exists in the product and could exist in a story. Render or screenshot
   the real one at full size, front and back if it has two. The film is built around this object.
2. **Write the beats** on the working board. Share for approval only in board-first mode or when a decision
   needs permission. Pick a move for each beat from `references/moves.md`,
   name the 3 to 5 **heroes** (the moments that land exactly on the music with the biggest sounds: usually the match
   cut, the payoff and the end card), and answer its five questions on the board. One possible structure for a long story-to-product film:

   | Time | Beat |
   |---|---|
   | 0 to 18 s | Cold open, 3 to 6 clips, letterboxed 2.39:1: the world, the detail, the subject growing until it fills the frame the product will match |
   | 18 s | The match cut: the object flat to camera, a bloom, the same object in the real UI |
   | 18 to 55 s | The real product in 3 to 5 shots, one caption each |
   | 55 to 65 s | A payoff on the beat (all the tiers, all the results, the before and after) |
   | 65 to 74 s | End card: the name, the install line or URL, one true fact |

   For a product reel, open on a real result or the action that creates it. Cut wide enough to understand
   the object, then follow one change through to its consequence. Use a coded intro (`intro` in `tl.json`)
   only when it leads the eye straight into that action. Save the before picture for a comparison.
3. **Stills** (`keyframes`): set the style on the first image and keep a lineup if people appear. Use approved brand
   and identity references when provided.
4. **Record the product** (`ui-reel`) while stills generate. The first take opens on the hero object at the size
   and place the last generated frame leaves it.
5. **Clips** (`clip-prompts`): one self-contained prompt per clip, generated at the model's shortest useful length
   and trimmed in the edit.
6. **Score** (`score`): choose the visible contacts that deserve a sound. Let the music carry the other
   cuts. Leave room around the clearest product sound, especially if it sells the action by itself.
7. **Cut** in Remotion with the reel template (the cold open goes in `tl.json` `opening`, the bars in `bars`, optional 3D staging, camera-tracked spotlights, and kinetic punch-cards via `MotionKit.tsx`), or render the product section on its own and let the person join it to their cold open in their editor (ask which before the last render). Build the bespoke 1920 x 1080 **Cover photo** (`Cover.tsx` / `npm run cover`) and embed it into every exported MP4 (`npm run embed`) so social feeds, chat apps, and file browsers show a crafted poster before play.
8. **Check & polish (two passes minimum)**: a storyboard of every take, `npm run check`, a contact sheet of the render, and full-size stills at every key beat and join (catching cropped text, misaligned spotlights, overlapping HUDs, or dead holds). Fix every visual or sync flaw, re-render, and re-check on the final file. Ask the five questions in `references/moves.md` again of what was rendered, and measure the finished render with `measure.py` (in `score`: every hero lands its hit, 12 to 16 dB of peak-to-loudness, a pace that suits the film) and `earshot critique` when available, then deliver.

## Deliver

- The master at the requested native aspect and frame rate (`bt709`, `+faststart`), with the standalone cover embedded in poster mode if supported. Use 1920 x 1080 at 60 fps as the landscape default. Verify a smaller preview against the destination’s actual upload budget.
- The standalone **Cover photo** PNG, composed for the film’s aspect.
- If the brief calls for other ratios, recompose from the same timeline. Move the camera targets and reflow type; never squash.
- A short GIF or WebP preview for READMEs when requested.
- For a person finishing in their own editor: the letterbox spec. Canvas 1920 x 1080; a 2.39:1 picture is 1920 x 804 with 138 px bars top (y 0 to 138) and bottom (y 942 to 1080). Keep the bars through the cold open and open them on the match cut; the reel template retracts its own bars from `tl.json` `bars`.
- If they post it: a short post in their own voice, the film attached, the link last.

## Rules

- **The product is real.** Every product frame is a recording of the real code. Never a mock-up, a redrawn UI or someone's private account. Demo data comes from a throwaway profile the film seeds itself.
- **Keep artwork separate from the opening shot.** Design a standalone cover around the subject. Embed it with
  `master --cover-mode poster` without changing frame zero. Hold a cover in the edit only if it is an intentional shot.
- **Change what the viewer sees, not just camera position.** Cut when a useful action, new information, or a stronger
  composition earns it. Hold still for a contact, result, or line of copy if stillness reads best. An unmotivated zoom
  does not add a beat.
- **Never waste screen time on obvious defaults.** Do not showcase assumed table-stakes behaviors (such as light/dark theme switching or basic theme matching) unless theming is the core product. Spend those seconds going deep on the flagship features that actually make viewers lean in.
- **People and characters.** A real person becomes a character only with their consent, from their own public avatar. A licensed character (a famous mascot) becomes an original lookalike; say why.
- **Every film gets its own music.** New key, tempo and instruments each time.
- **Test browsers are isolated.** Headless, muted, a throwaway profile, never the person's own browser.
- **Nothing goes public without a yes.** Posts, repos, uploads and forms are the person's call.
- **Exists early, then improves.** The whole film renders end to end before any one shot is polished. When a generated clip will not behave, hold its still with a slow push-in and move on.
