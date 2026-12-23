# Telling a story in terminal

Read this after the format file, before the beat table. The style is chosen on purpose: it suits a command-line tool, an API, a build, an agent's log, anything whose proof is text. It does not suit a walkthrough of screens.

## What makes it work

1. **Forty by ten.** The sheet is 40 columns by 10 rows, so the type is as large as a poster's and reads on a phone. Under the caption there are 7 rows of 38 columns. What does not fit is cut; the type never shrinks.
2. **One cursor writes everything.** It types the command, waits under the output, makes the edit in a diff, and turns into the underline of the number that matters.
3. **Output goes quiet.** Each row arrives bright and cools to grey. What stays bright (`.keep`, `<b>`) is what the line is about: one row per block, two at most.
4. **Colour is a verdict.** Lime is passed, added or ours; coral is failed or removed. No syntax colours, no window with three dots, no glow, no filled badges.
5. **The narration is a comment.** `cap` appears as a `#` comment at the top of the block, so the video also works with the sound off.

## Write for it

- Tell a session: a command, what it said, and what that made you do next.
- Type once. A command has 24 letters at most and is typed the first time; after that it is already there. Output prints, it is never typed.
- Real commands and real output, trimmed but not reworded, with totals that add up. An invented tool says so in the video or its post.
- A block is one beat: one to three spoken lines, each with its own change on screen. Give each block its own `beat` in `script.json`, since that is what plays the feed.
- `cap` fits two rows of 38. Write numbers as digits there and as words in `say`.
- Zoom twice at most, on a pair: the bad number early, the good one late. Six characters or fewer give both the same size, and both land in the middle of the frame, so the change is the only difference. The caption is out of frame during a zoom, so cue it late in the line.

## Shape

1. **A finished run** (2 s). The first frame already holds a command, its result and a waiting prompt. Zoom to the number that hurts.
2. **The turn.** What people do about it, typed.
3. **The change.** A `.diff`, or the new command.
4. **The run.** One row that matters, then a `.stream` of everything that does not.
5. **The verdict.** A pause, then `.ok` and the second zoom. This is the loudest moment.
6. **The scale and the way in.** Two bars, then the install command with `.hold`, and the cursor blinks to the end.

## Building a block

The header of `look.css` lists every piece, and `scenes/scene.html` uses nearly all of them. The scene loads `engine.js` first and `terminal.js` after it (the other way round from ember).

- Rows keep their spaces: write each `.ln` on a single line, and line up columns with spaces.
- `$`, `#`, `+`, `−`, the tick and the cross are drawn in the gutter. Do not type them.
- Cues run down the block, and nothing prints until Enter has fallen on the command above it.
- Typing has its own sound for each length. For a command: `data-sfx="key9" data-dur="0.67" data-sfx-end="enter"`. For the `<b>` of a `.diff`: `data-sfx-end="key11"` on the `.diff`. Not sure of the numbers? Write `key1` and any `data-dur`, build, and `node render.mjs sheet` stops and prints the right ones.
- The real voice is timed differently from a draft. After `voice.py`, run the sheet again: a row that now comes too early is reported.
- Cue on words, never on a number above twelve, since the transcriber may write it as digits.

## Sound

A small dry desk: no room, no bass, no music bed unless the user brings one.

| Sound | Use on |
|---|---|
| `key1` to `key24` | that many letters typed, each click on its letter |
| `enter` | `data-sfx-end` of a `.cmd` |
| `tick` | a row printing, a line struck out, a bar stopping |
| `stream` | `data-sfx-end` of a `.stream`; its last tick is the last row |
| `pass`, `fail` | the `.ok` or `.bad` row, once each |
| `lock` | `data-sfx-end` of a `[data-zoom]`: the camera arrives |
| `feed` | plays by itself when a new beat feeds the sheet up |

Ask the user to listen on a phone: the clicks are high and short, and a small speaker is where they could turn sharp.

## Check in the frames

- The cursor stands exactly after the last letter, also during a feed and a zoom.
- No half-cut row stays bright at the edge of a zoom.
- Lime covers a few percent of the frame at most. More, and it is one more green terminal.
