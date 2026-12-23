# Telling a story in blueprint

Read this after the format file, before the beat table. The style is chosen on purpose: it suits architecture, "how it works", a product made of two to four parts. It does not suit screens, people or feelings.

## What makes it work

1. **The exploded view.** The viewer sees one box. Then it comes apart, once, and every line after that touches exactly one part.
2. **The drawing stays.** One sheet, one place, one scale. Lines add to it and nothing is replaced.
3. **Red is one thing.** The path, the part or the dimension that this line is about; `data-u` takes it away when the next one comes.
4. **Numbers are dimensions.** Each is drawn to the same scale, so a long one looks long.

## Shape

1. **The closed box** and what stands next to it. It is drawn from the first frame.
2. **"From outside it is one thing"**: the hidden seams show.
3. **Pull it apart.** A short line, a pause after it.
4. **One line a part**, top to bottom, following a request down through it.
5. **What that adds up to**: one red dimension.
6. **Close it again**, and say what the box does for them.

## Write for it

- Two to four parts, all the same width and depth, bottom part first in the HTML. A fifth means a second sheet, with its own `beat` (that plays `page`).
- `data-lift` is how far a part rises: 106 for the second and 212 for the third leaves 106 px between plates of 44.
- A caption takes two rows of the title block, about 75 letters. Digits in `cap`, words in `say`.
- A label has 12 letters or fewer, its note four words. Balloons stand at x 840; leave 170 px between rows, more if a dimension hangs under one.
- `data-px` is sheet px for one unit: the longest dimension should come to about 600. All dimensions share it, so their lengths compare.
- `data-fill` on a `.hot` part with `cells` is the real share.
- Cue numbers above twelve on a word next to them.

## Sound

| Sound | Use on |
|---|---|
| `pen` | a `.part` that draws itself |
| `mark` | anything red: `.flow`, a `.dim.on` |
| `tick` | a `.call`; the end of a `.dim` |
| `slide`, then `seat` | `data-sfx` and `data-sfx-end` of `.pull`. Closing it takes only `seat` |
| `page` | by itself, on a new sheet |

No music by default: the pen carries it.

## Check in the frames

- No leader runs through a label, both pulled apart and closed.
- One red idea at a time. Three red things look like a second colour scheme.
- No grid, glow or extra ornament has crept in. The border, the crossed corners and the line weights do the work.
