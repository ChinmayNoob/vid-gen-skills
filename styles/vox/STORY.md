# Telling a story in vox

Read this after the format file, before the beat table. The style is chosen on purpose, never by default: it suits a story with a place, a journey, a history or a cause and an effect, told to people who are not in the room. It does not suit a walkthrough of screens.

## The board is the story

The whole video happens on one board, and the camera flies across it. Cuts become camera moves, so the viewer always knows where they are. Pick the board before writing a line: ask "where does this story happen?" The answer is rarely a real map.

## Pick the board

`kit/boards/` has a working `board.json` for each kind. Copy the nearest one over `board.json`, rename its parts, run `node board.mjs`, and it prints every place you can pin to or fly to.

| The story is about | Board | Start from |
|---|---|---|
| places: a market, an expansion, a route, where customers are | a real map, `"geo"` | `map.json` |
| the parts of a system, told as a journey ("a contract crosses to the ledger") | an invented land: parts are countries, the customer an island, a queue a strait | `land.json` |
| how something flows through stages: a pipeline, a billing run, a request | a machine: `nodes` joined by `pipes`, and props ride the pipes | `flow.json` |
| what happened when: a company's history, an outage minute by minute, a contract's life | a `timeline` ruler with eras | `timeline.json` |
| an investigation: an incident, an audit, why a number was wrong | papers pinned to a `desk`, tied with thread | `desk.json` |
| news, a launch, a change everyone should hear about | a giant newspaper `page`; the headline is painted | `page.json` |
| none of these | invent it (below) | `custom.json` + `custom.svg` |

Layers combine: a timeline on a desk, a machine on graph paper, a map with a timeline under it. Take the surface that sets the scene and add the layer that carries the story.

## Invent one on the spot

When no board fits, find the place in the metaphor and draw it. Growth is a mountain to climb. A backlog is a river silting up. Retention is a leaking bucket. Pricing tiers are floors of a building. A sales funnel is a funnel. A migration is a bridge built across a gap. Say the metaphor once in the narration, then let the board do the work.

Draw it as an SVG fragment in board px, saved next to `board.json`, and name it in `"svg"`. Use only the engraved vocabulary from `look.css`, so it matches everything else:

- Lines: `.e` (4 px ink; put `style="stroke-width:6px"` on the one main outline), `.e-thin` (2 px detail), `.e-dash` (routes, borders, trails).
- Fills: `.e-paper` and `.e-paper-w` (sheets), `.e-hatch` (land, mass, ground), `.e-cross` (darker mass), `.e-shade` (shadow sides), `.e-shadow` (a soft shadow under a raised piece).
- Text: `.e-label` (Caslon; set it in CAPS with wide letter-spacing) for names, `.e-type` (typewriter) for small notes and numbers.
- Yellow only through `featured` (painted on a word) or one `.e-yel` mark like a flag. Never a second colour.
- Give a path an `id` when something should travel along it (`data-ride="trail"`), and add a `places` entry for every spot the camera or a pin needs.

Keep it simple and big: five to ten shapes the size of the board, a few labels, detail only where the camera goes close. Render one still of the whole board before planning shots, and fix the drawing first: camera work can't rescue a weak board.

## Shape

1. **Hook at home.** Open close (`w` about 2600 to 3200) on where the story starts: a country, a station, a year, a sheet on the desk. The first thing named is painted yellow (`featured`, on its word) or gets a ransom number.
2. **Pull out wide** (`w` 5500 to 6500) to show what it connects to: the far side, the whole machine, the whole decade. A dashed ink route draws across the gap.
3. **Causes as arrows.** Each cause is a marker arrow with a dated `.tag` on it. The last one carries a prop that rides it (`data-ride`, `data-go`).
4. **Zoom into the event** (`w` 1300 to 1700). Pieces slap down one per word, and the big true number arrives in ransom letters.
5. **The reaction, a joke.** One marker `.note` or an expression swap (`person-smug` to `person-sad`). One per video, maybe two. It is what people remember.
6. **The consequence somewhere else.** A medium zoom (`w` about 1700) on the next place, and a document or coins travelling across the board on the verb.
7. **Payoff wide.** Back out to where the story began, and a bottom sheet with the payoff word in ransom letters. Hold 1.3 s after the last word.

Each step answers "but" or "so" to the one before, like every beat in the skill.

## Camera

- Keys are `{"c": "place", "w": px across}` on a spoken word, in `script.json`'s `cam`. A line with no `cam` holds where the last one stopped.
- Moves take about 0.6 to 0.9 s (a key on the word and one or two words after it). Hold between moves; a camera that never rests is a screensaver.
- Zoom changes feel even because the engine eases zoom in log space. Leave at least one held line between two big zooms.
- Pinned pieces keep their screen size at every zoom, so offsets (`data-dx`, `data-dy`) are screen px. Check each pin at both camera positions it is seen from.
- On a timeline, fly along it: each labelled year is a place (`t2021`), and so is each era. On a machine, follow the thing that travels.

## Pieces

| Piece | Use it for | Rule |
|---|---|---|
| Title sheet (`.sheet` + `.tag` FIG. 0N + `.type`) | the chapter in three words | top left, one per chapter, `data-u` the old one away |
| Yellow paint (`featured`) | the one region, station, era, paper or headline the story is about | once or twice, on the word that names it |
| Ransom (`.ransom`) | the one big true number, and the payoff word | at most twice in a video |
| Tag (`.tag`) | a place, a date: "BOSTON 1773" | short, all caps |
| Marker note (`.note`) | the joke, an aside | lower case, an exclamation is fine |
| Ink (`svg.ink path`, `.arrow`, `.dashed`) | causes, routes, distance | draws on its verb |
| Cut-out (`img.prop`, `props/*.svg`) | the actors and things | pinned to a place; slaps down on its noun |
| Ride (`data-ride="pipe-a-b"`, `data-go`) | a thing moving: an invoice down a pipe, a climber up a trail | `data-go="word"` on its own line, or `data-go="02:word"` to sit still first and move on a later line |

Give every piece a `data-u` unless it should stay to the end, or the board fills up with the last chapter's pieces.

## Look and motion (fixed by the style)

One yellow, ink, cream, beige: nothing else and never a dark field. Pieces slap down (110%, 98%, 100%) with no fade, on twos, and wobble every 8 frames. Ink draws over about 0.4 s and its head goes on last. No captions.

## True

Every date, number and place on screen is real; coastlines are approximate and the video can say so. On an invented board, every country, station or paper is a real part of the product or process, and the journey is the one that really happens.

## Gotchas

- A camera key past the board's edge shows blank paper. Keep shots inside `size`, with the board drawn at least half a frame beyond any shot.
- On a real map, tiny islands each get ripples and look busy when wide: raise `"min"`, or use `"detail": "110m"` (the default).
- Draw a featured region loosely past the coast; it is clipped to the land.
- A pinned piece over a label hides the label. A ride ends on the end of its path, which on a machine is the node's label: give the rider a `data-dy`.
- The kit's example boards say `"word": "<word>"` in `featured`: set a word the line really says, or the render stops.
- `node board.mjs` after every change to `board.json` or the custom svg, then `python3 build.py`.
