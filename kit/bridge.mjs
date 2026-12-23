// One long-lived connection to the user's Chrome (remote debugging on), so Chrome asks permission once.
// Start: node bridge.mjs [url-substring-of-the-tab]   Then: ./run.sh '<js using page, kit>' [screenshot.png]
import http from 'http';
import fs from 'fs';
import { chromium } from 'playwright-core';
const [port, wsPath] = fs.readFileSync(process.env.HOME + '/Library/Application Support/Google/Chrome/DevToolsActivePort', 'utf8').trim().split('\n');
const browser = await chromium.connectOverCDP(`ws://127.0.0.1:${port}${wsPath}`, { timeout: 300000 });
const ctx = browser.contexts()[0];
const match = process.argv[2];
let page = (match && ctx.pages().find(p => p.url().includes(match))) || await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
const CAP = process.cwd() + '/capture';
let rec = null, pos = { x: 800, y: 450 };
cdp.on('Page.screencastFrame', f => {
  if (rec) { const n = 'f' + String(rec.frames.length).padStart(5, '0') + '.jpg'; fs.writeFileSync(rec.dir + '/' + n, Buffer.from(f.data, 'base64')); rec.frames.push({ f: n, t: f.metadata.timestamp }); }
  cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
});
const cursorJs = `(()=>{ if(window.__cur) return; const c=document.createElement('div'); window.__cur=c; c.style.cssText='position:fixed;z-index:2147483647;pointer-events:none;width:22px;height:22px;left:-50px;top:-50px;transition:transform .08s'; c.innerHTML='<svg width="22" height="22" viewBox="0 0 22 22"><path d="M3 2l15 8-6.5 1.8L9 18z" fill="#111" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>'; const add=()=>document.body&&document.body.appendChild(c); add(); document.addEventListener('DOMContentLoaded',add); document.addEventListener('mousemove',e=>{c.style.left=e.clientX-3+'px';c.style.top=e.clientY-2+'px'; if(!c.isConnected) add();},true); document.addEventListener('mousedown',()=>c.style.transform='scale(.8)',true); document.addEventListener('mouseup',()=>c.style.transform='',true); })()`;
await page.addInitScript(cursorJs); await page.evaluate(cursorJs).catch(() => {});
const kit = {
  // sharp fixed frame: 1600x900 CSS px at 2x gives 3200x1800 recordings
  viewport: (w = 1600, h = 900, dpr = 2) => cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: false }),
  start: async name => { const dir = CAP + '/' + name; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); rec = { dir, frames: [], marks: [] }; await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, everyNthFrame: 1 }); },
  mark: m => rec.marks.push({ m, t: Date.now() / 1000 }),
  stop: async () => { await cdp.send('Page.stopScreencast'); const r = rec; rec = null; const t0 = r.frames[0].t;
    fs.writeFileSync(r.dir + '/index.json', JSON.stringify({ frames: r.frames, marks: r.marks }));
    return { frames: r.frames.length, seconds: +(r.frames.at(-1).t - t0).toFixed(1), marks: r.marks.map(x => x.m + '@' + (x.t - t0).toFixed(1)) }; },
  still: async name => { fs.mkdirSync(CAP, { recursive: true }); const r = await cdp.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(`${CAP}/${name}.png`, Buffer.from(r.data, 'base64')); },
  moveTo: async (x, y, ms = 600) => { const steps = Math.max(8, Math.round(ms / 16)), { x: x0, y: y0 } = pos;
    for (let i = 1; i <= steps; i++) { const k = i / steps, e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; await page.mouse.move(x0 + (x - x0) * e, y0 + (y - y0) * e); await page.waitForTimeout(ms / steps); } pos = { x, y }; },
  clickOn: async (loc, ms = 700) => { const b = await loc.boundingBox(); await kit.moveTo(b.x + b.width / 2, b.y + b.height / 2, ms); await page.waitForTimeout(200); await page.mouse.down(); await page.waitForTimeout(70); await page.mouse.up(); },
  type: async (loc, text, delay = 38) => { await kit.clickOn(loc, 600); await loc.pressSequentially(text, { delay }); },
};
http.createServer(async (req, res) => {
  let body = ''; for await (const c of req) body += c;
  const shot = new URL(req.url, 'http://x').searchParams.get('shot'); let out;
  try { const r = await new Function('page', 'kit', 'ctx', `return (async()=>{ ${body} })()`)(page, kit, ctx);
    out = r === undefined ? '' : typeof r === 'string' ? r : JSON.stringify(r, null, 1); } catch (e) { out = 'ERR ' + String(e.message).slice(0, 800); }
  try { if (shot) await page.screenshot({ path: shot }); } catch (e) { out += '\nSHOTERR ' + e.message.slice(0, 200); }
  res.end(out + '\nURL ' + page.url() + '\n');
}).listen(9333, '127.0.0.1', () => console.log('bridge up'));
