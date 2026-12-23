# Telling a story in shonen

Read this after the format file, before the beat table. The style is chosen on purpose: it suits a launch, a before and after, a milestone, a talk opener for people who enjoy the joke. It does not suit bad news, a formal customer, or a walkthrough of screens.

It borrows the grammar of action anime (speed lines, ink, an impact frame, flames, a versus split, an episode card) and nothing from any one show. Keep it so: no characters, emblems, title lettering, catchphrases, named techniques or music from an existing series in anything that ships with this skill.

## What makes it work

1. **The strike.** One word gets a wind-up (the sky darkens, ink closes in, 0.3 s), three frames of pure ink and white, then colour and fire. It works because it happens once.
2. **The word is the hero.** Nobody is drawn. The number or the name stands where a character would.
3. **The sky never stops.** It drifts under everything, so a held card is still alive, and quiet lines can be nearly empty.
4. **Sun is ours, white is theirs.** One sun word on a card. Fire is never a text colour.
5. **Drawn things hold a pose.** Lines and flames change every 3 or 4 frames, not every frame. Smooth lines look like a screensaver.

## Shape: tell it as an episode

1. **Episode card.** The title is there on the first frame; the name is brushed in.
2. **The rival.** The old number, `data-mood="rival"`, dark.
3. **The turn.** What we do about it, in a cut-in.
4. **Proof.** One count, bars to one scale.
5. **The calm.** The quietest line: bare sky, small type, the music dropped, a pause after it.
6. **The strike.** The new number. `"pause"` of 0.6 to 1.1 after it, so the fire can burn.
7. **Versus,** then **next time**: what to run or where to go.

## Write for it

- 3 to 9 words a line, the hit word last. `*word*` in `cap` turns it sun.
- One strike a video. A second only past 40 seconds, never two within 1.5 s, never more than four; the render stops on the last two.
- Cue on words, and for a number above twelve on its neighbour or a fraction, since the transcriber may write digits.
- Keep type above y 740; the caption lives below.
- The line before the strike and the strike share a `beat`, and the strike has `"cut": "cut"`: then no brush crosses and no whip sounds in the silence.

## The picture slot

Put the user's picture in `art/` in the work folder (never in this skill's folder) and name it in the card:

```html
<div class="art cutin" data-a="kiln" data-focus="50% 30%" data-sfx="shing"><img src="../art/hero.png"></div>
```

| Class | Use |
|---|---|
| `.art.cutin` | any picture: a slanted band opens and the picture fills its right half. Words go on the left, `rotate:-5.1deg` |
| `.art.still` | a picture that fills the frame (16:9 or close): held, with a slow pan |
| `.art.cel` | a cut-out with a clear background, in a box you place: white and ink outline, lines behind it. Put an `.aura` behind |

- `data-focus` is the point that must stay in view, as in `object-position`. For a face in a portrait, about `50% 25%`.
- `data-tone="duo"` redraws a picture in ink, teal and cream when its colours fight the scene.
- With no `<img>` the cut-in draws a low sun. A picture that cannot be opened or is too small stops the render.
- If a strike lands on the same card, the picture goes black and white with it.
- Ask where a picture comes from. Art from a show or a game belongs to its owner: fine to flag and leave to the user for a private video, not for a public one.

## Japanese

Trim, always beside the English that carries the meaning. The font holds these and nothing else:

| Text | Says | Use |
|---|---|---|
| 第一話 | episode one | `.ep` writes it from `data-n`, 1 to 99 |
| 次回 | next time | in the last tag |
| ドン | a heavy hit | `data-fx` on the strike |
| ザッ | a sharp cut | a cut-in, `data-dur=".7"` |
| ゴォォ | a roar | an aura |
| シーン | dead silence | the calm line, `.jp.calm` |

## Sound

| Sound | Use on |
|---|---|
| `rise don` | the strike, together: the rise ends where the drum lands |
| `ka` | type and tags landing, a bar stopping. A big number takes `ka:-6` |
| `clack` | the episode card |
| `shing` | a picture or the split arriving |
| `roar` | an aura |
| `whip` | plays by itself with every brush |
| `bed` | a plain drum loop for drafts. Ask for a real track, licensed for the use |

## Check in the frames

- The three impact frames hold one word, and the word does not melt into the white lines.
- No white edge shows on a sun letter; the gradient covers the whole slant.
- White type over a bright cloud keeps its ink line.
- In a cut-in, the part of the picture that matters is inside the band.
