# Product demo

**For.** The user's team or customers, who want to see it work. One to five minutes; ask which audience. Usual style: `navy` for the team, `studio` for customers.

**Beats.** The headline change in one sentence, the product working, smaller changes, a three-line close. Lead with what the viewer can use today. Give unfinished work one line that says so, or leave it out.

**Sources.** Merged PRs in the window (titles first, then bodies of the ones you show; the user's frontend PRs carry screenshots and a test plan with prompts that worked), the repo's `.context/` folder, then the live app.

**Scout before the script.** Walk every beat in the app once, unrecorded. Done when each beat has a URL, the exact clicks or prompt, and a screenshot you have looked at. Rewrite any beat the app cannot show. Make sure the data the demo needs exists first.

**Capture.**
1. The user turns on Chrome remote debugging and signs in. Run `node bridge.mjs <part-of-the-app-url> &`. They allow the connection once; the bridge holds it open, so send everything through `run.sh`. One `run.sh` call must finish inside 170 seconds, so split long waits across calls.
2. `./run.sh "await kit.viewport()"` for a sharp 1600×900 frame.
3. One recording per beat: put the app in its starting state, `kit.start('c1')`, `kit.mark('name')` before and after each action, `kit.clickOn(locator)` and `kit.type(locator, text)` so the cursor is seen moving, `kit.stop()`. It returns the marks with their times.
4. `kit.still('name')` for a screen that does not move.

A clip's `from` and `to` take mark names (`"open"`, `"filtered+0.5"`), so a retake keeps the timeline valid. The recorder writes a frame only when the screen changes, so the `last` mark is the final change. An AI feature answers differently on each take: write the line for the take you have.

For a desktop app such as Slack, adapt `~/demos/weekly-2026-12-17/rec_slack.py`, which writes the same `capture/<name>/` format. Storybook stalls under automation: capture the component inside the app, or ask the user for a screenshot.
