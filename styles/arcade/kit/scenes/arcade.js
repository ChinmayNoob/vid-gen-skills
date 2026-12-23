// Arcade runtime. scene.html loads it AFTER engine.js. It keeps the score, types the captions, builds the platforms to scale and jumps the robot between them.
// Everything runs on absolute time and in steps: style.json has "twos", so there are 15 drawings a second, and nothing is ever half visible.
// A mistake in scene.html is added to window.problems, which stops the render and says what to write.
(() => {
const GROUND = 620, STEP = 1 / 15, COLS = 36;
const PAL = { c: '#f4ecd0', s: '#b9b59b', d: '#10242b', g: '#f5b83d' };
const BODY = '......gg...... ......cc...... ..cccccccccc.. .cccccccccccc. .cccccccccccc. .ccddddddddcc. .ccddddggddcc. .ccddddddddcc. .cccccccccccc. .cccccccccccs. .ccccccccccss. ..ssssssssss..'.split(' ');
const LEGS = { stand: ['...cc....cc...', '...cc....cc...', '..ccc...ccc...'], jump: ['..cc......cc..', '.cc........cc.', '..............'], land: ['..cccc..cccc..'] };
const GEM = '...g... ..ggg.. .ggcgg. ggcgggg .ggggg. ..ggg.. ...g...'.split(' ');
const make = (tag, cls, to, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; to?.append(e); return e; };
const paint = (c, rows, w, h) => { c.width = w; c.height = h; const g = c.getContext('2d'); rows.forEach((r, j) => [...r].forEach((q, i) => { if (PAL[q]) { g.fillStyle = PAL[q]; g.fillRect(i, j + h - rows.length, 1, 1); } })); };
const five = v => Math.round(v / 5) * 5, fmt = n => Math.round(n).toLocaleString('en-US'), px = v => parseFloat(v) || 0;
const show = (e, on) => { e.style.opacity = on ? 1 : 0; };
const wrap = s => { const out = ['']; for (const w of s.split(' ')) { const l = out[out.length - 1]; if (l && l.length + 1 + w.length > COLS) out.push(w); else out[out.length - 1] = l ? l + ' ' + w : w; } return out; };

{ const c = make('canvas'); c.width = c.height = 2; const g = c.getContext('2d'); g.fillStyle = '#1d3d43'; g.fillRect(0, 0, 1, 1); g.fillRect(1, 1, 1, 1);
  const s = document.createElement('style'); s.textContent = `:root { --dither:url(${c.toDataURL()}) 0 0/10px 10px; } .plat .body, .steps > * { image-rendering:pixelated; }`; document.head.append(s); }
const sky = make('canvas'); sky.width = 320; sky.height = 124; sky.style.cssText = 'left:0;top:0;width:1600px;height:620px';
for (let i = 0; i < 26; i++) { const g = sky.getContext('2d'); g.fillStyle = i % 5 ? '#8fb0a6' : PAL.c; g.fillRect(Math.floor(hash(i, 1) * 320), 38 + Math.floor(hash(i, 2) * 56), 1, 1); }
const ground = make('div'); ground.id = 'ground'; stage.prepend(sky, ground);
const hud = make('div', '', stage); hud.id = 'hud'; const hLab = make('small', '', hud), hVal = make('b', '', hud), hLev = make('i', '', hud);
const dlg = make('div', '', stage); dlg.id = 'dlg'; const say = make('span', '', dlg), caret = make('i', '', dlg);
const fx = make('canvas', '', stage); fx.width = 320; fx.height = 180; fx.style.cssText = 'left:0;top:0;width:1600px;height:900px;z-index:5'; const dot = fx.getContext('2d');

const cards = {}, score = []; let start = null, levels = [], digits = 1;
for (const card of document.querySelectorAll('.card')) { const name = card.id.slice(5); if (!FIRST[name]) continue;
  const bad = m => problems.push(`card ${name}: ${m}`), all = s => [...card.querySelectorAll(s)];
  const when = e => { const l = lines[IDX[lineOf(e, name)]]; return !l || e.dataset.a === undefined ? -99 : cueTime(l, e.dataset.a) ?? 1e9; }, dur = e => +e.dataset.dur || .8;
  const at = {}, unit = +card.dataset.unit, S = cards[name] = { card, at };
  S.plats = all('.plat').map(el => { const n = +el.dataset.n, h = Math.round(n / unit), left = px(el.style.left), w = px(el.style.width), top = GROUND - h * 5;
    if (!unit) bad('platforms need data-unit on the card: how many of the metric one 5 px step stands for'); else if (h > 71) bad(`platform ${n} is ${h} steps tall and 71 fit; data-unit must be at least ${Math.ceil(n / 71)}`); else if (h < 3) bad(`platform ${n} is too low to see at data-unit="${unit}"`);
    if (left % 5 || w % 5) bad(`platform ${n}: left and width must be multiples of 5`); digits = Math.max(digits, String(n).length);
    const body = make('div', 'body', el); body.style.top = top + 'px'; body.style.height = GROUND - top + 'px'; const gem = make('canvas', '', el); paint(gem, GEM, 7, 7); gem.style.cssText = `left:${five(w / 2 - 35)}px;top:${top - 100}px;width:70px;height:70px`; make('span', 'lab', el, fmt(n));
    const p = { el, gem, n, cx: left + w / 2, left, top, T: when(el), hit: 1e9 }; if (el.id) at[el.id] = p; return p; });
  S.steps = all('.steps').map(el => { const n = +el.dataset.n, b = [...Array(n)].map((_, i) => { const e = make('div', '', el, i + 1); e.style.left = i * 180 + 'px'; at[`${el.id}-${i + 1}`] = { cx: px(el.style.left) + i * 180 + 80, top: px(el.style.top) }; return e; }); return { el, b, T: when(el), keep: +el.dataset.keep || n }; });
  S.meters = all('.meter').map(el => { const n = +el.dataset.n, from = +el.dataset.from || 0, to = +(el.dataset.to ?? from); make('small', '', el, el.dataset.lab || ''); const v = make('b', '', el); return { el, v, n, from, to, T: when(el), D: dur(el), cued: el.dataset.a !== undefined, seg: [...Array(n)].map((_, i) => { const e = make('i', '', el); e.style.left = i * 80 + 'px'; return e; }) }; });
  S.banner = all('.banner').map(el => { const b = el.querySelector('b'), out = [...b.textContent].map(c => c); b.textContent = ''; const T = when(el); if (el.dataset.level) levels.push({ T, s: el.dataset.level }); return { el, T, ch: out.map(c => make('span', '', b, c)), sub: [...el.querySelectorAll('span:not(b span), small')] }; })[0];
  const need = (id, e) => { if (!at[id]) bad(`the robot cannot stand on "${id}"; there is ${Object.keys(at).join(', ') || 'nothing with an id'}`); return at[id] || { cx: 800, top: GROUND }; };
  S.bot = all('.bot').map(el => { const from = need(el.dataset.on), c = make('canvas', '', el); c.style.cssText = 'left:0;top:0;width:140px;height:150px'; from.hit = -99; if (from.n !== undefined && start === null) start = from.n;
    let last = from, end = -99; const hops = all('.hop').map(e => ({ T: when(e), D: dur(e), to: need(e.dataset.to), w: e.dataset.a })).sort((a, b) => a.T - b.T);
    for (const h of hops) { if (h.T < end) bad(`the hop on "${h.w}" starts before the robot has landed`); h.from = last; last = h.to; end = h.T + h.D; h.to.hit = Math.min(h.to.hit, end);
      if (h.to.n !== undefined) { score.push({ T: h.T, D: h.D, to: h.to.n }); if (h.from.n !== undefined) { h.plus = make('div', 'plus', card, (h.to.n >= h.from.n ? '+' : '-') + fmt(Math.abs(h.to.n - h.from.n))); } } }
    return { el, c, from, hops }; })[0]; }
score.sort((a, b) => a.T - b.T);
for (const l of lines) if (l.v.type === 'card' && wrap(l.cap).length > 2) problems.push(`line ${l.id}: the caption is longer than two rows of ${COLS}; shorten its "cap"`);

// one parabola through both tops, 60 px over the higher one (less under the score line)
function fly(h, k) { const top = Math.max(Math.min(h.from.top, h.to.top) - 60, 240), a = Math.sqrt(Math.max(1, h.from.top - top)), b = Math.sqrt(Math.max(1, h.to.top - top)), q = a / (a + b);
  return { x: h.from.cx + (h.to.cx - h.from.cx) * k, y: top + (k < q ? (a * (k - q) / q) ** 2 : (b * (k - q) / (1 - q)) ** 2) }; }
let robot = null;
window.pieceHook = (card, line, p, t0) => { const S = cards[line.v.card]; if (!S) return; const t = t0 + STEP / 2, B = S.banner;      // a cue goes to the nearest drawing, not the next one
  for (const e of card.querySelectorAll('[data-a]')) show(e, t >= t0 - since(e, line.v.card, line, t0));
  const B_ = S.bot; let on = null; robot = null;
  if (B_) { let pose = 'stand', pos = { x: B_.from.cx, y: B_.from.top }; on = B_.from;
    B_.hops.forEach((h, i) => { const s = t - h.T; if (h.plus) { const e = s - h.D, next = B_.hops[i + 1], tall = h.to.top < 300, w = h.plus.textContent.length * 40, vis = e >= 0 && e < 1.6 && !(next && t >= next.T); show(h.plus, vis);
        const up = Math.min(3, Math.floor(e / STEP / 2)) * 10; h.plus.style.left = five(tall ? h.to.cx - 90 - w : h.to.cx - w / 2) + 'px'; h.plus.style.top = five(tall ? h.to.top - 85 - up : h.to.top - 195 - up) + 'px'; }
      if (s < 0) return; if (s < h.D) { pos = fly(h, s / h.D); pose = 'jump'; on = null; } else { on = h.to; pos = { x: h.to.cx, y: h.to.top }; pose = s - h.D < STEP * 1.5 ? 'land' : 'stand'; } robot = { s: s - h.D, x: h.to.cx, y: h.to.top }; });
    B_.el.style.left = five(pos.x - 70) + 'px'; B_.el.style.top = five(pos.y - 150) + 'px'; B_.at = pos;
    const blink = Math.floor(t / STEP) % 41 < 2, body = blink ? BODY.map(r => r.replace('ddddggdd', 'dddddddd')) : BODY; paint(B_.c, [...body, ...LEGS[pose]], 14, 15); }
  S.plats.forEach((q, i) => { const won = B && t >= B.T + i * STEP; show(q.el, t >= q.T); const there = t >= q.hit; q.el.className = 'plat' + (there ? '' : ' ghost') + (q === on || won && there ? ' on' : ''); show(q.gem, !there); });
  for (const q of S.steps) show(q.el, 1), q.b.forEach((e, i) => { const n = q.b.length; e.className = i >= q.keep && t >= q.T + (n - 1 - i) * STEP ? 'x' : ''; });
  for (const m of S.meters) { show(m.el, 1); const k = m.cued ? clamp((t - m.T) / m.D) : 0, v = Math.round(m.from + (m.to - m.from) * k), up = k > 0 && m.to > m.from; m.v.textContent = `${v}/${m.n}`; m.v.className = up ? 'gold' : m.from / m.n < .5 ? 'bad' : ''; m.seg.forEach((e, i) => { e.className = i >= v ? 'x' : up ? 'gold' : ''; }); }
  if (B) { const s = t - B.T, n = Math.floor(s / STEP + 1e-6) * 2 + 2; show(B.el, s >= 0); B.ch.forEach((e, i) => show(e, i < n)); B.sub.forEach((e, i) => show(e, s >= .3 + .2 * i)); } };

window.frameHook = (line, p, t0) => { const isCard = line.v.type === 'card', t = t0 + STEP / 2; for (const e of [sky, ground, hud, dlg, fx]) e.style.display = isCard ? '' : 'none'; if (!isCard) return;
  const S = cards[line.v.card], d = S.card.dataset; let v = start ?? 0, busy = false; for (const e of score) if (t >= e.T) { const k = clamp((t - e.T) / e.D); v += (e.to - v) * k; busy = k < 1; }
  const won = levels.filter(l => t >= l.T).pop(), T = Object.values(cards).map(c => c.banner?.T ?? 1e9).reduce((a, b) => Math.min(a, b), 1e9);
  let s = String(Math.round(v)).padStart(digits, '0'); s = s.replace(/\B(?=(\d{3})+$)/g, ','); hLab.textContent = d.hud || ''; hVal.textContent = d.hud ? s : ''; hVal.className = busy || t >= T ? 'gold' : ''; hLev.textContent = won?.s || d.level || '';
  const text = wrap(line.cap).join('\n'), rate = Math.max(2, Math.ceil(text.length / ((line.ve - line.vs) * .75) * STEP)), n = Math.floor((t - line.vs) / STEP + 1e-6) * rate + rate; say.textContent = text.slice(0, n);
  const idle = t - line.vs - text.length / rate * STEP; caret.style.display = idle > 0 && Math.floor(idle / .53) % 2 === 0 ? '' : 'none';
  dot.clearRect(0, 0, 320, 180); const cell = (x, y, w, c) => { dot.fillStyle = c; dot.fillRect(Math.round(x / 2) * 2, Math.round(y / 2) * 2, w, w); };
  if (robot && robot.s >= 0 && robot.s < .2) { const q = Math.floor(robot.s / STEP); for (const [i, side] of [[0, -1], [1, 1], [2, -1], [3, 1]]) cell(robot.x / 5 + side * (15 + q * 4 + (i > 1 ? 4 : 0)), robot.y / 5 - 3 - (i > 1 ? 2 + q : 0), 2, PAL.s); }
  const B = S.banner; if (B && t >= B.T && t < B.T + 1.2) { const e = t - B.T, o = S.bot?.at || { x: 800, y: 300 }; for (let i = 0; i < 34; i++) { const a = hash(i, 7) * 6.283, r = (22 + hash(i, 8) * 44) * (1 - Math.exp(-3 * e)); cell(o.x / 5 + Math.cos(a) * r * 1.3, o.y / 5 - 16 + Math.sin(a) * r * .8 + 20 * e * e, hash(i, 9) < .5 ? 2 : 1, i % 3 ? PAL.g : PAL.c); } } };
const draw = window.setTime; window.setTime = async t => { await document.fonts.load('40px "Press Start 2P"'); return draw(t); };
})();
