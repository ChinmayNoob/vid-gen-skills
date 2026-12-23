# Sound

Decide first who leads: the voice, the music or the effects. In a narrated video the voice leads, music sets the mood under it, and effects only accent. `build.py` levels the voice, lowers the music whenever the voice speaks, and lines up the loudest moment of each effect with its cue.

## Effects

Four kinds cover nearly everything. `sfx/` has a plain one of each; any `.wav` or `.mp3` dropped beside them works by file name.

| Effect | Says | Goes on |
|---|---|---|
| `whoosh` | something moves | a slide, a fast camera move, a chapter change |
| `riser` | something is coming | the last two seconds before a reveal. It ends at its loudest, so cue it on the reveal |
| `impact` | this matters | the one result the video is about |
| `click` | a small thing lands | items appearing in a quick row, a press |

- When a sound belongs to one element, set it on the element in `scene.html`: `data-sfx="click"` plays at its cue, `data-sfx-end="impact"` when its motion ends. It then follows the element through every retake.
- A picture that does not move or change gets no effect.
- The riser and impact pair is the strongest device here. Use it once.
- Keep effects about 16 dB under the voice, and quieter when they repeat.
- Vary a repeated effect: make a second copy at another pitch (`ffmpeg -i click.wav -af asetrate=44100,aresample=48000 click2.wav`), since identical repeats sound like stock.
- Harsh effects sit better with the highs taken off: `-af lowpass=f=3000`.

## Music

Ask the user for a track they may use. `pad` in `sfx/` is a plain tone bed, good for a draft and no more. Set `music` in `script.json`:

- Choose `from` so that the track's own lift or drop lands on the video's loudest moment, and adjust line pauses to meet it.
- `drop` names the lines that play without music. Put the quietest, most important line there; the return of the music then works as a second accent.
- Two tracks in one video need the same key.

## Check

Play `out/sfx.wav`, the effects alone, against the sheet: list each effect's time and the thing that moves at that time. An effect with nothing beside it comes out. Then ask the user to listen once with headphones, since you cannot judge the sound.
