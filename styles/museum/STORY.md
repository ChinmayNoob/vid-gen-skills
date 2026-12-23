# Telling a story in museum

Read this after the format file, before the beat table. The style is chosen on purpose: it suits a name, a launch, one before and after, a quiet film for a page or an event. It does not suit many numbers, diagrams, or anything urgent. If there is much to say, this is the wrong style.

## What makes it work

1. **The wall makes the objects.** A word, a number, a flat shape pushes out of the plaster. Never a screenshot.
2. **Cut in is before, raised is now.** The old number is carved, and the new one comes out of the same hollow. Use the pair once.
3. **The light moves, nothing else does.** One lamp turns over the whole video, so a still wall is alive. Leave it empty.
4. **The label talks.** The narration is the title of the wall label; the small print says where the number comes from.

## Shape

Three to six exhibits, each a card with its own `beat`, for the walk and its two steps:

1. **The name**, there from the first frame.
2. **What it replaces**, as an object: a `.stack` of paper, a number.
3. **Before and after**, in one place.
4. **What that comes to.**
5. **The name again**, with the red dot.

## Write for it

- 3 to 8 words a line, two lines an exhibit at most. Leave 0.6 to 1 s of `pause` after an object that matters.
- An object is a word of up to 7 letters at 330 px, or a number of up to 3 characters at 560 px with its unit at 140 px beside it. Nothing under 120 px: small type turns to mush in stone.
- Hairlines break up in relief. Use Gloock, or shapes at least 12 px thick; write "times" and not "×".
- An exhibit cannot come back. Make a second card with the same object.
- One dot, on the last card.

A before and after:

```html
<div class="relief cut" style="..." data-a="three" data-out="05:three">3</div>
<div class="relief cut" style="..." data-a="weeks" data-down="05:three">weeks</div>
<div class="relief" style="..." data-l="05" data-a="days">days</div>
```

A shape of your own goes in as `<div class="relief" ...><svg width=".." height=".."><path d=".."/></svg></div>`, in two or three flat pieces.

## Sound

| Sound | Use on |
|---|---|
| `note` | each object; three notes take turns, so keep the cards in the order of the story |
| `note low` | the two that matter most |
| `pin` | the dot |
| `step` | by itself, on each walk |
| `tone` | the room, `-28` dB. Leave it in: without it the pauses sound like a fault |

## Check in the frames

- Nothing runs under the label; objects end left of x 1040.
- No black rims round the letters. If there are, the letters are too thin.
- No bands in the wall in the finished file. The grain prevents them, so leave it on.
