# The score scripts

Every script in `assets/` reads and writes plain files, needs numpy, scipy and soundfile, and
finds ffmpeg through the `FFMPEG` variable when it needs one (default `ffmpeg`; `FFMPEG="npx remotion ffmpeg"`
works too). This page is what each one does and the facts its numbers rest on.

## score.py: the soundtrack, cut to the film's own timeline

```bash
python score.py score.json [--out public/audio/soundtrack.wav]
```

- **A. The code band** is the default and needs no account. `score.json` gives the key, tempo, palette and the
  sections in seconds, plus the moments that need a hit: cuts, a stop before the reveal, slams and the end card.
- **Palettes:** lyre (plucked), keys (FM piano), marimba and glass (bells).
- **Energy per section:**

  | Energy | What plays | Typical place |
  |---|---|---|
  | 0 | pad and drone | an intro, a held title |
  | 1 | adds the plucked or keyed riff | the first product shot |
  | 2 | adds bass and a light kit | the body of the film |
  | 3 | adds the full kit and the lead | the payoff |

- **Harmony:** a progression is scale degrees of chord roots, one per bar, and chords are stacked thirds in the mode.
  The riff is a list of (beat, degree) over two bars; the lead plays eighths. The resolve rings out as a wide chord
  and a rolled arpeggio.
- **Hits:** each is a time, or `[time, gain]` for a softer one. A stop is silence just before a reveal, then the hit.
  The end card lands the last chord; with a `finale` the band plays on and the last chord lands there instead.
- **B. A produced song:** `track` (any file ffmpeg reads) is placed at `track_at` seconds of the film, from
  `track_from` seconds into the song, and shaped by `track_curve`, a list of `[seconds, dB]` that can lift a quiet
  outro or dip under a voice. If the file is missing the code band plays, so a film always has music.
- **Effects:** `fx` lists recordings as `{"file": "kit/click.wav", "t": 12.3, "gain": 0.5, "pitch": 1.02}`, scaled by
  `fx_gain`. Pitch is a playback rate, as on a tape machine (1.03 is 3% higher and shorter).
- **Why effects start 3 ms early:** a recording often opens with a breath of room noise (some bundled clicks carry 50
  to 160 ms of it). Each effect starts 3 ms before its attack and only that noise fades in, so the sound lands on its
  frame. Whooshes and risers keep their lead, because they are built to swell into the moment.
- **Headroom:** hits need room above the mix. Brand films sit at about 12 to 16 dB peak-to-loudness. A lower number
  means the limiter ate the hits; a higher one is a calm mix, which is fine, because platforms turn quiet films up
  less than they turn loud ones down. The meter is shared with `measure.py`.
- A kit of licensed recordings stays out of public repos.

## cues.py: sound effects on the film's events

```bash
python cues.py film/src/tl.json film/public/scenes [kit/] > fx.json
python cues.py film/src/tl.json film/public/scenes [kit/] --into score.json
```

- It reads every shot in `tl.json` and maps each take's presses and keystrokes (`take.json`, from `take.mjs`) into
  film time through the shot's `t0` and `speed`.
- **What it lays:** a click on every press, a key on every keystroke, a whoosh into every cut, a hit on the match cut
  (a dissolve lands its hit where the timeline's `sfx` says), a tick when a caption lands and a land on the end card.
- **Story sounds** the takes cannot show (a countdown, a launch, a download finishing) come from `tl.json` `sfx`, each
  `{"t": seconds, "role": "hit", "gain": 0.6}` with a fallback list of roles for a kit that lacks the first.
- **Heroes:** `tl.json` `heroes` (3 to 5 moments; by default the match cut, the `moment` and the end card, the same
  default as `check-tl.mjs`, `song_fit.py` and `measure.py`) get the film's biggest sound in two layers on one frame:
  the hit or land for the punch and a tail for the bloom. A hero the timeline already gave a hit keeps it. Nothing
  else gets a tail, so the heroes stay special.
- **No two small sounds alike:** clicks, keys, ticks and short whooshes never use the same take twice in a row and
  vary by about 3.5% of pitch and up to 1.5 dB of level, so forty keystrokes are forty different keystrokes. `--seed`
  keeps a re-run the same.
- **Kits:** WAV files named by role (`click_1.wav`, `key_3.wav`, `whoosh-short_2.wav`, `hit_1.wav`, `land_1.wav`,
  `tick_1.wav`). A kit you give is used first and the bundled kit fills any role it lacks. A path on another Windows
  drive is handled.
- It ends with how often each file plays. A file heard more than 4 times in 30 s starts to sound like a loop, so
  make more takes with `make_kit.py` or `sfx_prompts.py`.

## make_kit.py: a sound-effect kit made in code

```bash
python make_kit.py kit/ [--seed 7] [--roles click,key,whoosh-short]
```

| Role | Sound |
|---|---|
| `click_N` | a crisp UI click (a press), with the plastic underneath |
| `key_N` | a soft laptop key, press and release |
| `key-return_N` | a heavier enter key |
| `tick_N` | a tiny bright interface tick |
| `tick-crisp_N` | a glassy caption tick |
| `whoosh-short_N` | air into a cut, peaking 0.18 s in |
| `whoosh-long_N` | a long rise into a big cut, peaking 0.9 s in |
| `hit_N` | a cinematic boom: sub drop, body and air |
| `land_N` | a soft deep thud as something settles |
| `tail_N` | the ring of a hero hit: air and a glassy chord detuned per side so it widens, about 1.5 s |

`cues.py` lays a whoosh 0.18 s (short) or 0.9 s (long) before the cut, so each whoosh peaks on the cut itself. Takes
spread evenly across the role's range. The bundled kit mixes public-domain recordings with whooshes and hits from
this script.

## sfx_prompts.py: prompts for any sound-effect generator

```bash
python sfx_prompts.py [--style clean-tech] [--tl film/src/tl.json] [--out kit-prompts.md]
```

For each role it gives the prompt, the length, how many takes to make and the file names, so `cues.py` picks them up
from your kit folder; roles you skip come from the bundled kit. One tail is asked for per hero moment. Styles:
clean-tech (glassy, modern UI), warm (soft, wooden, analog), cinematic (big, deep, trailer), playful (bouncy, bright),
or your own words. With `--tl` it counts how many of each sound the film uses. Any text-to-sound tool works.

## song_prompt.py: the music prompt, from the timeline

```bash
python song_prompt.py film/src/tl.json --mood epic-tech [--bpm 120] [--key minor] [--extra "..."]
  [--moment 15.8] [--breath 24.6-27.4] [--tool all|generic|elevenlabs|suno|udio|stable-audio] [--out song-prompt.md]
```

It finds where the intro ends, the biggest moment (the loudest hit in `tl.json` `sfx` between the first shot and the
end card, or `--moment`), where the end card lands and how long the film is, and asks for that arc in the film's own
seconds: a quiet build, an impact as the product appears, a rise into the big moment, the full section, an optional
breath, a last hit on the end card and a short ring-out. Electronic and trailer moods build to a drop; everything else
swells. Each tool gets its own shape (a paragraph, section tags, or a style line and a duration).

## song_fit.py: measure a song and fit the film to it

```bash
python song_fit.py song.mp3
python song_fit.py song.mp3 --tl film/src/tl.json [--moment 15.82]
```

- **Onsets:** positive spectral flux in 512-sample hops, with the low end weighted, because kicks and hits carry the grid.
- **Tempo:** from the onset autocorrelation, 80 to 160 BPM, favouring the strongest periodicity. **Phase:** the
  offset whose grid collects the most onset strength.
- **Strongest hits:** how far the sound jumps over the 1.5 s before it, which is what a drop is. **Bars:** the beat of
  four that the strongest hits fall on. **Sections:** energy per bar.
- With a timeline it puts the biggest moment on the nearest bar line, so the drop lands on a downbeat, and prints
  `track_at` and `track_from` for `score.json`. A strong hit just before is a pickup, which also works.
- It lists every cut, the intro beats and the end card next to the nearest beat. Heroes must land on a beat or on the
  "and" between two beats; a hero that is not a cut (a launch, a stamp) gets its own line. Every other cut is free,
  as long as it is clearly on a beat or clearly off one, because a near miss reads as a slip.
- Models only roughly follow the times in a prompt: measure, then cut the picture to the song.

## measure.py: the finished film, measured like a reference

```bash
python measure.py out/film.mp4 --tl film/src/tl.json
python measure.py public/audio/soundtrack.wav --tl film/src/tl.json
```

| Number | What it says |
|---|---|
| pace | cuts per 10 s from `tl.json`. Brand launch films mostly sit at 0.5 to 4 (a published measure of 82 of them has a median of 1.85); above 4 reads as a montage |
| loudness | integrated LUFS (ITU-R BS.1770, the two published K-weighting biquads at 48 kHz, 400 ms blocks, absolute and relative gates) and true peak. Brand films mostly sit at -18.5 to -13 LUFS, and the master stays at or under -1 dBTP |
| headroom | peak-to-loudness, aiming for 12 to 16 dB; lower and the hits are squashed |
| heroes | each hero against the nearest sound that starts there; more than a frame and a half away means it lost its hit |

Onsets here are spectral flux on a log spectrogram in 5 ms hops, peaks over a running median of half a second, at
least 50 ms apart, shifted for the flux peaking a little before the attack (measured on the bundled hits and lands).
It also gives the share of cuts that land on a sound against chance (how much of the film sits within 70 ms of some
sound starting). Heroes on and the rest free is the house rule, so a share near chance is fine as long as the heroes land.

## voiceover_mix.py: voice over a finished film

```bash
python voiceover_mix.py film.mp4 out.mp4 vo.mp3:0-6.4@1.0 vo.mp3:6.9-8.67@15.9 [--duck 0.45] [--gain 1.5]
```

Each placement is `<file>:<start>-<end>@<time in film>`, in seconds. The music ducks a little under the voice. It works
with a stripped ffmpeg such as Remotion's, which has no `asplit` or sidechain filters: ffmpeg only decodes to WAV and
muxes, and numpy does the mix.
