# Look

The product keeps its own colours inside the recording frame. Everything around the frame belongs to the style.

## Cards

- The heading is a plain sentence that states the card's point. In `navy` a `.kicker` above it names the chapter.
- Text sits directly on the field. A box is a diagram node: a named thing, with a wire to another named thing.
- `.accent` marks the one phrase the card is about, `.node.on` the one node, `.bar.on` the one bar. A status or a note is a line in `.dim`.
- A number is a comparison drawn to scale (`.bar`), with both measured values labelled and the source known.
- Words are the viewer's words: what it does for them and where it runs today. Build tools, PR numbers and prompt wording stay out.
- Fill the frame. Type is as large as the card allows, and a title holds the screen alone for one line at most.

## Cues

`data-a="approved"` brings an element in on that spoken word; `data-l="07"` ties it to a later line of the same card. A card that stays for several lines changes on each of them. A cue that names a word the voice did not say stops the render and prints what was heard. The header of `scenes/engine.js` has every attribute.

## Recordings

- The camera (`cam`) moves to follow what the line talks about and holds otherwise. Its keys take words too, so the move arrives as the thing is named.
- `spot` dims everything except the control the line names, for as long as the line talks about it.
- To cut from a card to a recording, or between two recordings, frame the subject in the same part of the screen on both sides.

## Checks for every sheet frame

| Check | Pass |
|---|---|
| Promise | the first frame works as a still |
| Earns its place | every colour, box and move answers "what does this tell the viewer?" |
| One focus | one accent per card state, on the thing being said |
| Shown | the picture shows what its caption says |
| Readable | the smallest text is legible on the sheet thumbnail |
| True | numbers, dates, names and release states are current |
| In frame | nothing is cut off or covered |

If a choice still feels like decoration, read the user's reference on unmotivated design: https://gist.github.com/birep/bb865b2799d3f86d55fde62d7911afbb
