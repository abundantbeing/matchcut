# Changelog

## 0.3.0 (2026-12-31)

matchcut becomes a framework: an npm package, `matchcut`, that agents and people build films on, in any look a
brand calls for, with or without recorded footage or generated media. Nothing in it costs money or needs an account.

- **The engine (`matchcut`):** a light field (luminance, material and depth per cell) that worlds draw into and
  looks paint. Looks: `ascii` (glyphs matched to shape on edges, measured from the bundled Space Mono), `dither` and
  `pixel` (ordered and error diffusion), `halftone`, `lines` and `smooth` shaded 3D. Post: bloom, vignette, grain,
  scan lines, a cut flash and labels that knock back the light under them so copy reads over a busy world.
- **Worlds:** stars, a planet with procedural land, a lit city, ring and frame tunnels, a floor grid, particle
  swarms that fly into text or an image, shards, extruded words and marks, and a bounded raymarcher for any
  signed-distance object built from shapes and operators.
- **Camera:** a pinhole camera with aim, projection and rays, and moves named like film grammar (`push`, `dolly`,
  `orbitAround`, `craneBack`, `rushThrough`, `fall`, `follow`, `shake`), joined with `sequence`.
- **Film specs:** beats in seconds with their copy, look and hero moments; formats and platform limits and safe areas
  for X, LinkedIn, YouTube, Shorts, Reels, TikTok, Product Hunt and a site; `checkFilm` (cover first, a hook in the
  first 3 seconds, the brand shown, copy short and readable, no long holds, heroes on bar lines, ends on an action,
  platform format and length, words for muted autoplay) and `checkBrand` (contrast of ink and primary, a dark
  ground, accent and danger apart from the primary, a name and a mark). `beatAt` finds the beat under any frame.
- **The edit (`edit`, `filmEdit`):** shots join through real transitions instead of hard cuts: `iris`, `shape` (a
  mask such as the wordmark opens onto the next shot), `zoom` (the camera flies into the next frame), `glyph` (the
  picture breaks into characters that resolve as the next one), `wipe`, `whip`, `dissolve` and `cut`. A beat names how
  it leaves (`out`) and what carries across (`carries`); `checkFilm` warns on a join with no reason and fails a film
  where more than a third of the joins are hard cuts (`motivated-cuts`).
- **UI kit and type:** `text`, `panel`, `terminal` (typed lines with a cursor), `checklist`, `browser`, `button`,
  `pointer`, `counter`, `timecode`, `hud` and `morph`, drawn into the field so every look paints them. A type scale
  (`TYPE_RATIOS`, display to micro) keeps copy at least `head` size, which a test holds for the starter and the
  example. Space Grotesk ships as the display font next to Space Mono.
- **Sound brief:** `cuesFromFilm` and `matchcut cues` write `cues.json` for real music and sound design: the acts, a
  whoosh on each moving transition, a hit on every hero with a riser into the drop, and the lockup bell.
- **Temp score plan:** `scoreFromFilm` writes the code band's `score.json` from the beats, for timing a cut. The code
  band marks what it writes as a temp track and `master` refuses it unless `--allow-temp-score`.
- **Node (`matchcut/node`):** render a scene straight to H.264 with BT.709 colour through `@napi-rs/canvas`, contact
  sheets and stills, a brand scan of a repo or a URL, frame QA (a cover frame first, black, long holds, flashing,
  a flash that washes the blacks to grey, a fast pan that strobes, content on the edges, a camera inside a wall, loudness and true peak), and `master`: cover first, two-pass -14 LUFS
  and -1.5 dBTP, H.264 High and a phone copy at 720p or below that is never bigger than the master.
- **Remotion (`matchcut/remotion`, optional):** `LightCanvas`, `SafeArea` and `keepInside`, `GlassPanel`, `Pin3D`,
  `DecodeText`, `KineticLine`, `BeatSequence` and `useBeat`.
- **The `matchcut` command:** `doctor`, `new` (a starter driven by `film.json` and `brand.json`, with `--remotion` for
  the same shots in Remotion), `brand`, `check`, `cues`, `score` (a temp track plan that remembers past ones), `render`, `looks` (one frame in every
  look), `sheet`, `qa` and `master`.
- **From a prompt to an original film (`direct`, `matchcut direct`):** a concept names a prompt and beats as actions
  (calm, tension, impact, release, travel, transform, reveal, settle, lockup), each with a subject. The director
  draws two cards from a deck of ways to see a subject, times the beats, picks a named camera move per beat
  (`shotMove`: drift, orbit, crash-zoom, dutch, crane-back, rush-through, fly-by, shake and more) and a join per beat
  from the transitions that fit the two actions around it. The seed is mixed with the prompt, so every run and every
  prompt gives a different plan; the same seed gives the same plan back. Two beats of one subject join through a
  match, a zoom or a smash, never a reveal that needs a new picture. `onScreen` tells a join where the subject is.
- **Kinetic joins:** `smash`, `shockwave`, `shatter`, `warp`, `match`, `glitch` and `burn`, with speed ramps, zoom
  blur, a seamless whip smear and camera jolts. Every flash is scaled by the headroom the two shots leave, so a
  bright shot never blows out. `iris` and `wipe` snap open with a lit edge, and the iris pushes the next shot in.
- **Fracture world:** `rock` (a lit, cratered body whose cracks glow as they open), `fragments` and `debris` (the
  body breaks into cells that fly out, spin and cool), `shockRing` and a `flare` held to the frame.
- **`matchcut joins`:** stills across every join and a reading of each from the frames: flat, soft, washed or strong,
  with a hint when the next shot is still empty where a join reveals it. It fails a flat or washed join.
- **Examples from prompts:** `examples/moon` ("a moon exploding", smooth 3D), `examples/seed-city` ("a city grows
  from a single seed", dither) and `examples/message` ("a message crosses the world in an instant", ASCII).
- **Meshes (`lathe`, `relief`, `parseMesh`, `drawMesh`):** solids of revolution, masks carved into slabs, and OBJ,
  STL and PLY files, drawn with a depth buffer and lit by a key light and an off-axis back light for rims. A mesh
  becomes a point cloud (`samplePoints`) that scatters, flies in or morphs into another shape (`scatterCloud`,
  `morphCloud`, `pairClouds`), and can glow (`drawCloud` with `emissive`).
- **Depth:** `haze` thins the distance, `defocus` blurs by distance from a focal plane without letting a soft
  background bleed over a sharp edge, `graduate` darkens one side of the frame for copy, and `flare` and `shake`
  give a light behind the subject and a jolt on impact.
- **One type system (`typeSystem`):** every line of a film enters the same way (`wipe`, `rise` or `fade`), with
  staggered words and a hold long enough to read. Multi-line masks take a line height, alignment and rules.
  Fonts come from Fontsource npm packages under the OFL (`fontsource`, `useFonts`) and are never committed.
- **`continue` joins:** one unbroken take carries one beat into the next. `matchcut joins` reads it as seamless,
  or as a jump when the picture breaks.
- **Joins read more like an editor:** a single fully white frame fails as washed, because the smash now lights
  its flash from the subject (`radialFlash`) and keeps the frame's edges. A `match` keeps the frame alike on
  purpose, so it needs to stand out half as much as other joins.
- **`matchcut frames`:** stills of chosen frames, of every beat (`--beats`) or spread over the film (`--count`),
  without rendering video. `--raw` paints a shot with no join over it.
- **Examples from any subject:** `examples/hieroglyphs` ("The Voice of Stone", a carved eye that opens onto a
  wall of glyphs) and `examples/kings-and-queens` (colossal chess pieces, an eclipse, and a king that falls).
- **Skill reference:** `motion/references/subjects-and-meshes.md`: choosing a subject, meshes, lighting, depth,
  type, and the free 3D sources with their licences.
- **Photoreal product plates (`matchcut blender`, `plate`):** a studio kit for Blender (`matchcut_studio`, shipped
  in the package) builds a product from rounded boxes, cylinders and 3D type in glass, liquid, brushed metal and
  plastic, lights it with rim pairs, soft tops and reflector cards linked to the product alone so the floor stays
  clean, and moves the camera along eased paths. `matchcut blender` renders the scene into a folder of frames with
  Blender or a Python with `bpy`, and `doctor` reports which it found. `plate` draws those frames under a shot,
  `underlay` paints beneath a shot's look and `smooth({ over: true })` keeps what is already there.
- **`title`:** film type that comes into focus letter by letter from the middle out, or tracks in, rises or fades,
  holds sharp and leaves with a blur.
- **The `product-film` skill:** the object, studio light, camera moves, titles and render budget for launch and
  product films where the product is the hero, with references for studio light and product camera moves.
- **Full-length films:** `product-film/references/film-structure.md` is the shape of a 25 to 60 second launch or
  feature film: five acts (hook, tease, reveal, three proofs, payoff), the pace inside them and the rules that make
  them land. `matchcut blender --shot` renders one named shot of a scene into `plates/<shot>`, `wave()` is a
  material whose rings of light travel out from a centre, and a shot with `local: true` counts frames from its own
  start, so a film can cut between plates.
- **Films made of their brand:** `brand-kit` reads a whole design system into `brand.md` (colour shares, type, shape,
  material, voice, motion, what the brand never does) and derives the film's world from it, with the swap and sibling
  tests and a guide to drawing each material. `qa --brand brand.json` measures each brand colour's share of the
  finished film and warns when the ground is lost. `press` draws a printed brand in inks out of register over paper.
  `examples/night-rail` (two-ink print) and `examples/oddmorning` (soft 3D on a breakfast table, its own renderer in
  C++) are two teasers built this way, from their design systems alone, and share nothing.
- **Scores from public-domain recordings:** `skills/score/assets/sampler.py` plays CC0 recordings of real instruments
  and noises on a film's beats, fetches only the instruments it needs and corrects the octaves that sample names get
  wrong; the `score` skill chooses the band from the brand.
- **Page tours in one take:** `one-take` finds the joins inside a site's or app's own pages, holds the menu bar and
  page name still, and shows what a feature does rather than one effect standing in for it.
- **More checks:** `check` warns when a tempo's beat is not a whole number of frames, lint fails `Math.random` in a
  scene (`frames-repeat`) and `-shortest` beside a filter graph (`no-shortest-with-graph`), and `master` ends at the
  picture's length so it runs on ffmpeg 6.
- **The timed board:** `matchcut board` holds one still per shot for its length, with its name and timecode burned
  in, over a track, and writes the shot list beside it, so a film is timed to its music before motion is built.
  The `editor` skill runs a whole film around it: the brief, working back from the payoff, three openings,
  numbered cuts, a log of usable fragments, reading holds, note rounds and the handover.
- **Product example:** `examples/chip`, a 27 second launch for an invented chip whose lid lifts away as its cores
  light up.
- **Accent words:** a word between stars in a caption is set in the accent colour; `checkFilm` warns on a line
  with more than one (`one-accent`).
- **Proof that builds:** `counter` groups thousands, and `tracePath` draws a route or a graph line as far as `t`.
- **Crisp ink:** `inkPath` strokes a vector line on the canvas as far as `t`, for line art on paper shots.
- **Sculpted surfaces:** `heightfield` raises a surface from a height function (with `floor` to drop the flat
  ground), and `transformMesh` bends, stretches or places a mesh and relights it.
- **Sculpture from shapes:** `sdfMesh` turns any signed-distance shape into a closed, outward-facing mesh with
  smooth normals, and `ellipsoid` and `smoothSubtract` join the shape tools, for heads and statues that hold up
  close.
- **Nine new cards** for `direct()`: ask first, one true number, words made of the world, one sentence across the
  shots, too close, something we know, the evidence draws itself, ink on paper, and the same words with a new
  meaning.
- **Skill reference:** `motion/references/story-and-type.md`: story shapes, copy, pictures, and the pace, light and
  loudness measured across 39 current 45-second launch studies.
- **Skills:** `motion` (from a prompt to a film, joins, looks, camera and worlds, launch rules with their sources, and the free tools and their
  licences), `brand-kit` (read a real brand and check it), `deliver` (master, phone copies and frame QA), and a
  `matchcut` router that picks the path from what the person has: code only, recorded UI, generated stills or clips.
- **Cuts that read (`editor/references/cuts-that-read.md`):** what gets a cut approved: a
  locked list of approved copy (with its animation), liked moments and structure, diffed against every cut; a
  recipe for each kind of picture (one made asset per named subject, sameness shown through shared tells, screens
  that arrive on the beat and gather in depth, collages that zoom in and are flown through, a product's fix shown in
  steps, the name only at the start and the end); common problems and their fixes; and a true 60 fps master from a timeline
  written at 30 fps.
- **The `one-take` skill:** a film with no visible cuts, where something in every scene becomes the next: the chain of
  objects, joins that stay sharp, a question before each screen, a wall that shows the whole range, and the name and
  version as one lockup.
- **`qa` finds odd frames:** a single frame that matches neither the frame before nor the frame after, the usual fault
  when a scene starts a frame early at a join.
- **Works on Windows and macOS:** the Remotion starter no longer has two files whose names differ only by case, which
  made `Film` import the wrong one; the recorder's tests run on Windows; `no-case-twins` and a wider
  `import-by-file-url` keep both fixed.
- **`qa --require-audio` catches more cancelled mixes:** a mix that peaks below -40 dBTP in mono now fails (it was -50).
- **Quality gates:** run locally, with no hosted CI (a lint rule keeps workflow files out); lint rules for comments in every script, assistant
  attribution, private names, loudnorm defaults, unpinned Remotion, untagged RGB encodes, scripts that are not
  executable, a plugin manifest that drifts from the skills, plate shots that read the film frame
  (`plate-local-frames`) and post options that leave bloom at its default (`post-names-bloom`); tests that run the README example and check what the
  npm package ships.
- **`matchcut text`:** reads every line of type a frame draws, every 4th frame outside the joins, and fails a line
  held over another line for half a second or copy held off the frame. A card drawn over a line hides it, letters
  drawn one at a time read as one line, the glyphs a look paints are picture, and a word cut by the frame inside a
  zoomed world is framing. Lines too small for a phone are summed up as a warning. Its sheet boxes the clash in red.
  The motion and editor skills run it before every render; a test holds Autoplan to it.
- **Windows:** the tests, the commit check and the doctor run on Windows: film modules load by file URL, `npm` runs
  through a shell, the commit check needs no links or `npx`, tests draw with the bundled fonts as a render does, and
  `doctor` checks the Python that has the score's modules, or `MATCHCUT_PYTHON`, and says where it is. Lint rules
  (`import-by-file-url`, `windows-spawn`, `tests-draw-like-a-render`, `python-from-env`) keep each fix in place.
- **Storyboards (`matchcut storyboard`):** every beat of a film drafted at half size with its sound into one page in
  the brand's own colours and fonts, opened from disk with no account or server. Play a scene or the whole film,
  read what each scene shows, its words, its sound, why it is there and the fact behind it, approve it or ask for a
  change, and hand the notes back as text or `notes.md`. `--only` redoes the scenes that were marked and keeps the
  version before beside the new one; a change to the film's code redrafts every scene. The skills offer it in one
  line at the start and hold the full render until every scene is approved.
- **Scenes made from the product's real workings:** `motion/references/feature-scenes.md` is the method: read and
  run the feature first, the four moves (a moment the viewer knows, the loss, the real steps, the opening picture
  fixed), a broad feature in a few questions, words that are props, sound on contact, and a quick test. Two story
  shapes join the others: the missing answer, and then and now.
- **The facts behind a film:** a beat names the `source` of a number it shows, and `check` warns when one has none
  or when a line is said twice, then prints the film's words alone so the story can be read in order. Beats also
  carry a `name`, what they show (`shows`) and their `sound`. `matchcut facts v1.2.0..v1.3.0` reads a release's real
  commits, pull requests and people from git for a credits scene.
- **Briefing it well:** the README and the `matchcut` skill set a weak brief beside a strong one, say plainly that
  detail is what gets the best film, and have the agent ask a few questions with a suggestion each when a brief is
  thin, or pick and say what it picked when told to go.
- **Any agent:** `AGENTS.md` is the way in for an agent with no skills folder. The installers link the skills into
  the shared `~/.agents/skills` (read by Codex, Grok Build, Gemini CLI, GitHub Copilot, OpenCode, Amp, goose, Kiro,
  Factory and Devin) and into Claude Code, Hermes and Cline when they are present; `--targets` also names `grok`,
  `gemini`, `copilot`, `opencode`, `factory` and `kiro`. `install.ps1` knows every target `install.sh` does, and
  `doctor` finds the skills in each of them and checks for the canvas renderer. A lint rule holds every skill to the
  Agent Skills rules for its name and description. The README recommends a frontier model: Gemini 4 Neon, GPT-6.3
  Astra or Claude Opus 5.6.
- **`matchcut new --paint`:** a canvas film painted frame by frame, for flat, printed, paper and sticker looks, with
  its beats ready for the storyboard. Run from a clone, `new` points the project at that clone, so it installs before
  the package is on npm.
- **Smaller additions:** `master --lufs` sets the loudness target; `instagram` is a platform (the feed, in
  landscape, square or portrait); `board` boards a scene that paints its own frames from its beats; `render` can
  draft (`step`, `size`); `sampler.py list` names the folders of an instrument's recordings, a pattern finds the one
  subfolder that holds them, and a missing folder is said plainly.
- **Fixed:** `master` labelled every film BT.709 without converting a clip that came in unlabelled, so such clips
  played back with shifted colours; it now converts to the matrix it labels, and a lint rule requires the conversion
  wherever a file labels BT.709. `brand` reads a light site's own ground instead of forcing a dark one, reads colour
  tables and font names in brand notes and font shorthand, finds the name in brand notes or the page title, and says
  which colours are stand-ins and which brand colours have no role. `check` no longer fails on a brand that names no
  assets.
- **Changed:** ascii draws by density alone by default; outline glyphs on edges are opt-in (`edge: 0.25` to `0.4`)
  because below a cell of 20 they read as letter noise. The `score` skill puts real licensed music and recorded sound
  first, a produced song second, and the code band last, as a temp track. Node 22 or newer is required (Node 20 is
  past its end of life). The score and ui-reel scripts carry no
  comments; what they said is in `skills/score/references/scripts.md` and `skills/ui-reel/references/rig.md`.
  `./install.sh` is executable again and both installers print their help from code.

## 0.2.0 (2026-12-03)

- **Mandatory Cover photo system (`Cover.tsx`, `embed-cover.mjs`):** every film now ships with a bespoke 1920 x 1080 `Cover` composition (`npm run cover`), optional brief Frame-0 cover hold (`cover.hold`) that blooms into the intro, and `embed-cover.mjs` (`npm run embed`) to attach the poster directly into every exported MP4 via `ffmpeg -disposition:v:1 attached_pic -movflags +faststart`.
- **MotionKit primitives (`MotionKit.tsx`):** built-in studio motion-graphics components wired into `Reel.tsx` — `Stage3D` (3D perspective product planes with architectural grid depth, rim lighting, and directional whip-entry blur), `UiSpotlight` (camera-tracked glowing borders and hardware-pin labels locked in native footage coordinates), `KineticCard` (high-contrast editorial punch-cards with giant ghost numerals), `DepthCascade3D` (3D z-depth orbital showcases with smooth cinema depth-recede), and `OpticalBloom`.
- **Visual velocity & editorial discipline (`matchcut`, `references/moves.md`, `ui-reel`):** 3 to 5 second visual velocity standard (continuous directional motion, exponential landings, log-space zooms, zero dead holds), explicit two-pass full-size visual & join-frame inspection loop before shipping, and a rule against wasting runtime on obvious table-stakes defaults like theme switching.
- **Timeline validation (`check-tl.mjs`):** validates the required `cover` block, Frame-0 hold duration, `spotlights` bounds against shot times, and `kinetics` card durations alongside cut-then-travel, caption readability, and hero moment checks.
- **Earshot launch kit & listening critique (`score`, `doctor.mjs`):** documents the `earshot` 0.4 launch SFX kit workflow (bed-relative leveling via `bed_level`/`gain_db`/`place`, deep musical stop-downs before hero reveals, clean music-only endings) and automated `earshot critique` / `sheet` verification, with optional `earshot` detection in `scripts/doctor.mjs`.
- **Heroes:** a film names its 3 to 5 hero moments (`tl.json` `heroes`; by default the match cut, the `moment` and the end card). They land exactly on the music with the biggest sounds; every other cut is free to breathe. `song_fit.py` marks the heroes to move (a pickup on the "and" counts as landed) and flags only near misses among the other cuts; `check-tl.mjs` fails more than five or one outside the film.
- **score:** each hero gets a layered sound: the hit (or land) for the punch and a new `tail` role for the bloom (made by `make_kit.py`, two takes in the bundled kit, a prompt in `sfx_prompts.py`). Clicks, keys, ticks and short whooshes never play the same way twice: a different take, a little pitch and level, seeded (`cues.py --seed`, played by `score.py` as `"pitch"`). `cues.py` names any file heard more than 4 times in 30 s. `score.py` measures its own mix (BS.1770 loudness, true peak) and reports the peak-to-loudness ratio, aiming for 12 to 16 dB and saying how far to lower `rms_db` when the hits are squashed.
- **score:** `measure.py` measures the finished render (or its soundtrack) like a reference: pace in cuts per 10 s, loudness, true peak, headroom, each hero against the nearest sound that starts there, and the share of cuts on a sound against chance. `score.py` shares its meter. Effects now start 3 ms before their attack: some bundled clicks and the return key carried 50 to 160 ms of room noise first and played that late.
- **ui-reel:** the end-card mark lands a little past its size on the hit and settles (`land` in `Reel.tsx`), the film's one overshoot; `check-tl.mjs` fails a caption that leaves before it can be read (0.3 s to land, then 0.8 s or 0.18 s a word, whichever is longer).
- **matchcut:** `references/moves.md`, the house moves for each beat (cover photo, cold open, match cut, title intro, product, payoff, end card), five questions to ask of the beats and again of the render, and how to turn a film the person loves into something of our own.
- **examples/demo:** names its heroes; `score.json` cues regenerated with the tails and scatter. The committed `demo.mp4` keeps its original mix.

## 0.1.0 (2026-11-14)

- **matchcut:** the front door. Three films (product reel, matchcut film, story short), the beats, the run, delivery formats and the letterbox spec.
- **keyframes:** image prompting for film stills: seven style blocks (photoreal space, product hero, live action and more), a master prompt that ends on the match frame, composition rules, three-frame moves; notes for GPT Image, Midjourney, Flux, Gemini and Seedream.
- **clip-prompts:** the story-carrying prompt block, frame modes, lengths and a fixes table; guides for MiniMax, Grok, Seedance, Veo, Kling, Wan, Runway, Luma and LTX; a three-clip worked example.
- **ui-reel:** the slow-motion recorder (rAF on the slowed clock, navigation-safe, typing, phone takes, rehearsal runs), storyboards, the 60 fps encoder, and a Remotion template with a title intro made in code (dots that land as the wordmark, a cut line that splits it, then swirl into the product's first shape), an optional cold-open section, the virtual camera, captions, cut blooms, a phone frame, an end card with a mark and wordmark, and `check-tl.mjs` (run by `npm run check`), which fails a cut that lands on a camera still travelling to its subject.
- **score:** two ways to the music: the code band (an original soundtrack from score.json, nothing to sign up for), or a produced song from any music generator, with `song_prompt.py` writing the prompt from the film's timeline and mood (presets, one shape per tool) and `song_fit.py` measuring the tempo, bars and hits and lining the cuts up with the beats; `score.py` mixes either (`track`, `track_curve`, `fx_gain`) and falls back to the code band. Also `cues.py` placing a sound on every click, keystroke, cut, caption and the end card plus the story sounds a timeline lists (`sfx`), with a bundled effects kit (public-domain recordings and sounds made in code), `make_kit.py` to make a whole kit in code and `sfx_prompts.py` to prompt one from any sound-effect generator, the mix, and a voiceover mixer that works with a limited ffmpeg.
- **examples/demo:** Orbit, a mission-control app with a live Earth, a launch and a first-light image downlink, and the 36 second matchcut film made from it, opening on its own title intro. `scripts/doctor.mjs` checks a machine.
