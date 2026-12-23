// Runtime for scene.html. The page defines #stage with #shotLayer and its own .card elements, loads timeline.js, then this file.
// Cue attributes on card elements:  data-l="<line id>" (belongs to that line; visible afterwards; without it, the card's first line)
//   data-a="approved" (appears on that spoken word; "invoice#2" is its second use) or data-a="0..1" (at that fraction of the line; "125" is the spoken number)
//   paths draw on; .bar[data-w] appears, then goes from data-w0 to data-w px; .strike gets its line; [data-on] gets class "on" from its cue.
//   .type is typed 30 letters a second, .note written 40 a second, .ransom slaps one letter down every 0.1 s (from its cue, or from its line).
// style.json extras: reveal "slap" (lands at 110%, 98%, 100%), "twos": true (15 drawings a second), "boil": px (every piece wobbles, new pose every 8 frames).
// A card can hold a .board (a large picture, e.g. scenes/board.js from board.mjs) that its lines' `cam` keys fly over, like a recording:
//   keys take [x,y,w,h] or {"c": "place" | [x,y], "w": board px across}; a line without cam holds where the last one ended.
//   .pin inside the board stays the same size on screen at any zoom; data-at="place" puts it on a place from window.PLACES,
//   data-dx/data-dy shift it in screen px. data-u="<line id>" removes an element after that line.
//   data-ride="pathId" moves an element along that path, starting on data-go="word" (its own line) or data-go="<line id>:word", over data-dur seconds.
//   .sweep is painted on from the bottom up over data-dur (0.6 s). svg path.dashed draws on through a mask. data-dur sets any path's draw time.
// style.json decides how an element enters (reveal), how the camera moves (camera) and how pictures change (cut).
// cut "through": the old card rushes past the viewer while the new one comes up from behind it (THROUGH seconds in all).
// A style's own script (loaded before this file) may set window.pieceHook(card, line, p, t), called for every card drawn, and
// window.frameHook(line, p, t), called once a frame. Keep endless motion in frameHook and off the card, or the STILL check goes blind.
// window.problems lists broken cues; render.mjs and still.mjs stop on them. window.cardHooks[name](line, p, t) runs each frame for anything the attributes cannot express.
const $ = s => document.querySelector(s);
const clamp = k => k < 0 ? 0 : k > 1 ? 1 : k;
const ease = k => { k = clamp(k); return k < .5 ? 4*k*k*k : 1 - Math.pow(-2*k+2, 3)/2; };
const TL = window.TL, lines = TL.lines, clips = TL.clips, ST = TL.style;
const IDX = Object.fromEntries(lines.map((l, i) => [l.id, i])), NUM = 'zero one two three four five six seven eight nine ten eleven twelve'.split(' '),
  clean = w => { w = w.toLowerCase().replace(/[^a-z0-9]/g, ''); const n = NUM.indexOf(w); return n < 0 ? w : String(n); };
const snap = k => 1 - Math.pow(1 - clamp(k), 5), move = ST.camera === 'snap' ? snap : ease;
const stage = $('#stage'), img = $('#shot img'), shot = $('#shot'), spot = $('#spot'), speed = $('#speed'), cap = $('#cap');
const FIRST = {}; for (const l of lines) if (l.v.type === 'card' && !FIRST[l.v.card]) FIRST[l.v.card] = l.id;
// ink draws on: a solid path through its own dash, a dashed one through a solid copy in a mask
document.querySelectorAll('svg.wires path, svg path[data-a]').forEach((p, i) => {
  if (!p.classList.contains('dashed')) { p.setAttribute('pathLength', '1'); p.style.strokeDasharray = '1'; return; }
  const svg = p.ownerSVGElement, ns = 'http://www.w3.org/2000/svg', m = document.createElementNS(ns, 'mask'), c = p.cloneNode();
  m.id = 'inkmask' + i; m.setAttribute('maskUnits', 'userSpaceOnUse'); m.setAttribute('x', -1e5); m.setAttribute('y', -1e5); m.setAttribute('width', 2e5); m.setAttribute('height', 2e5);
  for (const a of ['class', 'data-a', 'data-l', 'data-u', 'id', 'style']) c.removeAttribute(a);
  c.style.stroke = '#fff'; c.style.fill = 'none'; c.style.strokeDasharray = '1'; c.style.markerEnd = 'none'; c.setAttribute('stroke-dasharray', '1'); c.setAttribute('pathLength', '1');
  c.style.strokeWidth = `calc(${(parseFloat(getComputedStyle(p).strokeWidth) || 6) + 12}px / var(--zs, 1))`; c.style.strokeDashoffset = 1;
  m.append(c); (svg.querySelector('defs') || svg.insertBefore(document.createElementNS(ns, 'defs'), svg.firstChild)).append(m);
  p.setAttribute('mask', `url(#${m.id})`); p._ink = c; });
let curSrc = '';
function frameAt(clip, t) { const f = clips[clip]; let lo = 0, hi = f.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (f[m][0] <= t) lo = m; else hi = m - 1; }
  return '../capture/' + clip + '/' + f[lo][1]; }
// the centre eases straight, the zoom eases in log space, so zooming out feels as quick as zooming in
function camAt(keys, p) { if (keys.length === 1) return keys[0].r;
  let i = 0; while (i < keys.length - 2 && p > keys[i+1].at) i++;
  const a = keys[i].r, b = keys[i+1].r, k = move((p - keys[i].at) / Math.max(1e-6, keys[i+1].at - keys[i].at));
  const w = Math.exp(Math.log(a[2]) + (Math.log(b[2]) - Math.log(a[2])) * k), h = w * a[3] / a[2];
  const cx = a[0] + a[2] / 2 + (b[0] + b[2] / 2 - a[0] - a[2] / 2) * k, cy = a[1] + a[3] / 2 + (b[1] + b[3] / 2 - a[1] - a[3] / 2) * k;
  return [cx - w / 2, cy - h / 2, w, h]; }
// seconds since the element's cue: negative before it, large once its line is over
function cueTime(line, a) { if (!a) return line.vs; if (+a <= 1) return line.vs + a * (line.ve - line.vs);
  const [w, n] = a.split('#'), hits = line.words.filter(q => q[0] === clean(w)); return hits[(n || 1) - 1]?.[1]; }
// an element belongs to its own data-l, else its nearest parent's, else the card's first line
const lineOf = (el, name) => el.closest('[data-l]')?.dataset.l || FIRST[name];
function since(el, name, line, t) { const own = lines[IDX[lineOf(el, name)]];
  if (IDX[own.id] !== IDX[line.id]) return IDX[own.id] < IDX[line.id] ? 99 : -1;
  return t - cueTime(line, el.dataset.a); }
window.since = since;
window.problems = [];
const PLACES = window.PLACES || {};
const place = (c, why) => { if (Array.isArray(c)) return c; if (!PLACES[c]) problems.push(`${why}: no place "${c}" in the board`); return PLACES[c] || [0, 0]; };
const rect = (r, why) => { if (Array.isArray(r)) return r; const [x, y] = place(r.c, why), w = r.w; return [x - w / 2, y - w * 9 / 32, w, w * 9 / 16]; };
// each card line's camera, starting where the card's camera last stopped
{ const last = {};
  for (const l of lines) { const v = l.v; if (v.type !== 'card') continue;
    let keys = v.cam ? v.cam.map(k => ({ at: k.at, r: rect(k.r, 'line ' + l.id) })) : null, prev = last[v.card];
    if (!keys) keys = prev ? [{ at: 0, r: prev }] : null;
    else if (keys[0].at > 0) keys.unshift({ at: 0, r: prev || keys[0].r });
    l._cam = keys; if (keys) last[v.card] = keys[keys.length - 1].r; } }
for (const el of document.querySelectorAll('[data-at]')) { const [x, y] = place(el.dataset.at, 'data-at'); el.style.left = x + 'px'; el.style.top = y + 'px'; }
for (const el of document.querySelectorAll('[data-dx],[data-dy]')) { el.style.setProperty('--dx', (+el.dataset.dx || 0) + 'px'); el.style.setProperty('--dy', (+el.dataset.dy || 0) + 'px'); }
for (const l of lines) if (l.v.type === 'card' && !document.getElementById('card-' + l.v.card)) problems.push(`line ${l.id}: no #card-${l.v.card} in scene.html`);
for (const c of document.querySelectorAll('.card')) { const name = c.id.slice(5);
  if (!FIRST[name]) { c.querySelectorAll('[data-a]').forEach(e => e.removeAttribute('data-a')); continue; }   // a card no line uses
  for (const e of c.querySelectorAll('[data-l]:not([data-a])')) e.dataset.a = '0';   // tied to a later line: arrives as that line starts
  for (const e of c.querySelectorAll('[data-a],[data-l],[data-go]')) { const id = lineOf(e, name), l = lines[IDX[id]];
    if (!l) { problems.push(`card ${name}: data-l="${id}" is not a line`); continue; }
    for (let w of [e.dataset.a, e.dataset.go]) { let m = l, mid = id; if (w?.includes(':')) { [mid, w] = w.split(':'); m = lines[IDX[mid]]; if (!m) { problems.push(`card ${name}: data-go="${e.dataset.go}" names no line`); continue; } }
      if (w && cueTime(m, w) === undefined) problems.push(`card ${name}, line ${mid}: "${w}" was not heard. Heard: ${m.words.map(q => q[0]).join(' ')}`); } }
  for (const e of c.querySelectorAll('[data-u]')) if (IDX[e.dataset.u] === undefined) problems.push(`card ${name}: data-u="${e.dataset.u}" is not a line`);
  for (const e of c.querySelectorAll('[data-ride]')) if (!document.getElementById(e.dataset.ride)) problems.push(`card ${name}: no path #${e.dataset.ride} to ride`); }
// letters of .type/.note/.ransom become spans, so they can arrive one at a time
const RATE = el => el.classList.contains('ransom') ? 10 : el.classList.contains('note') ? 40 : 30;
const slapAt = s => { const q = Math.floor(s * 15) * 2; return s < 0 ? 0 : q === 0 ? 1.1 : q === 2 ? .98 : 1; };
const hash = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
for (const el of document.querySelectorAll('.type,.note,.ransom')) { const out = [];
  for (const n of [...el.childNodes]) { if (n.nodeType !== 3) continue;
    for (const c of n.textContent) { const sp = document.createElement('span'); sp.className = c.trim() ? 'ch' : 'ch sp'; sp.textContent = c; el.insertBefore(sp, n); out.push(sp); }
    n.remove(); }
  el._ch = out; }
const flash = Object.assign(document.createElement('div'), { id: 'flash' }); stage.append(flash);
const THROUGH = .62;
// how the new picture arrives; `content` is the card or the recording
function arrive(content, line, t) { const k = clamp((t - line.vs) / .28), e = snap(k), c = line.cut;
  content.style.opacity = c === 'fade' || c.startsWith('slide') ? e : c === 'through' ? clamp((t - line.vs - .1) / .08) : 1;
  content.style.scale = c === 'through' && t - line.vs < THROUGH ? .2 + .8 * snap((t - line.vs - .1) / (THROUGH - .1)) : ''; content.style.filter = content.style.zIndex = '';
  content.style.translate = { 'slide-left': `${90 * (1 - e)}px 0`, 'slide-right': `${-90 * (1 - e)}px 0`, 'slide-up': `0 ${70 * (1 - e)}px` }[c] || 'none';
  flash.style.opacity = c === 'flash' ? .8 * (1 - clamp((t - line.vs) / .2)) : 0; }
// every cued element of a card, as it is at time t of one of the card's lines
function drawCard(card, line, p, t) { const v = line.v;
  const board = card.querySelector('.board'); let zs = 1;
  if (board && line._cam) { const r = camAt(line._cam, p); zs = 1600 / r[2];
    board.style.transform = `scale(${zs}) translate(${-r[0]}px, ${-r[1]}px)`; board.style.setProperty('--zs', zs.toFixed(4)); }
  for (const el of card.querySelectorAll('[data-a]')) { const k = clamp(since(el, v.card, line, t) / 0.25);
    if (el.tagName === 'path') { const k = clamp(since(el, v.card, line, t) / (+el.dataset.dur || ST.ink || .25));
      (el._ink || el).style.strokeDashoffset = 1 - k; el.style.markerEnd = k < 1 ? 'none' : ''; continue; }   // the head goes on last
    if (el.classList.contains('sweep')) { const e = ease(clamp(since(el, v.card, line, t) / (+el.dataset.dur || .6)));
      el.style.clipPath = `inset(${(100 * (1 - e)).toFixed(2)}% 0 0 0)`; el.style.opacity = e > 0 ? 1 : 0; continue; }
    if (el.dataset.on !== undefined) { el.classList.toggle('on', k > 0); continue; }
    if (el.classList.contains('strike')) { el.style.textDecorationColor = k > 0 ? 'currentColor' : 'transparent'; el.style.opacity = 1 - .45 * k; continue; }
    if (el.dataset.w) { el.style.opacity = k; el.style.width = (+el.dataset.w0 + (el.dataset.w - el.dataset.w0) * ease(clamp(since(el, v.card, line, t) / 0.9))) + 'px'; continue; }
    if (el._ch) continue;
    if (ST.reveal === 'slap') { const s = since(el, v.card, line, t); el.style.opacity = s >= 0 ? 1 : 0; el._k = slapAt(s); el.style.scale = el._k; continue; }
    el.style.opacity = k;
    if (ST.reveal === 'rise') el.style.translate = `0 ${18 * (1 - snap(k))}px`; }
  for (const el of card.querySelectorAll('.type,.note,.ransom')) { const s = since(el, v.card, line, t), r = RATE(el);
    el.style.opacity = s >= 0 ? 1 : 0;
    el._ch.forEach((c, i) => { const ds = s - i / r; c.style.opacity = ds >= 0 ? 1 : 0;
      if (el.classList.contains('ransom')) c.style.scale = slapAt(ds); }); }
  for (const el of card.querySelectorAll('[data-ride]')) { const path = document.getElementById(el.dataset.ride), L = path.getTotalLength();
    const g = (el.dataset.go || el.dataset.a || '').split(':'), gid = g.length > 1 ? g[0] : lineOf(el, v.card), w = g[g.length - 1];
    const go = IDX[gid] < IDX[line.id] ? 99 : IDX[gid] > IDX[line.id] ? -1 : t - cueTime(line, w);
    const q = path.getPointAtLength(L * ease(clamp(go / (+el.dataset.dur || 1))));
    el.style.left = q.x + 'px'; el.style.top = q.y + 'px'; }
  for (const el of card.querySelectorAll('.board .pin')) el.style.scale = (el._k ?? 1) / zs;
  for (const el of card.querySelectorAll('[data-u]')) el.style.visibility = IDX[line.id] > IDX[el.dataset.u] ? 'hidden' : '';
  window.cardHooks?.[v.card]?.(line, p, t); window.pieceHook?.(card, line, p, t); }
// the old card's side of "through": it grows past the frame, blurring, and is gone just after the new one shows
function leave(card, line, t) { const k = clamp((t - line.vs) / .3); if (k >= 1) return;
  card.style.display = 'block'; card.style.translate = 'none'; card.style.zIndex = 2; card.style.scale = Math.exp(1.9 * k * k); card.style.opacity = 1 - clamp((k - .55) / .45); card.style.filter = k > .2 ? `blur(${(5 * k * k).toFixed(1)}px)` : ''; }
window.setTime = async function (t) {
  if (ST.twos) t = Math.floor(t * 15 + 1e-6) / 15;
  let line = lines[0]; for (const l of lines) if (t >= l.vs) line = l;
  const p = clamp((t - line.vs) / (line.ve - line.vs)), v = line.v;
  document.body.dataset.beat = line.beat || '';
  cap.textContent = (t >= line.start - 0.15 && t <= line.end + 0.45) ? line.cap : '';
  for (const c of document.querySelectorAll('.card')) c.style.display = 'none';
  $('#shotLayer').style.display = 'none'; spot.style.opacity = 0; speed.textContent = '';
  stage.classList.toggle('shot', v.type !== 'card'); stage.style.scale = stage.style.opacity = '';
  if (v.type === 'card') {
    const card = $('#card-' + v.card), prev = lines[IDX[line.id] - 1]; card.style.display = 'block'; arrive(card, line, t); drawCard(card, line, p, t);
    if (line.cut === 'through' && prev?.v.type === 'card' && prev.v.card !== v.card && t - line.vs < .3) { const old = $('#card-' + prev.v.card); drawCard(old, prev, 1, line.vs); leave(old, line, t); }
  } else {
    $('#shotLayer').style.display = 'block'; arrive($('#shotLayer'), line, t); let src = v.src;
    if (line.cut === 'through') { const s = $('#shotLayer').style; stage.style.scale = s.scale; stage.style.opacity = s.opacity; s.scale = ''; s.opacity = 1; }   // the frame comes up with its picture
    if (v.type === 'clip') { const span = v.to - v.from, dur = line.ve - line.vs;
      src = frameAt(v.clip, span <= dur ? Math.min(v.to, v.from + (t - line.vs)) : v.from + span * p);
      if (span > dur * 1.25) speed.textContent = 'played at ×' + (span / dur).toFixed(1); }
    if (src !== curSrc) { curSrc = src; img.src = src; }
    try { await img.decode(); } catch (e) {}
    const r = camAt(v.cam || [{ at: 0, r: [0, 0, 1600, 900] }], p), s = 1600 / r[2];
    shot.style.transform = `scale(${s}) translate(${-r[0]}px, ${-r[1]}px)`;
    if (v.spot && p >= v.spot.from && p <= v.spot.to) { const [x, y, w, h] = v.spot.r;
      Object.assign(spot.style, { left: (x-6)+'px', top: (y-5)+'px', width: (w+12)+'px', height: (h+10)+'px', opacity: Math.min(1, (p - v.spot.from) / 0.04, (v.spot.to - p) / 0.04), outlineWidth: (2/s)+'px' }); }
  }
  window.frameHook?.(line, p, t);
  // what the viewer sees, as a string: render.mjs compares it over time to find pictures that stand still
  window.sig = v.type === 'card' ? $('#card-' + v.card).outerHTML.replace(/--b[xyr]:[^;]*;\s*/g, '') : img.src + shot.style.transform + spot.style.opacity;
  // boil comes after the signature, so the STILL check still sees a picture whose pieces only wobble
  if (ST.boil && v.type === 'card') { const step = Math.floor(t * 30 / 8);
    document.body.dataset.boil = step % 3; document.querySelectorAll('.boil-seed').forEach(n => n.setAttribute('seed', step % 3 + 1));
    const card = $('#card-' + v.card);
    [...card.children, ...card.querySelectorAll('.board .pin')].forEach((el, i) => { const b = ST.boil; if (el.classList.contains('board')) return;
      el.style.setProperty('--bx', ((hash(i, step) * 2 - 1) * b).toFixed(2) + 'px'); el.style.setProperty('--by', ((hash(i + 50, step) * 2 - 1) * b).toFixed(2) + 'px');
      el.style.setProperty('--br', ((hash(i + 99, step) * 2 - 1) * b * .27).toFixed(2) + 'deg'); }); }
  await document.fonts.ready;
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
};
document.fonts.load('800 20px Archivo').then(() => { window.ready = true; }, () => { window.ready = true; });
