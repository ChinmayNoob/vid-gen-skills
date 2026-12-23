// Shonen runtime. scene.html loads it AFTER engine.js. The type is HTML; the sky, lines, flames, brush, picture and split are painted on #sky under it, and #slash over it.
// All of it runs on absolute time. Drawn things hold a pose for 3 or 4 frames, like drawings do. The canvases are outside the card, so the STILL check still sees a card that stands still.
(() => {
const W = 1920, H = 1080, S = 1.2, FX = 960, FY = 480, IMPACT = .1, WIND = .3;
const INK = '#101326', WHITE = '#fffaf0', SUN = '#ffc928', FIRE = '#ff6a1c', INKA = a => `rgba(16,19,38,${a})`, CREAM = 'rgba(255,250,240,.85)';
const make = (tag, cls, to) => { const e = document.createElement(tag); if (cls) e.className = cls; to?.append(e); return e; };
const canvas = (w = W, h = H) => { const c = make('canvas'); c.width = w; c.height = h; return c; };
const skyC = canvas(), slashC = canvas(), g = skyC.getContext('2d'), over = slashC.getContext('2d'); skyC.id = 'sky'; slashC.id = 'slash'; document.body.prepend(skyC); stage.after(slashC);
const css = document.documentElement.style, memo = {}, once = (key, draw, w, h) => { if (!memo[key]) { const c = memo[key] = canvas(w, h); draw(c.getContext('2d')); } return memo[key]; };
const pose = (s, frames, until = 1e9) => Math.floor(Math.max(0, Math.min(s, until)) * 30 / frames + 1e-6);
const poly = (g, pts) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); };
const veil = (g, col) => { g.fillStyle = col; g.fillRect(0, 0, W, H); };

// ---- the drawings
const CW = 2900;     // the clouds repeat after this many px, so the sky can drift for as long as the video lasts
function cloud(g, cx, base, w, seed, [lit, shade, haze]) { const lumps = [], c = canvas(w * 1.6, w * 1.2), o = c.getContext('2d'), ox = w * .8, oy = w * 1.1;
  for (const [span, lift, rad, n] of [[.3, .36, .15, 4], [.58, .25, .16, 5], [.86, .12, .15, 7], [1.1, 0, .12, 9]]) for (let i = 0; i < n; i++) { const u = (i + .6 * (hash(seed + lift * 50, i) - .5)) / (n - 1) - .5, arch = Math.cos(Math.PI * u);
    lumps.push([ox + u * w * span + w * lift * .5 * (hash(seed, 99) - .5), oy - w * lift * (.5 + .6 * arch) - w * .04 * hash(seed + 3, i + n), w * rad * (.72 + .45 * hash(seed + 5, i + n)) * (.7 + .3 * arch)]); }
  const disc = (x, y, r, col) => { o.fillStyle = col; o.beginPath(); o.arc(x, y, r, 0, 7); o.fill(); };
  for (const [x, y, r] of lumps) { disc(x, y, r, shade); disc(x - r * .1, y - r * .15, r * .92, lit); }
  o.globalCompositeOperation = 'destination-out'; o.fillRect(0, oy, c.width, c.height); o.globalCompositeOperation = 'source-atop';
  const hz = o.createLinearGradient(0, oy - w * .3, 0, oy); hz.addColorStop(0, haze + '00'); hz.addColorStop(1, haze + 'dd'); o.fillStyle = hz; o.fillRect(0, 0, c.width, c.height);
  for (const x of [cx, cx - CW, cx + CW]) g.drawImage(c, x - ox, base - oy); }
const FAR = ['#ffeecb', '#f7c79c', '#ffc48c'], NEAR = ['#fff6e4', '#f3b78f', '#ffb078'];
function sky(g, pan, mid) {
  g.drawImage(once('air', o => { const a = o.createLinearGradient(0, 0, 0, H); [[0, '#0b4f6c'], [.36, '#1f8a93'], [.64, '#8fd0b6'], [.84, '#ffe6a3'], [1, '#ffa25e']].forEach(q => a.addColorStop(...q)); veil(o, a);
    const s = o.createRadialGradient(1420, 1010, 0, 1420, 1010, 820); s.addColorStop(0, 'rgba(255,250,214,.95)'); s.addColorStop(.22, 'rgba(255,226,150,.55)'); s.addColorStop(1, 'rgba(255,210,130,0)'); veil(o, s); }), 0, 0);
  const layer = (key, k, list) => { const c = once(key, o => list.forEach(q => cloud(o, ...q)), CW, H), x = -((pan * k) % CW); g.drawImage(c, x, 0); if (x + CW < W) g.drawImage(c, x + CW, 0); };
  layer('far', .27, [[360, 830, 560, 5, FAR], [1180, 900, 420, 9, FAR], [1760, 800, 380, 14, FAR], [2380, 860, 520, 41, FAR]]); mid?.();
  layer('near', .6, [[120, 1100, 900, 21, NEAR], [1660, 1110, 1000, 33, NEAR], [2480, 1120, 700, 52, NEAR]]); }
// wedges from outside the frame toward one point; the clear middle is an ellipse
function lines(g, x, y, { n = 110, seed = 1, inner = 330, col = INK, thick = 1 }) { g.fillStyle = col; g.beginPath(); const q = .62, R = 1500;
  for (let i = 0; i < n; i++) { const a = 2 * Math.PI * (i + hash(seed, i) - .5) / n, fat = hash(seed + 1, i) < .22, r = inner * (.85 + (fat ? .1 : 1.1) * hash(seed + 2, i)), w = thick * (fat ? 12 + 26 * hash(seed + 3, i) : 2 + 7 * hash(seed + 3, i)) / R;
    g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * q * r); for (const b of [a - w, a + w]) g.lineTo(x + Math.cos(b) * R, y + Math.sin(b) * q * R * 1.4); g.closePath(); } g.fill(); }
function streaks(g, x, y, ang, { n = 80, seed = 4, col = CREAM, tall = 760 }) { g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = col; g.beginPath();
  for (let i = 0; i < n; i++) { const v = (hash(seed, i) - .5) * tall, len = 300 + 1500 * hash(seed + 1, i), u = -1500 + 2700 * hash(seed + 2, i), t = 2 + 11 * hash(seed + 3, i) * hash(seed + 5, i); g.moveTo(u, v); g.lineTo(u + len, v - t / 2); g.lineTo(u + len, v + t / 2); g.closePath(); }
  g.fill(); g.restore(); }
function tone(g, x, y, w, h, { pitch = 16, col = INK, dir = 'down', to = 1 }) { g.fillStyle = col; g.beginPath();
  for (let j = 0; j * pitch / 2 < h; j++) for (let i = 0; i * pitch < w; i++) { const px = x + i * pitch + (j % 2 ? pitch / 2 : 0), py = y + j * pitch / 2, v = (py - y) / h, k = to * (dir === 'down' ? v : dir === 'up' ? 1 - v : 1 - (px - x) / w), r = pitch * .36 * Math.sqrt(Math.max(0, k)); if (r > .6) { g.moveTo(px + r, py); g.arc(px, py, r, 0, 7); } } g.fill(); }
// a few hundred bristles, each with its own start, end and dry gaps; painted from fraction k0 to k1 of its length
function brush(g, x0, y0, x1, y1, width, { seed = 2, k0 = 0, k1 = 1, dry = .5, wetEnd = false }) { const L = Math.hypot(x1 - x0, y1 - y0), nb = Math.round(width / 1.6);
  g.save(); g.translate(x0, y0); g.rotate(Math.atan2(y1 - y0, x1 - x0)); g.strokeStyle = g.fillStyle = INK; g.lineCap = 'round';
  for (let i = 0; i < nb; i++) { const v = i / (nb - 1) - .5, edge = 1 - Math.pow(Math.abs(v) * 2, 2.4), s = -40 * edge * hash(seed, i) + 30 * (1 - edge), e = wetEnd ? L * (.97 + .06 * hash(seed + 1, i)) : L * (.72 + .28 * edge * (.6 + .4 * hash(seed + 1, i))) + 90 * edge * hash(seed + 2, i) * hash(seed + 6, i);
    const from = s + (e - s) * clamp(k0 * 1.15 - .15 * hash(seed + 9, i)), end = s + (e - s) * clamp(k1 * 1.15 - .15 * hash(seed + 7, i)), y = v * width + Math.sin(v * 3 + seed) * 3; if (end <= from) continue; g.lineWidth = 1.4 + 2.6 * hash(seed + 3, i); g.beginPath();
    for (let x = s; x < end;) { const p = Math.max(0, x / L), wet = 1 - dry * Math.pow(p, 1.6) * (.4 + 1.1 * hash(seed + 4, i)), seg = 40 + 260 * hash(seed + 5, i + x) * Math.max(.12, wet), gap = p > .35 ? (1 - wet) * 60 * hash(seed + 8, i + x) : 0;
      if (x + seg > from) { g.moveTo(Math.max(from, x), y + Math.sin(x / 90 + i) * .8); g.lineTo(Math.min(end, x + seg), y + Math.sin((x + seg) / 90 + i) * .8); } x += seg + gap; } g.stroke(); }
  if (k1 >= 1 && !k0) for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(L * (.9 + .32 * hash(seed + 12, i)), (hash(seed + 13, i) - .5) * width * 1.9, 1 + 6 * hash(seed + 14, i) * hash(seed + 15, i), 0, 7); g.fill(); }
  g.restore(); }
// flames rooted below the frame: three flat layers, each a row of tongues, and chips of light that let go
function aura(g, cx, w, h, seed) { const base = 1130;
  [FIRE, SUN, '#fff7c9'].forEach((col, layer) => { const k = 1 - layer * .19, n = 13; g.fillStyle = col; g.beginPath(); g.rect(cx - w * .47 * k, base - h * .2 * k, w * .94 * k, h);
    for (let i = 0; i < n; i++) { const q = j => hash(seed * 7 + j + layer * 31, i), u = (i + .7 * (q(0) - .5)) / (n - 1) - .5, arch = Math.pow(Math.max(0, Math.cos(Math.PI * u)), .7), x = cx + u * w * k, tw = w * (.07 + .06 * q(1)) * k, th = h * (.26 + .74 * arch * (.5 + .5 * q(2))) * k * (i % 2 ? 1 : .74), lean = u * th * .3 + (q(3) - .5) * tw * 1.4, sway = (q(4) - .5) * tw * 1.8;
      g.moveTo(x - tw, base); g.bezierCurveTo(x - tw * 1.2 + sway, base - th * .45, x + lean - tw * .55 - sway, base - th * .7, x + lean, base - th); g.bezierCurveTo(x + lean + tw * .1 - sway * .4, base - th * .62, x + tw * 1.25 + sway, base - th * .4, x + tw, base); g.closePath(); } g.fill(); }); }
function chips(g, cx, w, h, s) { for (let i = 0; i < 30; i++) { const q = j => hash(700 + j, i), life = (s * (.35 + .4 * q(0)) + q(1)) % 1, z = (5 + 13 * q(2) * q(3)) * (1 - life * .6); g.save(); g.translate(cx + (q(4) - .5) * w * 1.1 + 30 * Math.sin(life * 5 + i), 1000 - h * (.1 + 1.05 * life)); g.rotate(q(5) * 3 + s * 2); g.globalAlpha = clamp(s * 4) * clamp((1 - life) * 5); g.fillStyle = i % 3 ? SUN : '#fff7c9'; g.fillRect(-z / 2, -z / 2, z, z * (.5 + q(6))); g.restore(); } }
function impact(g, x, seed) { veil(g, INK); lines(g, x, FY, { n: 46, seed, inner: 330, col: WHITE, thick: 3.2 }); lines(g, x, FY, { n: 90, seed: seed + 9, inner: 460, col: WHITE, thick: .8 }); lines(g, x, FY, { n: 12, seed: seed + 5, inner: 300, col: SUN, thick: 2.2 }); }

// ---- the picture slot: any picture, or the slot's own drawing when there is none
const duo = make('div', '', document.body); duo.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';      // luminance to ink, teal, cream
duo.innerHTML = '<svg><filter id="duo" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="table" tableValues=".063 .122 1"/><feFuncG type="table" tableValues=".075 .541 .965"/><feFuncB type="table" tableValues=".149 .576 .894"/></feComponentTransfer></filter></svg>';
const SLOPE = -.09, BAND = [470, 490], band = k => { const d = 960 * SLOPE, h = BAND[1] / 2 * k, y = BAND[0]; return [[0, y - h - d], [W, y - h + d], [W, y + h + d], [0, y + h - d]]; };
function picture(g, a, x, y, w, h, s, filter) { const { img, el } = a, iw = img.naturalWidth, ih = img.naturalHeight, [fx, fy] = (el.dataset.focus || '50% 50%').split(' ').map(q => parseFloat(q) / 100), r = iw / ih;
  g.save(); g.filter = [filter, el.dataset.tone === 'duo' ? 'url(#duo)' : ''].join(' ').trim() || 'none';
  if (r > 2.4 || r < .45) { const k = Math.min(w / iw, h / ih) * .92; g.drawImage(img, x + (w - iw * k) / 2, y + (h - ih * k) / 2, iw * k, ih * k); g.restore(); return; }   // a strip: shown whole
  const push = 1.03 + .05 * clamp(s / 5), k = Math.max(w / iw, h / ih) * push, ex = iw * k - w, ey = ih * k - h, pan = (Math.min(.5, s / 5) - .25) * 90, off = (e, f, main) => -Math.min(e, Math.max(0, e * f + (main ? pan : 0)));
  g.beginPath(); g.rect(x, y, w, h); g.clip(); g.drawImage(img, x + off(ex, fx, ex >= ey), y + off(ey, fy, ey > ex), iw * k, ih * k); g.restore(); }
function art(g, a, t, hard) { if (t < a.T) return; const s = hard ? 1 : t - a.T, c = a.el.classList, filter = hard ? 'grayscale(1) contrast(9)' : ''; a.el.style.setProperty('--pan', a.img ? Math.floor(s * 15) : 0);
  if (c.contains('cel')) { if (!a.img) return; const e = a.el, box = [e.offsetLeft * S, e.offsetTop * S, e.offsetWidth * S, e.offsetHeight * S], z = 1.3 - .3 * snap(s / .2) + .04 * clamp(s / 5), cx = box[0] + box[2] / 2, cy = box[1] + box[3] / 2;
    const cel = once('cel' + a.n + hard, o => { const k = Math.min((box[2] - 40) / a.img.naturalWidth, (box[3] - 40) / a.img.naturalHeight), w = a.img.naturalWidth * k, h = a.img.naturalHeight * k, dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]];
      const ring = (px, col) => dirs.map(([x, y]) => `drop-shadow(${x * px}px ${y * px}px 0 ${col})`).join(' '), one = canvas(box[2] + 80, box[3] + 80), q = one.getContext('2d'); q.filter = [filter, e.dataset.tone === 'duo' ? 'url(#duo)' : '', ring(4, WHITE)].join(' ').trim(); q.drawImage(a.img, 40 + (box[2] - w) / 2, 40 + (box[3] - h) / 2, w, h); o.filter = ring(3, INK); o.drawImage(one, 0, 0); }, box[2] + 80, box[3] + 80);
    g.save(); g.translate(cx, cy); g.scale(z, z); g.drawImage(cel, -cel.width / 2, -cel.height / 2); g.restore(); return; }
  if (c.contains('still')) { if (a.img) { picture(g, a, 0, 0, W, H, s, filter); if (!hard) g.drawImage(topTone(), 0, 0); } return; }
  const k = snap(s / .2), pts = band(k), in_ = 120 * (1 - snap(s / .3)); g.save(); poly(g, pts); g.clip(); veil(g, INK);
  if (!a.img && !hard) { const r = g.createRadialGradient(1250, 520, 0, 1250, 520, 900); r.addColorStop(0, 'rgba(255,201,40,.95)'); r.addColorStop(.45, 'rgba(255,106,28,.75)'); r.addColorStop(1, 'rgba(255,106,28,0)'); veil(g, r); }
  const thin = g.createLinearGradient(-560, 0, W * .45 - FX, 0); thin.addColorStop(0, 'rgba(255,250,240,.6)'); thin.addColorStop(1, 'rgba(255,250,240,0)');      // the lines die out where the picture begins
  if (!hard) streaks(g, FX, BAND[0], Math.atan(SLOPE), { seed: 6 + pose(s, 3, .6) * 11, col: a.img ? thin : CREAM, tall: BAND[1] * 1.3 });
  if (a.img) { const x = W * .45, y = BAND[0] - BAND[1] / 2 - 90, w = W * .55, h = BAND[1] + 180; g.save(); g.translate(in_, 0); picture(g, a, x, y, w + 4, h, s, filter); g.restore(); const f = g.createLinearGradient(x + in_ - 2, 0, x + in_ + 260, 0); f.addColorStop(0, INK); f.addColorStop(1, INKA(0)); g.fillStyle = f; g.fillRect(x + in_ - 2, 0, 262, H); }
  else if (!hard) { g.translate(in_, 0); g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(1290, 560 - 26 * clamp(s / 3), 330, 0, 7); g.fill(); g.clip(); g.drawImage(once('disc', o => tone(o, 0, 0, 720, 480, { col: 'rgba(255,106,28,.55)' }), 720, 480), 930, 420); }
  g.restore(); for (const [col, w] of [[INK, 22], [WHITE, 8]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(...pts[0]); g.lineTo(...pts[1]); g.moveTo(...pts[3]); g.lineTo(...pts[2]); g.stroke(); } }
const topTone = () => once('top', o => tone(o, 0, 0, W, 400, { pitch: 18, col: INKA(.3), dir: 'up', to: .8 }));

// ---- read the scene
const when = el => { const l = lines_[IDX[lineOf(el, el.closest('.card').id.slice(5))]]; return !l ? 1e9 : el.dataset.a === undefined ? -99 : cueTime(l, el.dataset.a) ?? 1e9; }, lines_ = TL.lines;
const KAN = '〇一二三四五六七八九', kanji = n => n < 10 ? KAN[n] : (n < 20 ? '' : KAN[Math.floor(n / 10)]) + '十' + (n % 10 ? KAN[n % 10] : ''), KICK = { ka: .12, clack: .3, shing: .2 }, cards = {}, strikes = [], kicks = [], loads = [];
for (const card of document.querySelectorAll('.card')) { const name = card.id.slice(5), l0 = lines_[IDX[FIRST[name]]]; if (!l0) continue; const all = s => [...card.querySelectorAll(s)].map(el => ({ el, T: when(el), D: +el.dataset.dur || .9 }));
  for (const e of card.querySelectorAll('.ep')) { const n = +e.dataset.n || 1; e.innerHTML = `<div class="tag" style="left:104px;top:96px"><span>Episode ${n}</span></div><div class="no" lang="ja">第${kanji(n)}話</div>`; }
  for (const e of card.querySelectorAll('.hit')) e.dataset.t = e.textContent;
  const c = cards[name] = { card, t0: l0.vs, mood: card.dataset.mood, hits: all('.hit'), cued: all('[data-a]'), strokes: all('.stroke'), auras: all('.aura'), vs: all('.vs')[0], arts: all('.art') };
  for (const h of c.hits) if (/\bdon\b/.test(h.el.dataset.sfx || '')) { h.strike = true; strikes.push({ ...h, name }); if (h.el.dataset.fx) { const f = make('div', 'jp fx', card); f.lang = 'ja'; f.textContent = h.el.dataset.fx; } }
  for (const a of c.arts) { a.n = loads.length; const img = a.el.querySelector('img'), src = img?.getAttribute('src'); if (!img) continue;
    loads.push(img.decode().then(() => { a.img = img; const need = a.el.matches('.cel') ? [a.el.offsetWidth * S, a.el.offsetHeight * S] : a.el.matches('.still') ? [W, H] : [W * .55, BAND[1]]; if (Math.max(img.naturalWidth / need[0], img.naturalHeight / need[1]) < .6) problems.push(`card ${name}: ${src} is ${img.naturalWidth} x ${img.naturalHeight}, too small for its slot (${Math.round(need[0])} x ${Math.round(need[1])})`); }, () => problems.push(`card ${name}: cannot open the picture ${src}`))); }
  for (const h of all('[data-sfx]')) for (const w of h.el.dataset.sfx.split(/\s+/)) if (KICK[w.split(':')[0]]) kicks.push({ T: h.T < 0 ? l0.vs : h.T, k: KICK[w.split(':')[0]] }); }
strikes.sort((a, b) => a.T - b.T); if (strikes.length > 4) problems.push(`${strikes.length} strikes ("don") in one video; the most is 4, and one is best`);
strikes.forEach((s, i) => { if (i && s.T - strikes[i - 1].T < 1.5) problems.push(`card ${s.name}: a strike ${(s.T - strikes[i - 1].T).toFixed(1)} s after the last one; leave 1.5 s, for the eyes' sake`); });
kicks.push(...strikes.map(s => ({ T: s.T + IMPACT, k: 1 })));

window.pieceHook = (card, line, p, t) => { const c = cards[line.v.card]; if (!c) return; const hot = c.hits.find(h => h.strike && t >= h.T && t < h.T + IMPACT); card.classList.toggle('impact', !!hot);
  for (const { el, T, D } of c.cued) { const s = t - T; el.style.opacity = s >= 0 || el.matches('.ep') ? 1 : 0;      // the episode tag is there from the first frame; its cue is only for the sound
    if (el.matches('.tag')) el.style.translate = `${(-40 * (1 - snap(s / .13))).toFixed(1)}px 0`;
    else if (el.matches('.bar')) el.style.width = (+(el.dataset.w0 || 0) + (el.dataset.w - (el.dataset.w0 || 0)) * ease(s / D)).toFixed(1) + 'px';
    else if (el.matches('.jp')) { el.style.scale = (1.5 - .5 * snap(s / .14)).toFixed(3); if (el.dataset.dur && s > D) el.style.opacity = 0; } }
  for (const h of c.hits) { const s = t - h.T, now = h === hot; h.el.classList.toggle('now', now); if (h.T < 0) continue;
    if (h.strike) { h.el.style.scale = now ? 1.18 : (1 + .12 * (1 - snap((s - IMPACT) / .2))).toFixed(3); continue; }
    const k = 1 - snap(s / .17); h.el.style.scale = (1 + .25 * k).toFixed(3); h.el.style.translate = `${(80 * k).toFixed(1)}px 0`;
    h.el.style.textShadow = s >= 0 && s < .167 && !h.el.matches('.bare') ? `.045em .05em 0 ${INK}, 60px 0 0 rgba(255,250,240,.3), 120px 0 0 rgba(255,250,240,.18), 180px 0 0 rgba(255,250,240,.08)` : ''; } };

window.frameHook = (line, p, t) => { g.clearRect(0, 0, W, H); over.clearRect(0, 0, W, H); const pan = Math.floor(t * 15) / 15 * 14, c = cards[line.v.card] || { hits: [], strokes: [], auras: [], arts: [], t0: line.vs };
  const next = strikes.find(s => t < s.T && t >= s.T - WIND), w = next ? 1 - (next.T - t) / WIND : 0, st = c.hits.find(h => h.strike && t >= h.T), now = st && t < st.T + IMPACT, cs = t - c.t0, mid = e => (e.offsetLeft + e.offsetWidth / 2) * S;
  if (now) { impact(g, mid(st.el), 3 + pose(t - st.T, 1) * 13); c.arts.forEach(a => art(g, a, t, true)); }
  else { const still = c.arts.find(a => a.el.matches('.still') && a.img && t >= a.T), cut = c.arts.find(a => !a.el.matches('.still,.cel') && t >= a.T), cel = c.arts.find(a => a.el.matches('.cel') && t >= a.T), hot = st ? st.T + IMPACT : cel?.T;
    if (still) art(g, still, t); else sky(g, pan, () => { if (hot !== undefined) lines(g, mid((cel || st).el), FY, { n: 90, seed: 8 + pose(t - hot, 3, .9) * 17, inner: 560, col: CREAM, thick: 1.3 });
      for (const a of c.auras) { const s = t - a.T, x = mid(a.el), wide = a.el.offsetWidth * S; if (s < 0) continue; aura(g, x, wide, 1150 * (.25 + .75 * snap(s / .25)), 1 + pose(s, 4) % 4); chips(g, x, wide, 1000, s); } });
    const dim = (c.mood === 'rival' ? .5 : cut ? .62 * snap((t - cut.T) / .2) : line.v.type !== 'card' ? .62 : 0) + .25 * w * w; if (dim) veil(g, INKA(Math.min(.8, dim)));
    if (c.mood === 'rival') { lines(g, FX, FY, { n: 120, seed: 3 + pose(cs, 3, .9) * 17, inner: 520 + 260 * (1 - snap(cs / .5)), thick: 1.2 }); g.drawImage(once('low', o => tone(o, 0, 700, W, 380, { pitch: 20, col: INKA(.55) })), 0, 0); }
    else if (!still && c.mood !== 'calm' && !c.vs) g.drawImage(topTone(), 0, 0);
    if (w) lines(g, next.name === line.v.card ? mid(next.el) : FX, FY, { n: 110, seed: 60 + pose(t, 2) % 5 * 9, inner: 900 - 380 * w, thick: 1.1 });
    if (c.vs) { const s = t - c.vs.T, x = (1 - snap(s / .25)) * 1200, edge = [[1140 + x, -20], [780 + x, 1100]]; veil(g, INKA(.62)); g.drawImage(once('vs', o => tone(o, 0, 0, 1240, H, { pitch: 20, col: INKA(.5), dir: 'left' })), 0, 0);
      if (s >= 0) { g.save(); poly(g, [edge[0], [W + 9, -20], [W + 9, 1100], edge[1]]); g.clip(); sky(g, pan); const r = g.createRadialGradient(1500, FY, 0, 1500, FY, 900); r.addColorStop(0, 'rgba(255,220,90,.95)'); r.addColorStop(.5, 'rgba(255,140,40,.8)'); r.addColorStop(1, 'rgba(255,106,28,.55)'); veil(g, r);
        lines(g, 1500, FY, { n: 70, seed: 12 + pose(s, 3, .9) * 17, inner: 430, col: CREAM, thick: 1.3 }); g.restore(); for (const [col, wd] of [[INK, 30], [WHITE, 10]]) { g.strokeStyle = col; g.lineWidth = wd; g.beginPath(); g.moveTo(...edge[0]); g.lineTo(...edge[1]); g.stroke(); } } }
    if (cut) art(g, cut, t); if (cel) art(g, cel, t);
    for (const { el, T } of c.strokes) { const s = t - T, y = (el.offsetTop + el.offsetHeight / 2) * S, x = el.offsetLeft * S, wd = el.offsetWidth * S; if (s >= 0) brush(g, x, y + wd * .025, x + wd, y - wd * .025, el.offsetHeight * S, { seed: 4 + el.offsetTop % 7, k1: clamp((s + .033) / .2) }); } }
  // the scene change: a brush crosses just before the cut, and lets go after it
  for (const l of lines_) if (l.cut === 'slash' && t >= l.vs - .134 && t < l.vs + .2) brush(over, -80, 1180, 1500, -60, 620, { seed: 11, dry: .7, wetEnd: true, k1: clamp((t - l.vs + .167) / .134), k0: clamp((t - l.vs) / .2) });
  let x = 0, y = 0; for (const h of kicks) { const d = t - h.T, e = h.k * Math.exp(-d * 8.5); if (d < 0 || d > 1) continue; y += 14 * e * Math.cos(d * 82); x += 5 * e * Math.sin(d * 104); }
  css.setProperty('--shx', x.toFixed(2) + 'px'); css.setProperty('--shy', y.toFixed(2) + 'px'); css.setProperty('--zoom', (1 - .03 * w * w).toFixed(4));
  cap.style.visibility = now ? 'hidden' : ''; if (cap.textContent.includes('*')) cap.innerHTML = cap.textContent.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\*([^*]+)\*/g, '<b>$1</b>'); };

// nothing is drawn or checked before the type and the pictures are in
let engineReady = false, mine = false; Object.defineProperty(window, 'ready', { get: () => engineReady && mine, set: v => { engineReady = v; } });
Promise.all([...loads, ...['italic 900 50px Kanit', 'italic 700 50px Kanit', '50px Dela'].map(f => document.fonts.load(f, 'A第ド'))]).then(() => { mine = true; });
})();
