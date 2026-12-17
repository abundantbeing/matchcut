# The recording rig

The scripts in `assets/rig/` record a real product in a throwaway headless browser. This page lists their
commands and settings; `SKILL.md` says why the footage comes out smooth.

## launch.sh: the recording browser

```bash
CHROME=/path/to/chrome-for-testing CDP_PORT=9447 PROFILE=/tmp/reel-profile bash assets/rig/launch.sh
```

Headless Chrome for Testing at device scale 2, a 1280 x 720 window, muted, with background throttling off and its
own profile (a fresh temporary folder when `PROFILE` is not set). Never point it at the owner's own browser or
profile, and delete the profile folder when the film is done.

## cdp.mjs: a small driver for that browser

| Command | What it does |
|---|---|
| `node cdp.mjs targets` | lists open pages |
| `node cdp.mjs open <url>` | opens a page and prints its target id |
| `node cdp.mjs eval <target> <js>` | runs JavaScript, awaits a promise, prints the result as JSON |
| `node cdp.mjs shot <target> <file.png> [width] [height]` | saves a screenshot |
| `node cdp.mjs watch <target> <seconds> <js> [log]` | runs JavaScript, then records console calls, requests, HTTP status, socket frames and server events for that long into a log file (default `watch.log`) |
| `node cdp.mjs close <target>` | closes the page |

`CDP_PORT` picks the port (default 9447).

## take.mjs: one recorded take

```bash
node assets/rig/take.mjs <take> [--dry]
```

| Setting | Default | Meaning |
|---|---|---|
| `TAKES` | `./takes.mjs` | the project's takes; they live in the project, not beside the rig |
| `SLOW` | `4` | how many times slower the page and the driver run while recording |
| `VIEW` | desktop | `phone` records a 390 x 844 touch viewport; the default is 1280 x 720 |
| `CDP_PORT` | `9447` | the recording browser's port |

It drives the page with trusted mouse input, writes the screencast frames and `frames.json`, and writes `take.json`
with the pointer path (`{t, x, y, down}`), every keystroke (`{t, key}`, for the key sounds) and the named marks, all
on one clock. A page the take loads or navigates to during the run starts slow too. `type(text, msPerChar)` types
one key at a time, and `trace(fn, ms)` follows a path function `p(k)` that returns `{x, y}`.

On `VIEW=phone`, use `tap` to send a real touch start and end without a hover. Pass viewport CSS pixels, not
recorded pixels. The press and release use the same timeline as clicks. `click()` still sends mouse input.

```js
const { cx: x, cy: y } = await a.rect('#pad');
await a.tap({ x, y });
```

## takes.mjs: what a take does

Each take has `setup` (not recorded: load the page, seed data, open the right screen) and `run` (recorded: what a
person would do). Setup must load the page, so the slow-motion shim is installed on it. `assets/rig/takes.example.mjs`
shows an opening take on a hero object, slow loops so hover effects play, and a scroll through a list.

## Wiring takes into the film

After recording a take, import its pointer path in `templates/reel/src/takes.ts`
(`import hero from '../public/scenes/hero.json';`) and list it there, so the film redraws the cursor in sync.
