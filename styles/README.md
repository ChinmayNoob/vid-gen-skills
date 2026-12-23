# Styles

A style is a folder with two files: `style.json` (pace, cuts, camera, sound) and `look.css` (colours, type, shapes). Copied into a work folder, it can be changed there without touching the original.

| Style | Feels like | Suits |
|---|---|---|
| `navy` | a colleague at their desk: brisk, dark, plain | team demos, weekly updates. The user approved it twice |
| `studio` | a calm walkthrough: light, quiet, unhurried | customers, formal audiences, colourful recordings |
| `cobalt` | a launch post: blue field, huge words, quick cuts, sound | one topic, under a minute |
| `vox` | a paper collage on one engraved board the camera flies across: Caslon, one yellow, marker ink, halftone cut-outs, ransom-note numbers, every piece slapped down and wobbling | opt-in, for a story: how something came to be, a journey through the product, a history, a route. Not a screen walkthrough (see below) |
| `ember` | a machine in a dark room: one glowing red on black, huge condensed serif words, every landing a thud and a kick of the frame, scenes that rush through each other | opt-in, for a launch, a benchmark, a big claim with numbers. Not yet used on a finished video (see below) |
| `terminal` | one dark sheet of forty columns written by one lime cursor: commands are typed, output prints and goes quiet, the camera closes in on the number that matters. Poster-sized type, no window | opt-in, for a command-line tool, an API, a build, an agent. Not yet used on a finished video (see below) |
| `shonen` | an action-anime opening at dusk: a painted sky that drifts, heavy white italics with an ink line, brush strokes, a versus split, and one strike in ink, white and fire | opt-in, for a launch, a before and after, a milestone. Takes the user's own pictures. Not yet used on a finished video (see below) |
| `blueprint` | a drafting sheet: one isometric box that draws itself, comes apart along its axis and gets measured, in white ink with one red pencil | opt-in, for architecture and "how it works" with two to four parts. Not yet used on a finished video (see below) |
| `arcade` | a small robot climbs platforms that are the real numbers while the score counts; five colours, everything in steps, captions in a talking box | opt-in, for growth and adoption. Not yet used on a finished video (see below) |
| `museum` | a daylit plaster wall that pushes words and numbers out of itself, a wall label that carries the narration, light that slowly turns | opt-in, for a name, a launch, one before and after. Quiet and slow. Not yet used on a finished video (see below) |

## The dials

| In `style.json` | What it does to the feeling |
|---|---|
| `feel` | one or two sentences. Every other dial is judged against it |
| `voice.tempo`, `voice.pause` | speaking speed at the same pitch, and the longest silence inside a line. 1.2 and 0.15 is the approved team pace |
| `voice.exaggeration`, `voice.cfg` | how expressive the voice is (0.25 to 0.7), and how deliberate (lower is slower). Changing either means regenerating: pass every line id to `voice.py` |
| `gaps` | silence between lines, and between chapters |
| `hold` | seconds a picture may stand still before the sheet reports it. The strongest single dial for energy |
| `cut.picture`, `cut.chapter` | how a new picture arrives: `cut`, `fade`, `slide-left`, `slide-right`, `slide-up`, `flash`, `through` (the old card rushes past the viewer, the new one comes up behind it) |
| `reveal` | how an element enters a card: `fade`, `rise`, or `slap` (lands at 110%, 98%, 100%, with no fade) |
| `fps` | pictures a second, 30 if unset. 60 makes fast moves smooth and doubles the render time |
| `twos` | `true` draws 15 pictures a second instead of 30: the hand-made, stop-motion feel |
| `ink` | seconds a path takes to draw on (0.25 if unset) |
| `boil` | pixels every piece on a card wobbles by, with a new pose every 8 frames, so a held card is never dead. The `STILL` check ignores it |
| `camera` | `glide` eases between frames, `snap` gets there at once and settles |
| `sound` | effect on each `chapter` or `picture` change, their level `db`, and `music_db`. `hit_db` is the level of sounds set in `scene.html` with `data-sfx`. Empty is voice only |

`cut` is the default because it is invisible. Use a visible one for a change the viewer should feel (time passing, a new chapter), and a single kind per video.

## From the user's words

Turn a feeling into dials and say which you turned: "more energy" is `hold` down, `gaps` down and `camera: snap`; "calmer" is the reverse with `fade` on chapters; "more serious" is fewer effects and a longer pause before the key line. Render one ten-second preview of the same lines in each of two candidates, and let the user pick by watching.

## From a reference video

1. Get the file (`yt-dlp` for a link). Cut times: `ffmpeg -i ref.mp4 -vf "select='gt(scene,0.25)',showinfo" -an -f null - 2>&1 | grep -o 'pts_time:[0-9.]*'`. A frame per second as a sheet: `ffmpeg -i ref.mp4 -vf "fps=1,scale=480:-1,tile=6x6" ref_%d.jpg`.
2. Read the sheets and write down: the field and accent colours, the type and its size against the frame, how much is on screen at once, the typical and the longest hold, how pictures change, what the camera follows, where the captions sit, and whether there is music.
3. Write the `feel` in one sentence, then the dials, then `look.css`. Take the rhythm and the restraint. The colours, type and shapes are the user's own, so the result is inspired by the reference and is not a copy of it.

## A new look

Copy the nearest `look.css` and set its tokens. Text reads at 4.5:1 or better on its field, and `.accent`, `.node.on` and `.bar.on` are the same single accent. Check three frames with `still.mjs` before anything else. When the user approves a style on a finished video, offer to save its folder here under a name that says how it feels, with a row in the table.

## Vox

`vox` is opt-in: choose it when the user wants a story told, not a screen shown. It has its own `kit/` (copied in by step 3): `board.mjs` draws one engraved board from `board.json` (a real map, invented land, a machine of stations and pipes, a timeline, a desk of pinned papers, a newspaper page, or a drawing made up for the story), `boards/` has a working example of each, `props/` holds halftone cut-outs, `vox.js` holds the paper filters, and the example scene tells a contract's journey to the ledger. Read [vox/STORY.md](vox/STORY.md) before the beat table: it gives the story shape, the camera plan and the rules for each piece. `look.css` lists the pieces at its top.

## Ember

`ember` is opt-in: choose it when the user wants impact, and has short claims and real numbers to land. Derived on 23 Dec 2026 from a launch film the user gave as a reference. Its `kit/` brings `ember.js` (the type, the machines, the kick), a set of tuned sounds with the script that draws them (`sfx_ember.py`), two fonts and an example scene that shows most pieces. Read [ember/STORY.md](ember/STORY.md) before the beat table. For another colour, change the five colour tokens at the top of `look.css` together.

## Terminal

`terminal` is opt-in: choose it when the proof is text (a command, its output, a diff) and not a screen. Its `kit/` brings `terminal.js` (typing, streams, diffs, the zoom, the cursor), dry key and beep sounds with the script that draws them (`sfx_terminal.py`), Martian Mono, and an example session. Read [terminal/STORY.md](terminal/STORY.md) before the beat table. The narration shows as a `#` comment, so `cap` has room for two rows of 38 letters.

## Shonen

`shonen` is opt-in: choose it when the user wants anime energy and has one number worth a strike. Asked for on 23 Dec 2026 as "something anime related"; everything in it is original, and it stays that way. Its `kit/` brings `shonen.js` (sky, lines, brush, flames, impact frame, versus, the picture slot), drum and wood sounds with the script that draws them (`sfx_shonen.py`), Kanit, a small cut of Dela Gothic One, and an example episode. Read [shonen/STORY.md](shonen/STORY.md) before the beat table.

## Blueprint, arcade, museum

Three opt-in styles, designed together on 23 Dec 2026, each the opposite of a cliche: a blueprint with no grid or glow, an arcade with no neon, a gallery with no spotlight. Each brings its own runtime, sounds with the script that draws them, fonts and an example scene in `kit/`, and fills the whole frame with the caption built into the picture (title block, talking box, wall label). Read [blueprint/STORY.md](blueprint/STORY.md), [arcade/STORY.md](arcade/STORY.md) or [museum/STORY.md](museum/STORY.md) before the beat table.

## What the user has turned down

- Pastel colour blocks, one per chapter. "It's not working."
- A purple to magenta gradient with glass nodes: asked for, drafted, then dropped for navy.
- Paper collage with cream board, serif titles and marker notes (the "Vox" style), for product demos. It is saved as `vox`, opt-in, for stories told on a board, not for screen walkthroughs.
- Saturated blocks with black inverted labels. "Too punchy or contrasty."
- A look that copies the app's own interface. The video gets a look made for video.
- A voice with long gaps, twice.
