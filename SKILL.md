---
name: make-video-v2
description: Make a narrated video in your cloned voice, in any format (demo, explainer, weekly update, launch) and any style.
disable-model-invocation: true
---

# Make video

A video is three separate choices:

- **Format**: what the video is for. It sets the beats, the length and the sources. One file in [formats/](formats/).
- **Style**: how the video feels. It sets the look, pace, cuts, camera and sound. One folder in [styles/](styles/).
- **Principles**: what makes any video work. They are below and hold for every format and style.

The **voice is the timeline**. Each narration line is one picture, cut to the length of the spoken line.

## Principles

When two of these conflict, the higher one wins.

1. **True.** Every number, name, date and release state is real and current. A line also borrows meaning from the line before it: a staff-only page announced right after a security fix sounded like part of the breach. Read neighbouring lines together.
2. **Earns its place.** Remove any line, picture, cut, camera move, colour or sound. If the viewer loses nothing, it stays out. When one picture does the work of three, use one.
3. **The opening is the promise.** The first frame, seen as a still with no sound, says what this is. The first tenth of the video says what it is and why the viewer should care, and then the thing itself is on screen.
4. **Each beat creates the need for the next.** Join the beats with "but" or "so". A join that only reads as "and then" means a beat to move, merge or cut. In a demo, let one action cause the next: play the song too loud, then turn it down by voice.
5. **Show it.** Whatever a line names is on screen while it is named. A feature that is announced is seen.
6. **Once.** Show an action in full the first time. After that, cut straight to its result. Waiting, loading and typing are cut to their first and last moment.
7. **Land on the word.** An element, a camera move or an effect peaks on the spoken word that names it.
8. **One focus.** One thing is bright, moving or marked, and everything around it is quiet.
9. **The eye stays put.** Across a cut, the subject stays at the same place on screen and movement keeps its direction. Before and after share position and scale, so the change is the only difference.
10. **Pace has contrast.** Mark the loudest moment and the quietest one. Quick lines lead into a held one; a pause or a silence goes right before the line that matters most. Pauses that change no meaning are removed.

## Steps

1. **Choose the format and the style.** Read the format file. Take the format's usual style unless the user names a feeling, a reference video or a brand; then read [styles/README.md](styles/README.md), which covers picking, adjusting and deriving a style. Done when you can state both, and the length, in one sentence.

2. **Agree the beats.** Show the user a table: beat, seconds, what is on screen, source (a PR, a doc, a live screen), release state (live, on staging, planned), and the "but" or "so" that leads to the next beat. Mark the loudest and the quietest moment. Ask for the release state of anything you could not verify; a merged PR says nothing about where it runs. Done when the user has answered.

3. **Set up** `~/demos/<slug>/`, from this skill's folder: `cp -R kit/. example/script.json styles/<style>/style.json ~/demos/<slug>/`, then `example/scene.html` into its `scenes/`, and `styles/<style>/look.css` to `scenes/style.css`. When the style has its own `kit/` folder, copy it in last: `cp -R styles/<style>/kit/. ~/demos/<slug>/` (some styles, such as vox and shonen, bring their own runtime, fonts, sounds and an example scene; read the style's `STORY.md`). Run `npm i` there. Every command below runs in that folder.

4. **Watch a draft.** Write `script.json`, one spoken sentence per line, in the user's own way of speaking. `say` is what the voice reads (`M.C.P.`, numbers as words) and `cap` is what the caption shows; the docstring of `build.py` has the full format. Draw rough cards in `scenes/scene.html`, then run `python3 build.py` and `node render.mjs sheet`. Lines without a voice get an estimated length, so the whole video can be judged before anything slow runs. Use a placeholder card for footage you do not have yet. Done when the length fits the format, and every line has been tested against principles 2 to 6 and the failing ones cut or moved.

5. **Capture**, if the format uses recordings, as the format file says. Then change the narration to fit what the recordings show.

6. **Voice it.** Run `python3 voice.py` in the background. It voices only new and reworded lines, at 8 to 10 seconds of compute per spoken second. Fix every `MISSING` word that is a real word by rewording the line, since the same text gives the same slur. Done when each remaining miss is a name the transcriber misspells, or a sound-alike you have noted for the report.

7. **Finish the pictures.** Read [look.md](look.md), and [sound.md](sound.md) when the style or the user wants music or effects. Cue each element on its word. Run `python3 build.py`, `node still.mjs <id> <id> <id>` on a title, a busy card and a recording, and `node render.mjs <from> <to>` on the ten seconds with the most motion. Show the user those frames and `out/preview.mp4`. Done when the user accepts the style.

8. **Check, then render.** Run `node render.mjs sheet` and read every `out/sheet_N.jpg` against the checks in look.md. Every `STILL` it lists is a picture that outstayed the style: add a change on a word, shorten the line, or keep it because the stillness is the point. Repeat until clean, then `node render.mjs` for `out/video.mp4`.

9. **Report.** Embed the video. You cannot hear it, so say so and list the words, pauses and sounds worth a listen. List anything the narration mentions that is never shown. Stop the bridge if it ran (`pkill -f "node bridge.mjs"`). When the user corrects something that would apply to the next video too, offer to write it into the style, the format or the principles here.

## Facts that cost a retake

- Ask the user before any write on a real environment. Record up to an action that cannot be undone, and decline it on camera.
- A clip longer than its line plays faster and the frame says so. Past ×3 it is a blur: use two clip ranges and skip the wait.
- One voice generation runs at a time. Rendering at the same moment slows both.
- The voice says "eval" as "evil". Write "a test with known answers".
- The user will not watch a slow video: "no one will watch seven minutes long". When a video feels long, cut lines first, then raise `tempo`.

The principles come from 16 editing lessons, transcribed in `/Users/chirag18/zenskar/transcripts/`, and from the user's notes on five earlier videos in `~/demos/`.
