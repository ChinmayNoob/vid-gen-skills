// Blueprint runtime. scene.html loads it AFTER engine.js. It draws each .sheet from scratch for the time asked, so frames can come in any order.
// Parts are painted from the bottom up and filled with the field, so a nearer part hides what is behind it, and a path is drawn between the parts it passes.
// A mistake in scene.html is added to window.problems, which stops the render and says what to write.
(() => {
const C = Math.cos(Math.PI / 6), f1 = n => n.toFixed(1), at2 = p => f1(p[0]) + ' ' + f1(p[1]);
const make = (tag, cls, to, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; to?.append(e); return e; };
const EDGES = [[[0,1,0],[1,1,0]], [[1,1,0],[1,0,0]], [[0,1,0],[0,1,1]], [[1,1,0],[1,1,1]], [[1,0,0],[1,0,1]], [[0,1,1],[1,1,1]], [[1,1,1],[1,0,1]], [[1,0,1],[0,0,1]], [[0,0,1],[0,1,1]]];      // the order a hand draws them
const seg = (a, b, cls, k = 1, n = 0) => { if (k <= 0) return ''; const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, u = dx / L * n, v = dy / L * n; return `<path class="${cls}" d="M${at2([a[0] - u, a[1] - v])}L${at2([a[0] + dx * k + u, a[1] + dy * k + v])}"/>`; };
const op = v => v >= 1 ? '' : ` opacity="${v.toFixed(3)}"`, group = (v, s) => v <= 0 || !s ? '' : v >= 1 ? s : `<g${op(v)}>${s}</g>`;
const html = (cls, x, y, s, o = 1, st = '') => o <= 0 ? '' : `<div class="${cls}" style="left:${f1(x)}px;top:${f1(y)}px;opacity:${o.toFixed(3)};${st}">${s}</div>`;
const wipe = k => k >= 1 ? '' : `clip-path:inset(-10% ${f1(100 - 100 * clamp(k))}% -10% 0)`;

const paper = make('div'); paper.id = 'paper'; stage.prepend(paper);
{ const c = make('canvas', '', paper); c.width = 64; c.height = 36; const g = c.getContext('2d'), d = g.createImageData(64, 36);      // clouds in the dye: a small noise picture, enlarged
  for (let y = 0; y < 36; y++) for (let x = 0; x < 64; x++) { let v = 0; for (const [s, a] of [[13, .55], [6, .3], [2.5, .15]]) { const X = x / s, Y = y / s * 1.5, i = Math.floor(X), j = Math.floor(Y), u = X - i, w = Y - j, m = q => q * q * (3 - 2 * q), h = (p, q) => hash(p + s * 9, q + s * 5);
      v += a * ((h(i, j) * (1 - m(u)) + h(i + 1, j) * m(u)) * (1 - m(w)) + (h(i, j + 1) * (1 - m(u)) + h(i + 1, j + 1) * m(u)) * m(w)); } d.data.set([255, 255, 255, clamp((v - .35) * .9) * 255], (y * 64 + x) * 4); } g.putImageData(d, 0, 0); }
'ABCD'.split('').forEach((c, i) => { make('div', 'zone', paper, c).style.cssText = `left:26px;top:${140 + i * 205}px`; }); for (let i = 1; i <= 8; i++) make('div', 'zone', paper, i).style.cssText = `left:${f1(40 + (i - .5) * 190)}px;top:23px`;
const tb = make('div', '', stage); tb.id = 'tb'; const cell = (w, lab) => { const d = make('div', '', tb); d.style.width = w + 'px'; make('small', '', d, lab); return make('b', '', d); };
const cStep = cell(166, 'Step'), say = make('span', '', make('div', 'say', tb)), cName = cell(250, 'Drawing'), cUnit = cell(150, 'Units');

const sheets = {};
for (const card of document.querySelectorAll('.card')) { const name = card.id.slice(5), el = card.querySelector('.sheet'); if (!el || !FIRST[name]) continue;
  const bad = m => problems.push(`card ${name}: ${m}`), nums = (s, n, what) => { const v = (s || '').trim().split(/\s+/).map(Number); if (v.length !== n || v.some(isNaN)) { bad(`${what} needs ${n} numbers, not "${s || ''}"`); return Array(n).fill(0); } return v; };
  const when = e => { const l = lines[IDX[lineOf(e, name)]]; return !l || e.dataset.a === undefined ? -99 : cueTime(l, e.dataset.a) ?? 1e9; };
  const all = (s, f) => [...el.querySelectorAll(s)].map(e => { const u = e.dataset.u && lines[IDX[e.dataset.u]]; return { T: when(e), D: +e.dataset.dur || .8, gone: u ? u.ve : 1e9, d: e.dataset, e, ...f(e) }; });
  const S = sheets[name] = { el, o: nums(el.dataset.o || '390 500', 2, 'data-o') }, ids = {};
  S.parts = all('.part', e => { const [x, y, z, w, dd, h] = nums(e.dataset.box, 6, `part "${e.id}": data-box`); return { x, y, z, w, dd, h, id: e.id, lift: +e.dataset.lift || 0, thin: e.matches('.thin'), top: e.dataset.top }; }); for (const p of S.parts) ids[p.id] = p;
  const own = S.parts.filter(p => !p.thin); own.forEach((p, i) => { if (i && p.z + p.lift < own[i - 1].z + own[i - 1].lift) bad(`part "${p.id}" lies under "${own[i - 1].id}"; write the bottom part first`); }); if (own.length > 4) bad(`${own.length} parts; more than 4 cannot be read on one sheet`);
  const of = (e, k = 'of') => { const p = ids[e.dataset[k]]; if (!p) bad(`<${e.className}> data-${k}="${e.dataset[k] || ''}" is not the id of a part`); return p || S.parts[0]; };
  S.own = own; S.seams = all('.seams', () => ({})); S.axes = all('.axis', e => ({ v: nums(e.dataset.line, 6, '.axis data-line') }));
  S.pulls = all('.pull', e => ({ to: +(e.dataset.to ?? 1) })).sort((a, b) => a.T - b.T); S.calls = all('.call', e => ({ p: of(e), xy: nums(e.dataset.xy, 2, '.call data-xy') })); S.hots = all('.hot', e => ({ p: of(e) }));
  const px = +el.dataset.px; S.dims = all('.dim', e => { const len = e.dataset.v * px; if (!len) bad('a .dim needs data-v, and the sheet needs data-px'); if (len > 640) bad(`dimension ${e.dataset.v} is ${Math.round(len)} px long; at most 640 fits, so lower data-px`); return { len, xy: nums(e.dataset.xy, 2, '.dim data-xy') }; });
  S.flows = all('.flow', e => { const dir = e.dataset.dir || 'down', p = of(e); if (!['down', 'turn', 'on'].includes(dir)) bad(`.flow data-dir="${dir}"; use down, turn or on`); return { dir, p, i: own.indexOf(p), q: dir === 'on' ? of(e, 'to') : null }; });
  el.querySelectorAll('.flow, .hot').forEach(e => { if (!e.dataset.a) bad(`<${e.className}> has no cue`); });
  for (const e of el.querySelectorAll('i')) e.removeAttribute('data-u');      // blueprint.js fades them itself
  S.draw = make('div', 'draw', el); el.prepend(S.draw); S.names = el.dataset; }

function render(S, t) { const [OX, OY] = S.o, P = (x, y, z) => [OX + (x - y) * C, OY + (x + y) * .5 - z], since = q => t - q.T, stay = q => 1 - clamp((t - q.gone) / .3), n = S.own.length;
  const lift = i => { let v = 0; for (const q of S.pulls) { const late = (n - 1 - i) * .07, k = clamp((t - q.T - late) / (q.D - (n - 1) * .07)); v += (q.to - v) * (q.to ? ease(k) : Math.pow(k, 2.4)); } return v; };      // it closes faster and faster, and stops dead
  for (const p of S.parts) p.at = p.z; S.own.forEach((p, i) => { p.at = p.z + p.lift * lift(i); }); const gap = Math.max(0, ...S.own.map(p => p.at - p.z)), shut = n > 1 && gap < 2, closing = S.pulls.filter(q => !q.to && t >= q.T).length, tie = closing ? 1 - clamp((t - S.pulls.filter(q => !q.to).pop().T) / .2) : 1;
  let svg = '', out = '';
  const corner = (p, i, j, k) => P(p.x + i * p.w, p.y + j * p.dd, p.at + k * p.h), poly = (cls, a) => `<polygon class="${cls}" points="${a.map(at2).join(' ')}"/>`;
  function box(p, hot) { const v = a => corner(p, ...a), k = clamp(since(p) / p.D) * 9, red = hot ? ' red' : ''; if (k <= 0) return '';
    let s = p.thin ? '' : poly('face', [[0,0,1],[1,0,1],[1,1,1],[1,1,0],[0,1,0],[0,1,1]].map(v)) + poly('face', [[1,0,1],[1,0,0],[1,1,0],[1,1,1]].map(v));
    if (hot) { const a = v([0,1,1]), b = v([1,0,0]), id = 'clip-' + p.id, m = Math.floor(clamp(since(hot) / .4) * 60); s += `<clipPath id="${id}">${poly('', [[0,1,1],[1,1,1],[1,1,0],[0,1,0]].map(v))}${poly('', [[1,0,1],[1,0,0],[1,1,0],[1,1,1]].map(v))}</clipPath><g clip-path="url(#${id})">`; let i = 0; for (let q = a[0] - 200; q < b[0] + 60 && i < m; q += 13, i++) s += `<path class="t red" d="M${f1(q)} ${f1(b[1] + 60)}l220 -380"/>`; s += '</g>'; }
    EDGES.forEach(([a, b], i) => { s += seg(v(a), v(b), (p.thin ? 't' : 'o') + red, clamp(k - i), p.thin ? 6 : 8); }); return s + (k >= 9 ? top(p, hot) : ''); }
  function top(p, hot) { const z = p.at + p.h, q = (x, y, w, h) => [P(p.x + x, p.y + y, z), P(p.x + x + w, p.y + y, z), P(p.x + x + w, p.y + y + h, z), P(p.x + x, p.y + y + h, z)]; let s = '';
    if (p.top === 'slots') for (let i = 0, m = Math.floor((p.w - 62) / 45) + 1; i < m; i++) s += poly('t', q(40 + i * 45, 40, 18, p.dd - 80));
    if (p.top === 'cells') { const a = Math.floor((p.w - 20) / 36), b = Math.floor((p.dd - 12) / 40), full = hot ? Math.round((+hot.d.fill || 1) * a * b * clamp(since(hot) / .4)) : 0; for (let i = 0; i < a * b; i++) { const x = i % a, y = Math.floor(i / a); s += poly(i < full ? 'cell' : 't', q(26 + x * 36, 24 + y * 40, 26, 28)); } }
    if (p.top === 'port') { const c = P(p.x + p.w / 2, p.y + p.dd / 2, z); for (const [r, cls] of [[52, 'o'], [30, 't']]) s += `<ellipse class="${cls}" cx="${f1(c[0])}" cy="${f1(c[1])}" rx="${f1(r * 1.2247)}" ry="${f1(r * .7071)}"/>`; } return s; }
  for (const a of S.axes) svg += group(stay(a) * clamp(since(a) / .25), seg(P(...a.v.slice(0, 3)), P(...a.v.slice(3)), 'c'));
  for (const p of S.parts) if (p.thin) svg += group(stay(p), box(p));
  if (shut) { const a = S.own[0], b = S.own[n - 1], whole = { ...a, h: b.at + b.h - a.at, top: '' }; svg += box(whole); svg += top(b); 
    for (const q of S.seams) { let s = ''; for (const p of S.own.slice(1)) s += seg(corner(p, 0, 1, 0), corner(p, 1, 1, 0), 'h') + seg(corner(p, 1, 1, 0), corner(p, 1, 0, 0), 'h'); svg += group(clamp(since(q) / .25) * stay(q), s); } }
  else if (n) { const a = S.own[0], b = S.own[n - 1], c = [a.x + a.w / 2, a.y + a.dd / 2];
    if (gap >= 2) for (const [i, j] of [[0, 1], [1, 1], [1, 0]]) svg += group(.55, seg(corner(a, i, j, 1), corner(b, i, j, 0), 'c'));
    // a path runs at the centre, 34 px to a side: split into what shows above each part, so the next part up covers the rest
    const topZ = b.at + b.h, high = topZ + 150, mid = P(c[0], c[1], 0), vert = (x, z1, z2, lo, hi, cls) => { const p = Math.min(Math.max(z1, z2), hi), q = Math.max(Math.min(z1, z2), lo); return p > q ? `<path class="${cls}" d="M${f1(x)} ${f1(mid[1] - p)}V${f1(mid[1] - q)}"/>` : ''; };
    const paths = i => { const lo = S.own[i].at + S.own[i].h, hi = i < n - 1 ? S.own[i + 1].at + S.own[i + 1].h : 1e4; let s = '';
      for (const f of S.flows) { const k = clamp(since(f) / f.D), o = Math.min(stay(f), tie); if (k <= 0 || o <= 0) continue; const z0 = f.p.at + f.p.h + 8, head = (x, z, up) => z >= lo && z <= hi ? `<path class="f" d="M${f1(x - 11)} ${f1(mid[1] - z + (up ? 22 : -22))}l11 ${up ? -22 : 22}l11 ${up ? 22 : -22}"/>` : '';
        if (f.dir === 'on') continue; const back = S.flows.some(g => g.dir === 'turn' && g.p === f.p && since(g) >= 0); let g = '';
        if (f.dir === 'down') { const z = high + (z0 - high) * k; g = vert(mid[0] - 34, high, z, lo, hi, 'f') + (back ? '' : head(mid[0] - 34, z, false)); }
        if (f.dir === 'turn') { const b = clamp(k / .2), u = clamp((k - .2) / .8), z = z0 + (high - 26 - z0) * u; if (z0 >= lo && z0 <= hi) g = `<path class="f" pathLength="1" stroke-dasharray="${b.toFixed(3)} 2" d="M${f1(mid[0] - 34)} ${f1(mid[1] - z0)}q0 30 34 30t34 -30"/>`; if (u > 0) g += vert(mid[0] + 34, z0, z, lo, hi, 'f') + head(mid[0] + 34, z, true); }
        s += group(o, g); } return s; };
    S.own.forEach((p, i) => { const hot = S.hots.find(h => h.p === p && since(h) >= 0 && t < h.gone); svg += box(p, hot) + (gap >= 2 ? paths(i) : ''); });
    for (const f of S.flows) { if (f.dir !== 'on' || gap < 2) continue; const k = clamp(since(f) / f.D), o = Math.min(stay(f), tie), z1 = f.p.at + f.p.h, z2 = f.q.at + f.q.h + 6, y = mid[1] - z1 - (z2 - z1) * k; if (k <= 0) continue;      // on through the part, so dashed and over everything, as a hidden line is drawn
      svg += group(o, `<path class="f under" d="M${f1(mid[0])} ${f1(mid[1] - z1)}V${f1(y)}"/><path class="f on" d="M${f1(mid[0])} ${f1(mid[1] - z1)}V${f1(y)}"/>` + (k >= 1 ? `<path class="f" d="M${f1(mid[0] - 11)} ${f1(y - 22)}l11 22l11 -22"/>` : '')); }
    for (const f of S.flows) { const x = mid[0], o = Math.min(stay(f), tie, f.dir === 'turn' ? clamp((since(f) - f.D) / .15) : clamp(since(f) / .15)); if (f.d.text) out += f.dir === 'on' ? html('val s r', x - 134, mid[1] - f.q.at - f.q.h - 28, f.d.text, o) : f.dir === 'turn' ? html('val s r', x + 62, mid[1] - high + 6, f.d.text, o) : html('val s r', x - 60, mid[1] - high - 4, f.d.text, o, 'transform:translateX(-100%)'); } }
  for (const c of S.calls) { const s = since(c), o = stay(c), p = c.p, [X, Y] = c.xy; if (s < 0 || o <= 0) continue; const a = P(p.x + p.w, p.y + p.dd * .35, p.at + p.h / 2), e = [X - 60, Y], L1 = Math.hypot(e[0] - a[0], e[1] - a[1]), k = clamp(s / .25) * (L1 + 33), hot = S.hots.some(h => h.p === p && since(h) >= 0 && t < h.gone);
    svg += group(o, `<circle class="pt" cx="${f1(a[0])}" cy="${f1(a[1])}" r="4.5"/>` + seg(a, e, 't', clamp(k / L1)) + seg(e, [X - 27, Y], 't', clamp((k - L1) / 33)));
    if (s >= .25) out += html('bal', X, Y, c.d.n, o) + html('lab' + (hot ? ' r' : ''), X + 46, Y - 20, c.e.textContent, o, wipe((s - .25) / .25)) + (c.d.note ? html('n', X + 48, Y + 30, c.d.note, o * clamp((s - .5) / .2)) : ''); }
  for (const m of S.dims) { const s = since(m), o = stay(m), [X, Y] = m.xy, on = m.e.matches('.on') ? ' red' : ''; if (s < 0 || o <= 0) continue; const k = ease((s - .12) / Math.max(.1, m.D - .12)), w = m.len * k, done = s >= m.D, tick = x => `<path class="tick${on}" d="M${f1(x - 8)} ${Y + 8}l16 -16"/>`, ext = (x, q) => `<path class="t${on}" d="M${f1(x)} ${Y + 10}V${f1(Y + 10 - 36 * q)}"/>`;
    svg += group(o, ext(X, clamp(s / .12)) + (k > 0 ? `<path class="t${on}" d="M${X - 14} ${Y}H${f1(X + w + (done ? 14 : 0))}"/>` + tick(X) : '') + (done ? ext(X + m.len, 1) + tick(X + m.len) : ''));
    if (done) { const under = m.len > 250, x = under ? X : X + m.len + 30, y = under ? Y + 22 : Y - 24, txt = `${m.d.v} ${S.names.units || ''}`; out += html('val' + (on ? ' r' : ''), x, y, txt, o) + (m.d.note ? html('n' , x + txt.length * 29 + 26, y + 8, m.d.note, o) : ''); } }
  const all = `<svg>${svg}</svg>${out}`; if (S.last !== all) { S.draw.innerHTML = all; S.last = all; } }

window.pieceHook = (card, line, p, t) => { const S = sheets[line.v.card]; if (S) render(S, t); };
window.frameHook = (line, p, t) => { const S = sheets[line.v.card], on = line.v.type === 'card'; paper.style.display = on ? '' : 'none'; tb.style.display = S ? '' : 'none'; if (!S) return;
  cStep.textContent = `${IDX[line.id] + 1} / ${lines.length}`; cName.textContent = S.names.name || ''; cUnit.textContent = S.names.units || ''; say.textContent = line.cap; const k = IDX[line.id] ? (t - line.vs) / .2 : 1; say.style.clipPath = k >= 1 ? '' : `inset(0 ${f1(100 - 100 * clamp(k))}% 0 0)`; };
const load = () => Promise.all([600, 700].map(w => document.fonts.load(`${w} 40px Jura`)));
const draw = window.setTime; window.setTime = async t => { await load(); return draw(t); };
let engine = false, checked = false; Object.defineProperty(window, 'ready', { get: () => engine && checked, set: v => { engine = v; } });      // the renderer reads the mistakes once this is true, so the captions are measured first
load().then(() => { tb.style.display = ''; for (const l of lines) if (sheets[l.v.card]) { say.textContent = l.cap; if (say.offsetHeight > 100) problems.push(`line ${l.id}: the caption takes more than two rows of the title block; shorten its "cap"`); }
  for (const [n, S] of Object.entries(sheets)) { cName.textContent = S.names.name || ''; if (cName.scrollWidth > cName.clientWidth) problems.push(`card ${n}: data-name="${S.names.name}" is too long for the title block`); } checked = true; });
})();
