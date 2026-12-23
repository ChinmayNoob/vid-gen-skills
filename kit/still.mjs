// node still.mjs 02 10 16   one frame near the end of each named line -> out/look_<id>.jpg (look previews before a full render)
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel:'chrome', headless:true, args:['--allow-file-access-from-files'] });
const p = await b.newPage({ viewport:{ width:1920, height:1080 } });
await p.goto('file://'+process.cwd()+'/scenes/scene.html'); await p.waitForFunction('window.ready');
const bad = await p.evaluate(() => window.problems); if (bad.length) { console.log(bad.join('\n')); await b.close(); process.exit(1); }
const TL = await p.evaluate(() => window.TL.lines.map(l => [l.id, l.ve]));
for (const id of process.argv.slice(2)) { const t = TL.find(x => x[0]===id)[1] - 0.3;
  await p.evaluate(t => window.setTime(t), t); await p.screenshot({ path:`out/look_${id}.jpg`, type:'jpeg', quality:88 }); }
await b.close();
