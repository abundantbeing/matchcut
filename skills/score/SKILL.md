---
name: score
description: Use when a launch, feature, product or brand film needs sound - real licensed music and recorded sound design cut to the film's cue sheet (`matchcut cues`), a produced song from any music generator (ElevenLabs Music, Suno, Udio, Stable Audio, Lyria...) written from the timeline and fitted to the cut, sound effects on moves, hits and the lockup, a clear mix at a known loudness, or a trailer voiceover laid over a finished video. Also use to score a film from free public-domain recordings of real instruments and noises, placed in code on the picture's exact beats and cuts, with the band chosen from the brand's material, place and voice. Also use when music fights the picture, the soundtrack sounds cheap or synthetic, the mix is muddy, the level drops after a cut, or a voiceover has to be added fast with a limited ffmpeg.
---

# score

Sound decides whether a film feels made or generated. A viewer forgives plain picture over a great track and never
forgives the reverse. So the order is fixed:

- **A. Real music and recorded sound.** The default for anything that ships: a licensed track, or a score played
  from public-domain recordings of real instruments (D), placed on the picture in code.
- **B. A produced song** from a music generator the person already has, fitted to the cut.
- **C. The code band** (`score.py`): a temp track for timing the cut, never the soundtrack. Every file it writes
  carries a `.matchcut.json` sidecar marking it `temp`, and `matchcut master` refuses it unless you pass
  `--allow-temp-score` for a review copy. Do not show a film with the code band as if it were the score.

You cannot hear. Never say a track or a sound fits without a measurement behind it, and say what you measured.

## A. Real music and recorded sound

1. **Write the cue sheet.** `matchcut cues film.mjs --out cues.json` reads the beats and the edit: the acts, a
   whoosh on up to two moving transitions (zoom, shape, whip), a hit on each hero beat, a rise of up to
   three seconds for each hero starting at least two seconds in, and a bell 0.4 s into a branded close.
   Treat these as candidates. Keep the cues you choose in the sheet that `earshot timeline --cues` checks.
2. **Music.** A track the person owns or licenses for this use: a library they subscribe to, a commissioned piece,
   or a song from B. Pick by the film's mood and pace in their words, then fit the cut to the music, never the
   music to the cut (B, step 4 shows how with `song_fit.py`). Note the licence next to the file and keep licensed
   audio out of public repos.
3. **Sound design.** Pick the sound that explains the change on screen. For a clasp, line up the attack
   with first contact, then give the snap room in the arrangement. If the clasp already lands on a snare, try
   replacing that snare before stacking another hit. Keep a source and licence for each recording.
   Compare the same six seconds with contact sounds alone and with the full mix at matched loudness.
   Remove any sweep that hides the contact or suggests motion the picture never makes.
4. **Choose and check by measurement.** With `earshot` installed: rank candidates against a description, find the
   clean trim, and run `realness` on each trim (reject "likely code-synthesized"); `timeline` and `sheet` the
   mix against `cues.json`, then `critique` it against professional launch films. Without it, say plainly that the
   sound was not checked by ear, measure what you can (below) and leave the choice to the person.
5. Mix with `score.py` (`track` plus `fx`, see C's table) or any DAW, then measure the render and master it.

## B. A produced song (`assets/song_prompt.py`, `assets/song_fit.py`)

```bash
python assets/song_prompt.py film/src/tl.json --mood epic-tech [--breath 24.6-27.5] [--tool suno] [--out song-prompt.md]
# generate two takes in the person's tool, save them, then:
python assets/song_fit.py song.mp3 --tl film/src/tl.json
```

1. **Ask the mood in the person's words** and pick a preset or pass their words straight through: `epic-tech`,
   `calm-premium`, `bright-playful`, `warm-human`, `dark-intense`, `lofi-focus`, `luxury-sleek`, `retro-synth`,
   `orchestral-hero`. Match the product and the platform: a developer tool reads as `epic-tech` or `calm-premium`,
   a consumer app as `bright-playful` or `warm-human`, a finance or luxury product as `luxury-sleek`.
2. **The prompt carries the film's arc in seconds**, read from `tl.json`: a quiet build under the intro, an entrance
   when the product appears, a rise into the biggest moment (`"moment"` in `tl.json`, or the loudest hit), the full
   section, an optional breath, a last hit on the end card, a short ring-out. Electronic and trailer styles build to
   a drop; everything else swells. It prints one prompt per tool shape: a paragraph (ElevenLabs Music, Lyria,
   Beatoven, Soundraw, Mubert), section tags (Suno, Udio), a short style line with a set duration (Stable Audio),
   and a timed section plan for tools with an API that takes one.
3. **Generate two takes** and let the person choose by ear.
4. **Fit the cut to the song, never the song to the cut.** Models only roughly follow times. `song_fit.py` measures
   the tempo, beat grid, bar lines and strongest hits, puts the biggest moment on the nearest bar line (or `--at` to
   check a placement you chose, such as a strong pickup just before the bar), and lists every cut, the intro beats
   and the end card against the nearest beat. The heroes (`tl.json` `heroes`, 3 to 5 moments) must land: on a beat,
   or on the "and" between two as a pickup; move any marked MOVE IT. Every other cut is free. Leave it where the
   picture wants it, on a beat or clearly off one, and nudge only a near miss (0.06 to 0.12 s off), which reads as a
   slip. Then set `track` and `track_at` in `score.json`, run `cues.py` and `score.py` as usual, and measure the mix.
5. **Licence.** Keep the song out of public repos, and check the person's plan allows the use they have in mind
   (some free tiers are non-commercial or need a credit).

## C. The code band, for timing only (`assets/score.py`)

Use it to time a rough cut before the real track exists, or as the mixer for A and B (`track` and `fx`). Its own
band is synthesized and sounds it: a temp track, never the score.

```bash
matchcut score film.mjs --out score.json
python assets/score.py score.json --out temp/score.wav
```

`score.json` (see `examples/demo/score.json`):

| Key | Meaning |
|---|---|
| `total` | film length, seconds |
| `key`, `mode`, `bpm` | e.g. `"D"`, `"lydian"`, `120` (ionian, dorian, phrygian, lydian, mixolydian, aeolian) |
| `palette` | the riff's voice: `lyre` (plucked), `keys` (FM piano), `marimba`, `glass` (bells) |
| `progression` | chord roots as scale degrees, one per bar, e.g. `[0, 4, 5, 3]` |
| `sections` | `{from, to, energy}`; energy 0 pad only, 1 + riff, 2 + bass and light kit, 3 + full kit and lead |
| `hits` | big drums on cuts; `[time, gain]` for a softer one (keep intro hits under the payoff) |
| `stops` | a 0.2 s silence then a hit: put one right before the match cut or the biggest reveal |
| `risers` | `{to, dur}`: a rising sweep into a moment |
| `end` | the end card time: a hit, and without `finale` the resolve chord rings out from here |
| `finale` | optional: the band plays on under the end card and the last chord lands here, with a short ring-out (a film should end on a hit, not a long fade) |
| `fade`, `seed`, `fx_gain` | the final fade in seconds (1.2); the random seed; the level of every effect (raise it over a dense song) |
| `track`, `track_at`, `track_from`, `track_gain` | optional: a produced song instead of the code band (any file ffmpeg reads), placed at `track_at` s of the film from `track_from` s into the song, shaped by `track_curve` (`[[s, dB], ...]`, e.g. lift a quiet outro under the end card); the sections, hits and risers are then ignored and the effects mix on top; a missing file falls back to the code band |
| `fx` | recorded effects `{file, t, gain}` relative to score.json |

Pick a new key, tempo and palette for every film and keep a list of what earlier films used. A tempo whose bar
divides the film's sections makes the cut easy (120 BPM: 2 s bars; 96 BPM: 2.5 s bars). Shape it to the picture:
sparse under an intro, a stop before the match cut, the band on the product, a break for the payoff, the
band under the end card and a last chord that lands. Never cut the song short; let the end resolve. Then measure it
(below).

## D. A score played from public-domain recordings (`assets/sampler.py`)

A film for a tea house and a film for a racing game must not share a drum kit. Choose the band from the subject, then
place every note and noise on its frame. The recordings come from the Versilian Community Sample Library (VCSL), about
90 real instruments released under CC0: free for any use, nothing to credit, safe in a public repo's build.

1. **Choose the band.** Every row needs a reason from the brand (its `brand.md` and world sheet):

   | Choice | Ask | How far it can go |
   |---|---|---|
   | lead | what is the thing made of? | wood: marimba, woodblock. Metal: vibraphone, brake drum. Air: recorder, organ. String: harp, piano |
   | ground | what holds it up? | a bass note, a held organ chord, a drone, a room, nothing |
   | pulse | does it have one? | claps, shaker, a kick, a train on a rail joint, a clock, breath, or none |
   | noises | what do you really hear there? | paper, cups, doors, keys, steps, water |
   | tempo | how fast do they talk? | 60 calm, 84 walking, 104 cheerful, 128 dance, 160 racing, with a whole number of frames in a beat (`check` warns otherwise) |
   | harmony | how do they feel? | major and open, minor, two chords that never resolve, one note |
   | room | where are we? | dry and close, a small wooden room, a station hall |

   Cross out what you would use for anything (four-on-the-floor kick, a breakbeat loop, a dark synth bass, a glass
   pad, a reversed cymbal into a boom) and bring one back only if the subject asks for it. A noise the library lacks
   can often be made from what it has: a brake drum at half speed is a rail joint, a cajon at 0.8 a box landing, two
   wood clicks 20 ms apart a crack, a fast small shaker above 4 kHz a sizzle, one ratchet crank a switch.

2. **Fetch only what it plays.** `python assets/sampler.py fetch vcsl "Idiophones/Struck Idiophones/Marimba" ...`
   clones the library's index once and checks out the named folders. `git -C vcsl ls-tree -r --name-only HEAD`
   lists every file without downloading any (leave out `-l`, which fetches each file to measure it). Most instruments keep a subfolder per playing style (`Pipe Organ/Quiet`, `Claves/Legacy`):
   `python sampler.py list vcsl organ` names every folder that holds recordings, and a pattern names one of them.
   Keep `vcsl/` out of the repo.
3. **Write the score in code** with `Score` from `sampler.py`. It reads the times the picture reads (`times.json`,
   every moment named once, in beats), so both move together:

   ```python
   from sampler import Score
   s = Score(bpm=100, seconds=15)
   bells = s.instrument('vcsl/Idiophones/Struck Idiophones/Vibraphone/Hard Mallets/*.wav', octave=1)
   s.tune(bells)
   s.note('lead', bells, 3 * s.beat, 'D5', .6, length=2, fade_out=1)
   s.put('hits', 'vcsl/Idiophones/Struck Idiophones/Cajon/Cajon_hit1_f_rr1.wav', 4 * s.beat, .9)
   s.silence(5.8 * s.beat, 6 * s.beat)
   s.mix('out/score.wav', {'lead': 1, 'hits': .9}, room=.1, decay=.8)
   ```

   File names carry the pitch, and **the octave in a name is not to be trusted**: VCSL's marimba, vibraphone, xylophone,
   glockenspiel, upright piano, hand chimes, strumstick and organ sound an octave above their names. `tune` prints which octave each sample really
   is, and `instrument(..., octave=1)` corrects it. Every file is scaled to the same peak, so set levels by hand:
   held sounds start at a quarter of the hits. Give every ringing note a `length`, or they pile up into a drone.
4. **Place it to the picture,** in this order: each thing that lands, stops, opens or appears gets its own noise on
   the frame it **lands**, small things small sounds, panned where they are; a phrase starts where a scene starts and
   the biggest chord change sits on the biggest picture change; a short silence before the main moment
   (`s.silence`) does more than a bigger hit; no sample plays the same way twice (another take, a little pitch or
   level); the last sound rings out in its own room, and the logo's sound is playable on the film's own lead.
5. **Check it.** Mix once with only the noises and compare their onsets with `times.json`: more than 30 ms late is
   a miss (`examples/oddmorning/hits.py` does this). `matchcut master` brings it to -14 LUFS; quieter brands can sit
   at -16. The sibling test holds for sound too: if this score would fit the last film you made, the band is wrong.

`examples/night-rail` (rail joints, a small pipe organ, a vibraphone station chime) and `examples/oddmorning` (a
strumstick, a wooden box, wood knocks, a sizzling pan) are scored this way, from the same library, and share nothing.

## Effects (`assets/cues.py`, `assets/kit`, `assets/make_kit.py`, `assets/sfx_prompts.py`)

Placed by the picture's own events. Prefer recordings; a sound made in code ships only after `earshot realness`
reads it as real, and the made-in-code kit is for temp mixes.

```bash
python assets/cues.py film/src/tl.json film/public/scenes --into score.json          # the bundled kit
python assets/cues.py film/src/tl.json film/public/scenes kit/ --into score.json     # your kit first, bundled fills gaps
```

It maps every press and keystroke in the takes into film time and lays a click or key on each, a whoosh into every
cut, a hit on the match cut, a tick as each caption lands and a land on the end card. Sounds the takes cannot show
(a lock, a launch, a download finishing) go in `tl.json` `sfx` as `{"t", "role", "gain"}` and land with the rest.
The demo film uses 43 cues.

- **Heroes get two layers.** On each hero moment the hit (or land) is the punch and a `tail` under it is the bloom:
  air and a soft glassy ring that hangs about 1.5 s. Only heroes get a tail and only hits carry sub, so the 3 to 5
  moments that matter sound bigger than everything else without the mix getting louder.
- **Nothing plays the same way twice.** Clicks, keys, ticks and short whooshes take a different file than last time,
  a few percent of pitch and up to 1.5 dB of level (`"pitch"` in each cue; `score.py` plays it), seeded with
  `--seed` so a re-run gives the same mix. `cues.py` ends by naming any file heard more than 4 times in 30 s: make
  more takes of that role.
- **Every sound lands on its frame.** Recordings often open on a breath of room noise (some bundled clicks carry
  50 to 160 ms of it). `score.py` starts each effect 3 ms before its attack, so a click is heard on the press, not
  a tenth of a second after it. Whooshes keep their lead: they are built to swell into the cut.

Three ways to the sounds, all named by role (`click_1.wav`, `key_4.wav`, `whoosh-short_2.wav`, `hit_1.wav`,
`tail_1.wav`, `land_1.wav`, `tick-crisp_1.wav`):

- **The bundled kit** (`assets/kit`, the default): public-domain recordings for clicks, keys, ticks and lands, and
  whooshes, hits and tails made in code, levelled to sit right at the gains `cues.py` uses. Nothing to download.
- **Made in code** (`make_kit.py kit/`): the whole kit synthesized, for a different character or a seed of its own.
  Whooshes and hits read as the real thing; keys and lands are thinner than recordings.
- **From a sound-effect generator** (`sfx_prompts.py --style cinematic --tl film/src/tl.json --out kit-prompts.md`):
  one prompt per role in the film's style (`clean-tech`, `warm`, `cinematic`, `playful` or your own words), with
  the length, the number of takes and the file names. Works with any text-to-sound tool. Save into `kit/`.
- **From `earshot` (`earshot kit`)**: when `earshot` is installed locally, initialize a launch kit tuned to the
  track's key (`earshot kit init --preset launch -o audio/kit.json`, `earshot kit render`, `earshot kit check`).
  Use `kit.bed_level`, `kit.gain_db`, and `kit.place` so every effect sits cleanly over the real music bed with
  exact onset/peak alignment, plus deep musical stop-downs (-12 to -20 dB for 0.3 to 0.45 s) right before hero
  reveals and a clean music-only ring-out under the end card (no jarring effects over the closing lockup).

Whooshes peak where the cut is: `cues.py` lays a short one 0.18 s and a long one 0.9 s before it, so a whoosh you
make or generate must be loudest at that point. Check the result against the picture before delivering.

## The mix

- `score.py` levels to -18 dB RMS by default (`rms_db` in score.json) under a -1.5 dBFS ceiling, which lands near
  -14 LUFS. A plan from `matchcut score` sets `rms_db` to -19, which keeps a hit-heavy film's hits clear of the
  ceiling; `master` brings it back to -14 LUFS. It measures itself: integrated loudness, true peak, and the
  **peak-to-loudness ratio**. That ratio is the room the hits have above the mix. Aim for 12 to 16 dB. Under 12
  the ceiling is eating the hits: lower `rms_db` (it says by how much) and they come back. Over 16 is a quiet, open mix, fine for a calm film. Louder is
  not better: platforms turn a loud film down to their level anyway, and a squashed one stays squashed. -14 LUFS is
  the loud end of the range, not a target to push to. Check it independently with
  `ffmpeg -af ebur128=peak=true`.
- You cannot hear it: measure. RMS per section, the level either side of every cut (a drop of several dB after the
  match cut means the band came in too thin), and the low end below 120 Hz against the mids. Say that you measured,
  not listened. Use a listening tool if one is available (`earshot critique out/film.mp4` checks realness `p_real`,
  loudness, true peak, LRA, spectral balance, stop-downs, salient hit density, and onset sync against reference
  launch films; `earshot sheet` renders an annotated timeline PNG).
- **Measure the render** before it goes out, the way a reference is measured:
  `python assets/measure.py out/film.mp4 --tl src/tl.json` (or the soundtrack wav before a render). It prints the
  pace (cuts per 10 s; brand launch films mostly sit at 0.5 to 4), loudness and true peak, the headroom, each hero
  against the nearest sound that starts there (more than a frame and a half off is a lost hit), and the share of
  cuts on a sound against what random cuts would score. Heroes landing is the rule; the share of the rest can sit
  near chance.

## Voiceover (`assets/voiceover_mix.py`)

1. Few words. A trailer open: "In a world where agents do all the work... nobody keeps score." Then "Until now."
   just before the match cut. Never narrate what a caption already says.
2. Generate with a deep trailer voice (ElevenLabs: a "movie trailer" library voice, a v3 or newer model with audio
   tags such as `[deep, slow, epic movie trailer]` and `...` for pauses). One take per line saves time.
3. Find the gaps between phrases (`ffmpeg -af silencedetect=n=-35dB:d=0.3`), then place each phrase:

```bash
python assets/voiceover_mix.py film.mp4 "film VO.mp4" vo.mp3:0-6.4@1.0 vo.mp3:6.9-8.7@15.9
```

It decodes with any ffmpeg (`FFMPEG` to pick one), mixes in numpy with a gentle duck under the voice, and copies
the picture untouched. Write next to the original, never over it.

What each script does, its flags and the facts behind its numbers are in `references/scripts.md`.
