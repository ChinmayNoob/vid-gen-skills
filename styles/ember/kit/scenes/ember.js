// Ember runtime. scene.html loads it before engine.js. It builds the machines, moves the type and lets the frame take the hits.
// One rule holds it together: an element's data-sfx (at its cue) or data-sfx-end (when its motion ends) is read by build.py for the sound
// and here for the kick, the flare and the sparks, so what is heard and what is felt can never drift apart.
(() => {
const KICK = { tick: 0, latch: .16, thud: .42, slam: 1, spool: .1 };    // how hard each sound shakes the frame, 0..1
const make = (tag, cls, to) => { const e = document.createElement(tag); if (cls) e.className = cls; to?.append(e); return e; };
const css = document.documentElement.style, room = make('div'), grain = make('div'), cv = make('canvas');
room.id = 'room'; grain.id = 'grain'; cv.id = 'sparks'; cv.width = 1920; cv.height = 1080; document.body.prepend(room); document.body.append(cv, grain);
const g = cv.getContext('2d');
const dur = el => +el.dataset.dur || (el.dataset.w ? .9 : .8);          // the same defaults as build.py
const back = k => { k = clamp(k) - 1; return 1 + 2.1 * k * k * k + 1.1 * k * k; };

for (const el of document.querySelectorAll('.up')) { const w = document.createTreeWalker(el, 4), texts = []; el._up = [];
  while (w.nextNode()) texts.push(w.currentNode);
  for (const n of texts) { for (const c of n.textContent) { const s = make('span'); s.textContent = c; n.before(s); el._up.push(s); } n.remove(); } }
for (const el of document.querySelectorAll('.press')) { el._rod = make('div', 'pr-rod', el); el._plates = [...Array(+el.dataset.n || 14)].map(() => make('div', 'pr-plate', el)); el._head = make('div', 'pr-head', el); make('div', 'pr-base', el); }
for (const el of document.querySelectorAll('.beam')) { make('b', '', el); make('u', '', el); make('u', '', el); }
for (const el of document.querySelectorAll('.cells')) { el.style.gridTemplateColumns = `repeat(${+el.dataset.cols || 10}, 1fr)`; el._cells = [...Array(+el.dataset.n || 100)].map(() => make('s', '', el)); }
for (const el of document.querySelectorAll('.scan')) { let s = el.textContent.replace(/^\n|\s+$/g, ''), r = 7;
  if (!s) { const rnd = () => (r = r * 16807 % 2147483647) / 2147483647, cols = +el.dataset.cols || 48;
    s = [...Array(+el.dataset.rows || 9)].map(() => { let q = ''; while (q.length < cols) q += Math.floor(rnd() * 65536).toString(16).padStart(4, '0').slice(0, 2 + rnd() * 3) + ' '; return q.slice(0, cols); }).join('\n'); }
  el.textContent = ''; el._pre = make('pre', '', el); el._pre.textContent = s; el._bar = make('i', '', el); }

function type(el, s, left) { const n = el._up.length, dark = el.closest('.accent,.flood'),     // dark type on solid colour does not glow
    gap = Math.min(.028, .24 / n), busy = s < n * gap + .45 || left < .26;
  el.style.opacity = s >= 0 ? 1 : 0; const open = left < .26 ? 0 : clamp((s - (n - 1) * gap - .2) / .2);   // the slot opens again once the last letter is up, so the glow is whole
  el.style.clipPath = busy ? `inset(-.6em -.6em ${(-.02 - .58 * open).toFixed(3)}em -.6em)` : '';
  el._up.forEach((c, i) => { const d = s - i * gap, out = clamp(1 - (left - i * gap * .3) / .2);           // out: it drops back into the slot before data-u
    const y = (1 - back(d / .4)) * 1.02 + out * out * 1.05, heat = d < 0 || dark ? 0 : clamp(1 - (d - .12) / .6);
    c.style.top = busy ? y.toFixed(3) + 'em' : ''; c.style.filter = busy && d < .16 ? `blur(${(6 * (1 - clamp(d / .16))).toFixed(1)}px)` : '';
    c.style.color = heat > 0 ? `color-mix(in srgb, var(--hot) ${Math.round(heat * 75)}%, currentColor)` : ''; }); }
function press(el, s) { const H = el.clientHeight, D = dur(el), n = el._plates.length, full = H * .66, to = full * (+el.dataset.to || .45), k = s / D;
  const wind = 26 * Math.sin(Math.PI * clamp(k / .45)), fall = Math.pow(clamp((k - .3) / .7), 3.2), shock = k > 1 ? 7 * Math.exp(-(s - D) * 16) * Math.cos((s - D) * 60) : 0;
  const h = full + (to - full) * fall - shock, top = H - 28 - h, squash = clamp((full - h) / (full - to));
  el._plates.forEach((p, i) => { const ph = h / n; p.style.height = Math.max(2, ph * (.56 + .44 * squash)).toFixed(1) + 'px'; p.style.bottom = (28 + i * ph).toFixed(1) + 'px';
    p.style.right = (18 + (1 - squash) * 190 * hash(i, 3)).toFixed(1) + 'px'; p.style.filter = `brightness(${(.62 + .38 * squash).toFixed(2)})`; });
  const y = top - 38 - (k < .3 || s < 0 ? 70 : 70 * (1 - clamp((k - .3) / .35))) - wind; el._head.style.top = y.toFixed(1) + 'px'; el._rod.style.height = (y + 902).toFixed(1) + 'px'; }
function beam(el, s) { const D = dur(el), k = clamp(s / D), a = Math.max(0, s - D); el.style.opacity = s >= 0 ? 1 : 0;
  el.style.translate = `0 ${(-760 * (1 - k * k) + (a ? 26 * Math.exp(-a * 7) * Math.sin(a * 30) : 0)).toFixed(1)}px`;
  const r = 2.1 * Math.exp(-s * 1.7) * Math.cos(s * 5.2); el.style.rotate = Math.abs(r) < .02 ? '0deg' : r.toFixed(3) + 'deg'; }
function scan(el, s) { const k = clamp(s / dur(el)), x = 100 * (k < .5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k)), end = clamp((s - dur(el)) / .16);
  el.style.opacity = s >= 0 ? 1 : 0; el._pre.style.clipPath = k < 1 ? `inset(-20px ${(100 - x).toFixed(2)}% -20px -20px)` : ''; el._bar.style.left = x.toFixed(2) + '%'; el._bar.style.scale = `1 ${(1 - end).toFixed(2)}`; }
function cells(el, s) { const n = +el.dataset.lit || el._cells.length, on = Math.floor(n * clamp(s / dur(el)) + 1e-6); el._cells.forEach((c, i) => c.classList.toggle('lit', s >= 0 && i < on)); el.style.opacity = s >= 0 ? 1 : 0; }

window.pieceHook = (card, line, p, t) => { const name = line.v.card;
  const at = el => el.dataset.a === undefined && !el.closest('[data-l]') ? 99 : since(el, name, line, t);  // no cue: it came with the card
  for (const el of card.querySelectorAll('.up:not(.accent)')) type(el, at(el), el.dataset.u === line.id ? line.ve - t : 9);
  for (const el of card.querySelectorAll('.press')) { el.style.opacity = 1; press(el, at(el)); }
  for (const el of card.querySelectorAll('.beam')) beam(el, at(el));
  for (const el of card.querySelectorAll('.scan')) scan(el, at(el));
  for (const el of card.querySelectorAll('.cells')) cells(el, at(el));
  for (const el of card.querySelectorAll('.bar')) { const s = at(el) - dur(el); el.style.setProperty('--heat', el.dataset.w ? (s < 0 ? 1 : Math.exp(-s * 5)).toFixed(2) : 0); }
  for (const el of card.querySelectorAll('.accent[data-a],.boxed[data-a],.node[data-a]')) { const s = at(el), q = snap(s / .3);         // stamped: too big, too bright, then home
    el.style.opacity = s >= 0 ? 1 : 0; el.style.scale = s < .3 ? (1.22 - .22 * q).toFixed(3) : ''; el.style.setProperty('--heat', s < 0 ? 0 : Math.exp(-s * 5).toFixed(2)); } };

let hits;
function findHits() { hits = [];
  for (const el of document.querySelectorAll('.card [data-sfx], .card [data-sfx-end]')) { const name = el.closest('.card').id.slice(5), line = lines[IDX[lineOf(el, name)]]; if (!line) continue;
    for (const [key, late] of [['sfx', 0], ['sfxEnd', dur(el)]]) for (const w of (el.dataset[key] || '').split(/\s+/).filter(Boolean)) { const k = KICK[w.split(':')[0]] || 0;
      if (k) hits.push({ t: cueTime(line, el.dataset.a) + late, k, el, card: name, n: hits.length }); } } }
const run = i => { let a = i, b = i; const c = lines[i].v.card; if (c) { while (a && lines[a-1].v.card === c) a--; while (lines[b+1]?.v.card === c) b++; } return [lines[a].vs, lines[b].ve]; };
const PUSH = .024;    // the slow push-in on a card, from its first line to its last
window.frameHook = (line, p, t) => { if (!hits) findHits();
  let x = 0, y = 0, z = 0, flare = 0; g.clearRect(0, 0, 1920, 1080);
  for (const h of hits) { const d = t - h.t; if (d < 0 || d > 1.6) continue; const e = h.k * Math.exp(-d * 8.5);
    y += 15 * e * Math.cos(d * 82); x += 5 * e * Math.sin(d * 104 + h.n); z += .022 * e; flare += h.k * Math.exp(-d * 4);
    if (h.k === 1 && h.card === line.v.card) sparks(h, d); }
  const i = IDX[line.id], [a, b] = run(i); let push = PUSH * clamp((t - a) / (b - a));
  if (i && t - a < .5 && line.cut === 'through') push += PUSH * (1 - snap((t - a) / .5));       // the last card's push lets go during the dive
  css.setProperty('--shx', x.toFixed(2) + 'px'); css.setProperty('--shy', y.toFixed(2) + 'px'); css.setProperty('--zoom', (1 + push + z).toFixed(5)); css.setProperty('--flare', Math.min(1.2, flare).toFixed(3)); };
function sparks(h, d) { const r = h.el.getBoundingClientRect(), dark = h.el.closest('.flood'); if (!r.width) return; g.globalCompositeOperation = dark ? 'source-over' : 'lighter';
  for (let i = 0; i < 70; i++) { const q = j => hash(i + h.n * 91, j), life = .45 + 1.1 * q(1); if (d > life) continue;
    const side = q(2) < .5 ? -1 : 1, vx = side * (120 + 760 * q(3) * q(3)), vy = -(140 + 720 * q(4)), x = r.left + r.width * q(5) + vx * d * Math.exp(-d * .8), y = r.bottom - 6 + vy * d + 620 * d * d, k = 1 - d / life;
    g.fillStyle = dark ? `rgba(42,3,4,${k})` : `rgba(255,${Math.round(70 + 150 * k)},${Math.round(40 + 120 * k)},${k})`; g.beginPath(); g.arc(x, y, (1 + 2.6 * q(6)) * (.5 + .5 * k), 0, 7); g.fill(); } }
})();
