# Telling a story in ember

Read this after the format file, before the beat table. The style is chosen on purpose: it suits a launch, a benchmark, a list of big claims, anything where each line is one hard fact. It does not suit a walkthrough of screens, bad news, or an idea that needs nuance.

## What makes it work

1. **One colour.** Black, one glowing red, and the hot white edge red has when it is new. A second colour breaks it.
2. **Few words, very large.** A card holds three lines at most: what it is (`.lead`), the number (`.big`), what the number means (`.tail`). The type says it, so there are no captions, and every key word the voice says is on screen.
3. **Things have weight.** Nothing important fades in. Letters climb out of a slot, presses fall, beams drop and swing, blocks stamp down white-hot and cool.
4. **One cue, three senses.** The sound, the kick of the frame and the flare come from the same attribute, so they land together. This is what the viewer feels as haptics.
5. **No cuts.** Each card rushes past the viewer into the next one. The one hard cut in the video is the `flood`.

## Write for it

- A line is 3 to 10 words with one fact. The word to hit goes last or nearly last: "compress it down to **one number**".
- Give a line that ends on its hit `"pause": 0.4` to `0.6`, or the next dive begins before the letters have cooled.
- Rhythm: two or three quick cards, then one held a little longer. A new thing arrives every second or so.
- Every number is real, and bars are drawn to one scale.
- Look for the machine in the verb: compress is a press, race is two bars, search is a scan, build is a beam, fill is cells, connect is a wire with a spark. The machine performs the claim, it does not decorate it.

## Shape

1. **Title hit** (2 s). The first frame already holds a word; the last word slams in.
2. **Proof cards.** One claim each, numbers on the left, the machine on the right.
3. **How it works**, if needed: a wire diagram or a few lines of real code.
4. **Wind-up.** A short line with a pause after it; the next one drops the music (`"drop"`).
5. **Flood.** The frame turns solid, dark type, the loudest slam. Hold it to the end.

## Sound

| Sound | Kick | Use on |
|---|---|---|
| `tick` | none | small type, a label, a spark leaving |
| `latch` | light | a node, a bar that stops, code that finishes |
| `thud` | medium | a word or a number that lands. The everyday hit |
| `slam` | full, with sparks | the few that matter most; the loudest is the flood's |
| `servo` | none | a machine starting to move |
| `spool` | light | something filling, on `data-sfx-end`: its last tick lands as the fill stops |
| `keys` | none | code or typing |
| `dive` | none | plays by itself on every `through` |
| `swell` | none | two seconds before the biggest slam, in `script.json`, cued on the slam's word |
| `drone` | none | the bed: `"music": {"file": "sfx/drone.wav", "db": -18}` |

Hits sit closer to the voice here than in the other styles (`hit_db` -9). Write `data-sfx="thud:-14"` to set one in dB. `data-sfx` plays at the element's cue, `data-sfx-end` when its motion ends (`data-dur` seconds later). For a press or a beam put the hit on `data-sfx-end`: that is the contact. A sound from the `sfx` list in `script.json` is heard but does not move the frame, so put hits on elements.

Ask the user to listen on a phone and on headphones: the hits carry a click for the first and a sub drop for the second.

## Gotchas

- One `.up` per line of text, never a `<br>` inside: the slot is the bottom of the element.
- An `.up` without a cue is already there when its card arrives. Use that for the `.lead`, so the dive has something to carry.
- `data-u` on an `.up` drops its letters back into the slot at the end of that line, so another word can take the place.
- `.flood` needs `"cut": "cut"` on its line, and once per video. More than that and it is only a red screen.
- A flood after black is a full-frame flash. Never alternate them quickly: it is unpleasant, and unsafe for viewers with photosensitive epilepsy.
- 60 pictures a second doubles the render: the 23 s example takes about 4 minutes. Judge on `sheet` and ten-second previews first.
- Between a card and a recording only the new picture dives; the old one is simply gone. End the card on a held moment there, or use `"cut": "flash"`.
