# Telling a story in arcade

Read this after the format file, before the beat table. The style is chosen on purpose: it suits growth, adoption, a streak, anything where one number went up in steps. It does not suit bad news, security, or money someone owes.

## What makes it work

1. **The chart is the level.** The platforms are the bars, drawn to one scale from the real numbers. The robot climbs what the user's product climbed.
2. **One number is the score.** It stays in the corner for the whole video and only moves when the robot lands somewhere.
3. **Everything steps.** 15 drawings a second, one 5 px grid, five colours. No fades, no easing, nothing half visible.
4. **Gold is ours and now; red is before or lost.** Nothing else has a colour.

## Shape

1. **Where it started.** The name, the robot on the first platform.
2. **What held it back.** The `.steps` blocks, a `.meter` that is mostly empty.
3. **What changed.** Blocks go out, the meter fills.
4. **The climb.** One hop a line: a date, a number.
5. **Level up.** The `.banner`, once, on the loudest word. A pause of about a second after it.
6. **What starts now.**

## Write for it

- At most two rows of 36 letters a caption, sentence case. The talking box types them.
- One hop is one fact, cued on its date ("spring"), since a number above twelve may be heard as digits. `data-n` holds the number.
- At most 5 platforms, 71 steps tall at most: set `data-unit` to the tallest number divided by 71, rounded up.
- The score and "+2,700" are worked out from the platforms. Check that the differences add up to what the banner says.
- If a card comes back later, the score carries on. Hide a title with `data-u`.

## Sound

| Sound | Use on |
|---|---|
| `jump`, then `land gem` | `data-sfx` and `data-sfx-end` of a `.hop`. The last hop takes `land` alone: the banner is its prize |
| `cut` | `.steps`, one note a block |
| `count` | `data-sfx-end` of a `.meter` |
| `levelup` | the `.banner`; its chord falls on the word |
| `blip` | a label |
| `tune` | under the voice, `-18` dB. `"drop"` the line that says what was wrong |

## Check in the frames

- Every `left`, `top` and `width` is a multiple of 5, or edges shimmer.
- Nothing is written where the robot stands or lands: it is 140 x 150 px.
- The first and the last platform are still to scale with each other. A platform too low to see means the story is not a climb: use another style.
