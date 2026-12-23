// node render.mjs            full render -> out/frames + out/video.mp4
// node render.mjs sheet      one frame every 2.5 s -> out/sheet_N.jpg, plus a list of pictures that stand still longer than style.hold
// node render.mjs 70.2 75.3  before a full render: that range with sound -> out/preview.mp4. After one: re-renders the range into out/video.mp4
//                            (only while the timeline is unchanged; after a voice or line change, render in full)
import { chromium } from 'playwright-core';
import fs from 'fs';
import { execFileSync } from 'child_process';
const FPS = JSON.parse(fs.readFileSync('style.json', 'utf8')).fps || 30, a = process.argv.slice(2), sheet = a[0] === 'sheet';
const dir = process.cwd() + '/out/' + (sheet ? 'sheet_frames' : 'frames') + '/';
fs.rmSync(sheet ? dir : dir + 'none', { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
const url = 'file://' + process.cwd() + '/scenes/scene.html';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--allow-file-access-from-files'] });
const probe = await browser.newPage(); await probe.goto(url); await probe.waitForFunction('window.ready');
const { D, hold, problems, L } = await probe.evaluate(() => ({ D: TL.duration, hold: TL.style.hold, problems, L: TL.lines.map(l => [l.id, l.vs, l.ve]) }));
if (problems.length) { console.log(problems.join('\n')); await browser.close(); process.exit(1); }
const from = sheet ? 0 : +(a[0] || 0), to = sheet ? D : +(a[1] || D), step = sheet ? 2.5 * FPS : 1, total = Math.round(D * FPS);
const frames = []; for (let f = Math.round(from * FPS); f < Math.min(total, Math.round(to * FPS)); f += step) frames.push(f);
let next = 0;
await Promise.all([...Array(4)].map(async () => {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await page.goto(url); await page.waitForFunction('window.ready');
  while (next < frames.length) { const i = next++, f = frames[i];
    await page.evaluate(t => window.setTime(t), f / FPS);
    await page.screenshot({ path: dir + String(sheet ? i : f).padStart(6, '0') + '.jpg', type: 'jpeg', quality: 93 }); }
}));
if (sheet) { let last, since = 0, n = 0; const say = end => { if (end - since > hold) { n++; console.log(`STILL ${since.toFixed(1)}-${end.toFixed(1)}  ${(end - since).toFixed(1)}s  lines ${L.filter(l => l[1] < end - .2 && l[2] > since + .2).map(l => l[0]).join(' ')}`); } };
  for (let t = 0; t < D; t += .4) { const s = await probe.evaluate(async t => { await setTime(t); return sig; }, t); if (s !== last) { if (last) say(t); last = s; since = t; } }
  say(D); console.log(n ? `${n} pictures stand still longer than ${hold}s` : `no picture stands still longer than ${hold}s`); }
await browser.close();
const ff = args => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args]);
if (sheet) { ff(['-framerate', '1', '-i', dir + '%06d.jpg', '-vf', 'scale=800:-1,tile=4x5', '-frames:v', String(Math.ceil(frames.length / 20)), 'out/sheet_%d.jpg']); console.log('sheets:', Math.ceil(frames.length / 20), 'in out/'); }
else if (fs.readdirSync(dir).filter(f => f.endsWith('.jpg')).length < total) {   // no full render yet: the range alone
  ff(['-framerate', String(FPS), '-start_number', String(frames[0]), '-i', dir + '%06d.jpg', '-ss', String(from), '-i', 'out/audio.wav', '-frames:v', String(frames.length), '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', 'out/preview.mp4']);
  fs.rmSync(dir, { recursive: true }); console.log('out/preview.mp4', from, 'to', to, 's'); }
else { ff(['-framerate', String(FPS), '-i', dir + '%06d.jpg', '-i', 'out/audio.wav', '-frames:v', String(total), '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', 'out/video.mp4']); console.log('out/video.mp4', D, 's'); }
