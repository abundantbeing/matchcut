# A scene for one feature

The scenes people remember from a launch film are the ones where they understood what the feature does and felt
why it matters. They are built from the product's real workings, not from a symbol of them. This page is how to
get from a feature to such a scene. It holds for any brand and any look.

## Why feature scenes fail

- **A symbol instead of the product.** A spinning object with the feature's name over it looks good and says
  nothing. If the scene still works with a rival's name on it, it is not about this product.
- **The payoff spent early.** The question and its answer use the same words, so the answer lands as a repeat.
- **One detail stands in for the whole.** The best-known part of a broad feature shown alone makes it look small,
  and is close to misleading.

## 1. Read and run the feature first

Do this before a single shape is drawn. It is the step that makes the rest work.

1. **Read the source.** The code, the docs or the real screen. Write down what the feature does, step by step,
   with the product's own names for things and the real count of them.
2. **Run it once.** Keep the result exactly as it came out, even when it is short of perfect. A real 94 is
   believed; a round 100 is not. That result goes on screen.
3. **Say the loss in one plain sentence** for the person watching: what goes wrong for them without this. If the
   sentence will not come, the feature is not understood yet; read more.
4. **List every claim with its source.** Each number and each "it does X" gets the run, file or page it came from.
   In `film.json` that is the beat's `source`; `matchcut check` warns about a number with none.

For a release, `npx matchcut facts v1.2.0..v1.3.0` reads the real counts from git: commits, pull requests and
the people who made them. A closing credits beat built from those is true and costs nothing to check.

## 2. Find the story in the facts

Strong feature scenes use the same four moves, in different clothes:

1. **A moment the viewer knows.** An everyday act in the first second, with no feature name yet.
2. **The loss.** What quietly goes wrong for them. Show it happening; never describe it. It is the turn of the
   scene, so it is the biggest, clearest picture in it: large in frame, against a ground it stands out from, held
   for a beat. A hairline flaw on a dark object in a dark room is lost on a phone.
3. **The product at work.** The real steps one after another, each with its own picture.
4. **The opening picture again, now fixed.** The threat comes back and fails, or the gap is filled. The feature's
   line is said here, once, and nowhere else.

Two shapes that carry the four moves well (they sit beside the others in `story-and-type.md`):

- **The missing answer.** Someone asks a question the customer cares about, and the answer has an empty space where
  the customer should be. The camera goes into the space. Inside are the questions the feature answers, one per
  stop. At the end the space is filled.
- **Then and now.** Something harmless happens today. Time runs forward to where it hurts. Time runs back, the
  product does its work today, and the same future arrives and can do nothing.

## 3. A broad feature gets groups, not a list

- Sort the real steps into three to five questions a customer would ask, in plain words short enough to read at a
  glance ("Is it saved?", "Can you get it back?").
- Keep the first words of the question on screen and change only the end, so the eye reads one new thing per stop.
- Give every question its own small invention: its own object, its own movement, its own sound. Never one layout
  with five labels.
- Let all the real step names run past in small type around the picture. Nobody reads them all; everybody feels
  how much there is.
- Close on the count in the fewest words: "12 checks. One run."

A chart is evidence, not a scene. When the mechanism is a curve or a number, let something in the world draw it
(the light of the thing, a shadow, a tide line), and give the moment that matters its own picture and its own
sound, bigger than the line. Labels the story needs are copy: large enough for a phone, or cut.

## 4. Let the words be the props

- Make the thing happen to the word. UNSENT drops its first two letters and reads SENT. A crossed-out draft sheds
  its struck words until the clean sentence is left. A balance counts down to zero as each bill is paid.
- One idea on screen at a time, two to five words, large, with about a second of stillness after it lands.
- Say the risk truthfully: "could" when it is could. Fear bigger than the facts loses a careful viewer.

## 5. Order, pace and motion

- Put every stop on the music's beat grid before animating: two beats a stop while listing, four for a turn in
  the story, eight for the end. Slow, fast, slow.
- The camera always goes somewhere: into the gap, along the wire, through the years, out through the result. A
  camera with a direction joins ideas without cuts. The last picture of a scene is the first of the next.
- Motion says what the words say. Closed things shut, refused things bounce back, filled things fill. Real numbers drive the
  graphics: a part that scored two thirds stops its ring at two thirds.
- Fast in, soft stop, then a small drift so nothing freezes. Mostly quiet and dark (or quiet and pale), so the two
  or three bright moments count; check the brightness in numbers, not by feel. Light or colour changes with each
  move of the story: several seconds at one dim level read as a wait, however much is moving.
- If the story needs a few more seconds, take them. Two scenes that earn their time beat a shorter film.

## 6. Sound

Each stop has its own cause and its own sound, on the frame where the thing touches, not where it starts moving.
Repeat a step's sound with the pitch rising through a list so the ear hears progress. Thin the music just before
the turn and bring it back on the result. Time running forward and back gets a sound with a direction, and the
rewind is that sound reversed. The scene resolves in the film's key. The `score` skill has the tools; measure
loudness, peaks and each hit against its frame, and say what nobody has listened to yet.

## 7. Tie it to the brand

Build the props from the brand's own material: its texture, its type, its shapes, its colour (the world sheet in
`brand-kit`). Give the feature its own colour or mood inside the family and keep it for the whole scene. Reuse one
thing from earlier in the film so the scene belongs to it, and write the lines the way the brand talks.

## 8. Show it before finishing it

Show the scene alone, moving and with sound, before the full film is made: `npx matchcut storyboard film.mjs
--audio out/score.wav` puts every beat on one page with what it shows, its words, its sound and the fact behind
it. Then look at every half second in stills and frame by frame at each join (`matchcut frames --at`). The faults
found here are small and visible: a number over a letter, a label crossing another, a shape left behind for five
frames.

## The quick test

Ask it of the storyboard, and again of the finished film.

1. Cover the logo. Could it be a rival's scene? Start again.
2. Mute it. Do you still know what went wrong and what fixed it?
3. Look at the loss and the fix as stills 390 pixels wide, the width of a phone. Can a stranger see in a second what
   went wrong, and what changed?
4. Read only the big words in order (`matchcut check` prints them). Do they tell the story?
5. Is the feature's line said once? (`check` warns when a line comes twice.)
6. Can every number on screen be traced to a real run? (`check` warns when one has no source.)
