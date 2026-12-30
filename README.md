<p align="center">
  <img src="docs/brand/icon.png" width="140" height="140" alt="The matchcut icon: a glass film frame cut diagonally, a painted sunset on one side and an app's interface on the other, with a holographic card crossing the cut">
</p>

<h1 align="center">
  <img src="docs/brand/wordmark.png" width="420" height="91" alt="matchcut">
</h1>

<p align="center">
  <b>A motion engine and agent skills for launch, feature and brand films that look made by a studio.</b><br>
  Worlds lit in 3D and drawn as ASCII, dither, halftone, scan lines or clean 3D, with a real camera and its own music.<br>
  Made in code alone, from your real product recorded at a smooth 60 fps, or from generated shots if you want a story.
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-111?style=flat" alt="MIT license"></a>
  <a href="#install-the-skills"><img src="https://img.shields.io/badge/Agent_Skills-compatible-111?style=flat" alt="Agent Skills compatible"></a>
  <a href="#install-the-skills"><img src="https://img.shields.io/badge/Hermes_%2F_Claude_Code_%2F_Codex_%2F_Grok_Build-install-3D5BFF?style=flat" alt="Install for Hermes, Claude Code, Codex, Grok Build or any agent"></a>
  <a href="skills/clip-prompts/references/models"><img src="https://img.shields.io/badge/video_models-9-111?style=flat" alt="9 video model guides"></a>
</p>

<p align="center">
  <a href="https://github.com/abundantbeing/matchcut/releases/download/v0.1.0/demo.mp4"><img src="docs/media/demo.webp" width="800" alt="A 36-second matchcut film: INTRODUCING, then thousands of dots fly in and land as the matchcut wordmark, a line of light cuts the word in two, and its dots swirl into a mission-control app as they lock into a live globe; the dashboard glides in, a satellite is named, its pad locks and ignites, it arcs into orbit, its first photo of a river delta downlinks line by line and opens full screen, then the matchcut end card"></a><br>
  <sub>Made with matchcut from the demo app in <a href="examples/demo">examples/demo</a>: a title intro whose dots match-cut into the app's live globe, then real footage of a launch and its first photo, its own song and a sound on every click, key, lock and liftoff. Click for the MP4 with sound.</sub>
</p>

---

Ask a coding agent for a product video and you usually get one of two things: a screen recording with zooms, or
motion graphics that look like a slide deck. matchcut gives your agent the way a small studio works instead.

- **Films made in code, in any look.** The [`matchcut`](packages/matchcut) package lights a 3D world (stars, a
  planet, a city, tunnels, particle swarms that fly into your name, your logo extruded, any shape you can write as a
  distance field) and paints it as ASCII, dither, pixel, halftone, scan lines or clean shaded 3D. A real camera moves
  through it with film grammar: push, dolly, orbit, crane back, rush through, fall. Shots join through
  transitions that carry something across: an iris, the wordmark opening onto the next shot, a fly into the next
  frame, the picture breaking into glyphs. A film is a short spec of beats, and the same package checks it against
  launch-film rules, writes the cue sheet for its sound, renders it with ffmpeg, checks every
  frame and masters it for X, LinkedIn, YouTube, Shorts, Reels and TikTok. Free, MIT, no account.
- **The real product, filmed properly.** A headless recorder slows the page's clocks while it records, so every
  frame of every animation lands: 60 fps footage at twice the resolution, the cursor redrawn crisp, demo data that
  is never your real account.
- **A virtual camera & MotionKit.** The edit lifts real UI into 3D perspective planes (`Stage3D`), locks camera-tracked `UiSpotlight` callouts directly onto native UI bounds, punctuates drops with `KineticCard` punch-cards and `DepthCascade3D` showcases, pushes into what changes in log space, and keeps visual velocity high every 3 to 5 seconds (`npm run check` catches cuts that travel, captions too short to read, and missing cover metadata). One timeline file drives the picture, the captions and the music.
- **Mandatory Cover photo.** Every film builds a bespoke 1920 x 1080 `Cover` composition (`Cover.tsx` / `npm run cover`), saves it as a standalone PNG, embeds it straight into every exported MP4 (`npm run embed` via `attached_pic`), and can bloom out of it on Frame 0 so social feeds and players show a studio poster before play.
- **A story, if you want one.** Stills from any image model with a cast that stays the same shot after shot, clips
  from any video model with prompts that carry the whole story, and the match cut: an object from the story lands
  flat to camera and the next frame is the same object alive in your app.
- **Sound that sounds made.** Real licensed music and recorded sound design, cut to a cue sheet the film writes
  (`matchcut cues`: whooshes on the moves, hits on the heroes, a riser into the drop, the lockup bell). Or, if you
  have a music generator (ElevenLabs Music, Suno, Udio, Stable Audio and others), a prompt written from your film's
  own timeline and mood, then the film's three to five hero moments landed on its beats. Choices checked with a
  local `earshot` (realness, sync against the cues, a critique against launch films); a mix measured for loudness
  and headroom, every sound starting on its frame, and a trailer voiceover if you want one. A code-made band exists
  to time a rough cut, and `master` refuses to ship it.

## Watch what Match Cut makes

Three different jobs, three finished films. Click a preview for the full MP4 with sound.

| Product launch | Feature launch | Developer tool |
| --- | --- | --- |
| [![Tern fold-flat tray](examples/launch-cuts/tern/poster.webp)](examples/launch-cuts/tern/review.mp4?raw=true) | [![Splitline lap-time comparison](examples/launch-cuts/splitline/poster.webp)](examples/launch-cuts/splitline/review.mp4?raw=true) | [![Isofold contour lines](docs/media/isofold-preview.webp)](examples/launch-cuts/screening/isofold/review.mp4?raw=true) |
| **Tern** · Follow a tray from clasp to fold. | **Splitline** · See where a faster lap earns its time. | **Isofold** · Turn an elevation CSV into a contour map. |

**[Explore all 18 films](examples/launch-cuts)** · Seven include editable beat plans and runnable production examples.

## Start a film in code

`matchcut new` writes a film project: the beats in `film.json`, the brand in `brand.json` and the camera and worlds
in `shots.mjs`. Add `--remotion` for a Remotion project instead. `matchcut brand` reads the real colours, fonts and
mark from a repo or a site, `check` holds the film to the launch-film rules, `qa` checks every rendered frame, and
`master` sets the delivery loudness. Use poster mode to attach cover art without delaying the first shot.

matchcut is not on npm yet. Run it from a clone: `npx matchcut` works inside the clone and inside a project made
from it, and not in an empty folder.

```bash
git clone https://github.com/abundantbeing/matchcut.git
cd matchcut && npm ci && npm run build
npx matchcut new ../my-film           # the project points back at this clone
cd ../my-film && npm install
npx matchcut brand ../my-app
npm run check
npm run render && npm run qa
npx matchcut master --video out/film.mp4 --audio soundtrack.wav --cover out/frame-00015.png --cover-mode poster
```

Start from an idea instead of a product, and the director plans an original film for it: two cards that change how
the subject is seen, a camera move per beat and a join per beat that fits what happens on screen, different on every
seed. `joins` then reads every join from the frames and fails one that lands flat or blows out.

```bash
npx matchcut direct concept.json      # "a moon exploding": cards, timings, camera moves and joins
npx matchcut joins film.mjs           # stills across every join and how hard each one lands
npx matchcut text film.mjs            # every line of type: none held on another, none off the frame
```

[examples/moon](examples/moon), [examples/seed-city](examples/seed-city) and [examples/message](examples/message)
are three prompts built this way in three looks. The subject can be anything:
[examples/hieroglyphs](examples/hieroglyphs) carves an eye into stone and flies down a corridor of glyphs, and
[examples/kings-and-queens](examples/kings-and-queens) lights colossal chess pieces against an eclipse until the
king falls. Both are lit meshes with depth of field and one type system, built from shapes made in code.

For a product that has to look photographed, Blender renders the plate and matchcut does the rest. `matchcut blender`
runs a scene built with the bundled studio kit into a folder of frames, `plate` draws those frames under a shot, and
`title` brings film type into focus over them. [examples/chip](examples/chip) cuts a 27 second launch for a chip
whose lid lifts away as its cores light up, in five acts: a hook, the tension, the reveal, three proofs and the
payoff.

```bash
npx matchcut doctor                                   # finds Blender, or a Python with pip install bpy
npx matchcut blender scene.py --out plates/hero       # the photoreal plate, frame by frame
npx matchcut render film.mjs --out out/film.mp4       # titles, grade and lockup over it
```

A film is made of its brand, not about it. `brand-kit` reads a brand's whole design system into `brand.md` and
derives the film's world from it, so two brands never get the same film in different colours. These two teasers
were each made from a `DESIGN.md` alone, and share nothing:

| [![Halsey Night Rail](examples/night-rail/poster.webp)](examples/night-rail/review.mp4?raw=true) | [![Oddmorning](examples/oddmorning/poster.webp)](examples/oddmorning/review.mp4?raw=true) |
| --- | --- |
| [**Halsey Night Rail**](examples/night-rail) · A sleeper train that prints everything it makes, so the film is two inks on paper (`press`), riding one horizon line from 21:40 to the sea. | [**Oddmorning**](examples/oddmorning) · A breakfast box in a low morning sun, so the film is one take along a table, drawn by its own small renderer in C++. |

Both are scored from public-domain recordings with the `score` skill's sampler, and `matchcut qa --brand brand.json`
measures each brand colour's share of the finished film.

The package's own [README](packages/matchcut/README.md) has the engine, a scene in 20 lines and every command.

## Install the skills

matchcut is skills and a Node package. Anything it does runs from a shell and files, so it works in any coding
agent: Hermes Agent, Claude Code, Codex, Grok Build, Gemini CLI, GitHub Copilot, OpenCode, Cline and the rest.

**Clone and link** (a `git pull` updates every agent at once):

```bash
git clone https://github.com/abundantbeing/matchcut.git
cd matchcut
./install.sh            # macOS and Linux
./install.ps1           # Windows PowerShell
node scripts/doctor.mjs # says what is missing and what each piece is for
```

The installer links every skill into the shared `~/.agents/skills` folder, and into Claude Code, Hermes and Cline
when they are on the computer. `--targets` picks the places by name:

| Target | Folder | Read by |
|---|---|---|
| `agents` | `~/.agents/skills` | Codex, Grok Build, Gemini CLI, GitHub Copilot, OpenCode, Amp, goose, Kiro, Factory Droid, Devin |
| `claude` | `~/.claude/skills` (or `$CLAUDE_CONFIG_DIR/skills`) | Claude Code, and OpenCode, Amp, goose and Grok Build's Agents Window too |
| `hermes` | `~/.hermes/skills/media` (or `$HERMES_HOME`) | Hermes Agent |
| `cline` | `~/.cline/skills` | Cline |
| `grok`, `gemini`, `copilot`, `opencode`, `factory`, `kiro` | each tool's own folder | that tool alone |

`--only motion,deliver` picks the skills, `--dest <folder>` links into any folder, `--list` shows them and
`--uninstall` takes the links out again, from the old `~/.codex/skills` too. On Windows the same flags are
`-Targets`, `-Only`, `-Dest`, `-List`, `-Uninstall` and `-Help`.

**Any agent, with the skills CLI:** `npx skills add abundantbeing/matchcut --skill '*' -g`

**Claude Code plugin:** `/plugin marketplace add abundantbeing/matchcut`, then `/plugin install matchcut@matchcut`

**An agent with no skills folder:** paste this to it.

> Clone https://github.com/abundantbeing/matchcut, read its AGENTS.md and follow it to make my film: (your brief)

Each agent's folder follows that tool's own documentation as of December 2026. They were not all run here,
so tell us in an issue if one of them looks off.

matchcut runs on any model your agent uses. For the best films, use a frontier model: Gemini 4 Neon, GPT-6.3 Astra
or Claude Opus 5.6.

## Use it

The film can only be as good as what your agent knows about it. Detail is what gets the best result: who the film
is for, the feeling, a picture you already see, how the camera moves, the moment that proves it, how it ends and
what to avoid. Give it the brand's files and the product too.

> Weak: Make a launch video for my notes app.

> Strong: A 40 second launch film for Tidewater, a notes app that works offline, for people who write on trains and
> planes. Open on a phone in a dark train carriage, a list being typed as the tunnel lights pass. Then the same list
> on a laptop at home: someone adds a line, and the old way one copy would wipe out the other. Show the merge
> really happening, the two lists sliding together line by line and the one real clash shown, not hidden. End on
> the list whole and the phone going back in a pocket. Calm, warm, paper and ink like our site, no neon, no stock
> music. Our brand files are in /brand.

When the brief is short, the agent asks the few questions that matter most for that film, each with a suggestion,
and if you say "just go" it picks, tells you what it picked and starts.

> Turn my finished site into a 20 second reel for X, with a vertical cut. The hero is the pricing slider; end on the
> sign-up line.

> Make a 60 second launch film: a photoreal cold open of a city at night that ends on one lit window, then match-cut
> into the same window on our live map. Write me the image prompts and the clip prompts; I'll generate them myself.

### Direct it with a storyboard

Ask for a storyboard and you see the film before it is made in full. `npx matchcut storyboard film.mjs --audio
out/score.wav --brand brand.json` drafts every scene with its sound into one page in the brand's own colours. It
opens from disk in any browser, with no account and no server. Play one scene or the whole film, read what each
scene shows, its words, its sound and the fact behind it, approve it or ask for a change, and hand your notes back
to your agent as text or `notes.md`. A scene that is redone shows its new version beside the one before, and the
full film is rendered once every scene is approved.

<p align="center"><img src="docs/media/storyboard.webp" width="760" alt="A storyboard page in an invented kitchen app's colours: a scene's draft clip of sulking food with red countdown tags beside its name, its line with the accent words in the brand's green, what it shows, its sound, and Approve and Ask for a change with a note typed in"></p>

## The skills

| Skill | What it does |
|---|---|
| [`matchcut`](skills/matchcut/SKILL.md) | Start here. Picks the film (product reel, matchcut film, story short), writes the beats, enforces bespoke Cover photos and 3-5 s visual velocity, runs the two-pass polish loop, delivers the master, a phone preview, social cuts and a letterbox spec |
| [`editor`](skills/editor/SKILL.md) | Runs a whole film as its editor: the brief, working back from the payoff, three openings tried before one is chosen, a timed board cut to the music before motion (`matchcut board`), stable shot names and numbered cuts, a log of usable fragments, reading holds checked muted at phone size, note rounds that leave locked parts alone, and a handover that says what could not be checked |
| [`motion`](skills/motion/SKILL.md) | Films made in code with the `matchcut` package, for any brand, with or without footage, music or image generation: picks a look that fits the brand and the feature (ASCII, dither, halftone, pixel, scan lines, clean 3D), builds the worlds and the camera moves, writes the beats and checks every frame |
| [`brand-kit`](skills/brand-kit/SKILL.md) | Reads the real brand from a repo or a site into `brand.json` and its whole design system into `brand.md` (colour shares, type, shape, material, voice, motion, what it never does), derives the film's world from it so no two brands get the same film, checks contrast, and fills the gaps honestly |
| [`deliver`](skills/deliver/SKILL.md) | Masters a rendered film: the cover frame first, -14 LUFS, H.264 with BT.709 colour for each platform, a phone copy, frame QA (black openings, frozen holds, fast pans, flashing, washed-out hits, the edges, walls, loudness) and contact sheets |
| [`keyframes`](skills/keyframes/SKILL.md) | Image prompts for film stills: style blocks that read as a real medium, a cast line-up first, composition rules, the hero object, three-frame moves for video models. Notes for GPT Image, Midjourney, Flux, Gemini and Seedream |
| [`clip-prompts`](skills/clip-prompts/SKILL.md) | Video prompts that carry the whole story, first and last frames, lengths, and a table of fixes for extra limbs, duplicate characters, morphs and warped text. Guides for MiniMax, Grok, Seedance, Veo, Kling, Wan, Runway, Luma and LTX |
| [`ui-reel`](skills/ui-reel/SKILL.md) | The recorder (slow-motion capture, 60 fps, redrawn cursor, phone takes, storyboards, rehearsal runs) and a Remotion template with `Cover.tsx` + `embed-cover.mjs`, `MotionKit.tsx` (`Stage3D`, `UiSpotlight`, `KineticCard`, `DepthCascade3D`), a title intro made in code, the virtual camera, captions, cut blooms, a phone frame, an end card and a timeline check |
| [`product-film`](skills/product-film/SKILL.md) | Launch and product films where the product is the hero: builds the object in Blender with the studio kit (glass, liquid, brushed metal, plastic, 3D type), lights it like a studio set with light linking, moves the camera like a motion-control rig, renders a plate and lays crisp titles, grade and the lockup over it with matchcut |
| [`one-take`](skills/one-take/SKILL.md) | A film with no visible cuts, where something in every scene becomes the next one: the chain of objects written first, how to build and vary the joins, a question before each screen, a few examples shown deeply and then all of them on one wall, a name and version that sit together, and common problems with their fixes; site and app tours where each page becomes the next, with the menu bar and page name held still |
| [`score`](skills/score/SKILL.md) | Real licensed music and recorded sound on the film's cue sheet, or a song prompt for any music generator written from the film's timeline and mood plus a fitter that lands the hero moments on its beats; a code band only as a temp track; effects timed to visible actions (bundled kit, generated prompts, or `earshot` 0.4 launch kits with stop-down breaths and listening critique); a mix measured for headroom, a measure of the finished render, a voiceover; a score played in code from public-domain recordings of real instruments, the band chosen from the brand |

## Why films go wrong, and what catches it

| What you see | Why | Caught by |
|---|---|---|
| Choppy screen recording, animations skipped | The capture cannot keep up with the page | The slow-motion recorder (`ui-reel`) |
| Soft, blurry zooms | Recording at screen resolution | Device scale 2 footage (`ui-reel`) |
| A floating, drifting camera | Keyframes without a job | One push per shot, eased, zoom in log space (`ui-reel`) |
| Cuts that jolt | Hard cuts between unrelated frames | Transitions that carry something across, `checkFilm`'s `motivated-cuts` (`motion`); blur and bloom over every cut, the match cut (`ui-reel`) |
| Characters change between shots | Each image prompt starts from scratch | One master prompt, a line-up first (`keyframes`) |
| Generic AI-illustration look | No medium named | Style blocks with named works and rules (`keyframes`) |
| Extra arms, duplicate people, melting bodies | Video models inventing what the still never showed | Single-image clips, LOCKED lines, cuts on motion (`clip-prompts`) |
| Music that sounds generated or fights the cut | Synthesized beds, or a track written for something else | Real music fitted to the cut, the hero moments moved onto its beats, a temp score refused at master (`score`, `deliver`) |
| A seamless move that stutters for one frame | One scene drawn a frame early or late at a join | `odd-frames` in `matchcut qa` (`deliver`) |
| Copy too small to read on a phone | Body text sizes in a film | The type scale, at least `head` size for copy, held by a test (`motion`) |
| One line of text sitting on another, or copy cut by the frame | Type laid by hand over moving interface or a camera move | `matchcut text` reads every line a frame draws and fails a held clash (`motion`, `editor`) |
| A transition that leads to nothing | Cutting wide, then panning to the subject | Cut into the action; `check-tl.mjs` fails the edit (`ui-reel`) |

## What it needs

| For | Needs |
|---|---|
| Prompting only (`keyframes`, `clip-prompts`) | Nothing. Your image and video models of choice |
| Films made in code (`motion`, `deliver`) | Node 22+ and ffmpeg. `npm ci` in the clone brings the canvas renderer |
| Product plates (`product-film`) | Blender 4.2+ on PATH, or Python with `pip install bpy`. Free; a GPU is faster but a CPU works |
| Recording (`ui-reel`) | Node 22+, Chrome for Testing, Python 3.9+ with Pillow, ffmpeg |
| The film | Remotion 4 (`npm install` in `templates/reel`) |
| Music | Python with numpy, scipy and soundfile (and ffmpeg to mix in a produced song) |

## Examples

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="https://github.com/abundantbeing/matchcut/releases/download/v0.1.0/trophy-room-reel.mp4"><img src="docs/media/trophy-room-reel.webp" alt="The Hermes Trophy Room reel: a holographic trophy card tilts and flips in the real plugin, the trophy gallery, a live unlock, the share card, and five cards slamming in from Copper to Olympian"></a>
      <br><b>Hermes Trophy Room</b>: the real-product half of a hackathon film. A holographic trophy card tilts and flips in the live plugin, then the gallery, a live unlock, sharing and a tier ladder on the beat. 56 s, sound.
    </td>
    <td width="50%" valign="top">
      <a href="https://github.com/abundantbeing/matchcut/releases/download/v0.1.0/demo.mp4"><img src="docs/media/demo.webp" alt="The matchcut demo film"></a>
      <br><b>Orbit</b> (<a href="examples/demo">examples/demo</a>): mission control for a satellite fleet. A live Earth, a launch with an ignition lock on the pad, and the first photo coming down line by line. A title intro made in code, three recorded takes, a produced song mixed by <code>score.json</code> and 40 sound cues placed by <code>cues.py</code>. 36 s, sound.
    </td>
  </tr>
</table>

Click a preview for the full film with sound; the MP4s are attached to the [v0.1.0 release](https://github.com/abundantbeing/matchcut/releases/tag/v0.1.0).

[**All 18 launch cuts with sound**](examples/launch-cuts), with editable beat plans and production examples
for seven of the films.

## Licence

MIT licence, see [LICENSE](LICENSE).
