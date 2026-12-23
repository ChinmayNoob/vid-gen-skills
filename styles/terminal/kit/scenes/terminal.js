// Terminal runtime. scene.html loads it AFTER engine.js. It types, prints, feeds the sheet, moves the camera and places the one cursor.
// Everything runs on absolute time (cue to now), so a motion that starts late in a line carries on into the next.
// A mistake in scene.html is added to window.problems, which stops the render and says what to write.
(() => {
const GAPS = [0,62,48,71,55,124,52,66,45,58,131,60,49,73,54,118,57,64,46,69,127,53,61,50];   // ms before each letter. sfx_terminal.py reads this line, so clicks and letters share it
let sum = 0; const K = GAPS.map(g => (sum += g) / 1000), MAX = K.length, enterAt = n => +(K[n - 1] + .15).toFixed(2);
const CW = 35, RH = 80, X0 = 100, PAD = 50, GUT = 70, FEED = .36, COLS = 38, NS = 'http://www.w3.org/2000/svg';
const make = (tag, cls, to) => { const e = document.createElement(tag); if (cls) e.className = cls; to?.append(e); return e; };
const letters = el => { const out = []; for (const n of [...el.childNodes]) { if (n.nodeType !== 3) continue; for (const c of n.textContent) { const s = make('span'); s.textContent = c; n.before(s); out.push(s); } n.remove(); } return out; };
const gutter = (el, s) => { let g; if (s.length === 1) { g = make('span', 'g'); g.textContent = s; } else { g = document.createElementNS(NS, 'svg'); g.setAttribute('class', 'g'); g.setAttribute('viewBox', '0 0 52 52');
  const p = document.createElementNS(NS, 'path'); p.setAttribute('d', s); p.setAttribute('pathLength', 1); p.style.strokeDasharray = 1; g.append(p); } el.prepend(g); return el._g = g; };
const wrap = s => { const out = ['']; for (const w of s.split(' ')) { const l = out[out.length - 1]; if (l && l.length + 1 + w.length > COLS) out.push(w); else out[out.length - 1] = l ? l + ' ' + w : w; } return out; };
const defs = document.createElementNS(NS, 'svg'); defs.setAttribute('style', 'position:absolute;width:0;height:0'); defs.innerHTML = '<filter id="feedblur" x="0" y="-10%" width="100%" height="120%"><feGaussianBlur stdDeviation="0 0"/></filter>'; document.body.append(defs);
const blur = defs.querySelector('feGaussianBlur'), cur = make('div', '', stage); cur.id = 'cur';

const sheets = {};
for (const card of document.querySelectorAll('.card')) { const el = card.querySelector('.sheet'), name = card.id.slice(5); if (!el || !FIRST[name]) continue;
  const bad = (e, m) => problems.push(`card ${name}, "${e.textContent.replace(/^\$/, "").trim().replace(/\s+/g, " ").slice(0, 30)}": ${m}`);
  const when = e => { const l = lines[IDX[lineOf(e, name)]]; return !l || e.dataset.a === undefined ? -99 : cueTime(l, e.dataset.a) ?? 1e9; };   // no cue: it is already printed
  const blks = [...el.querySelectorAll('.blk')].map((b, i) => { const i0 = IDX[b.dataset.l || FIRST[name]] ?? 0, L0 = lines[i0];
    const pieces = [...b.children].map(e => { const p = { el: e, T: when(e), D: .1 }, snd = e.dataset.sfx || '', end = e.dataset.sfxEnd || '';
      const keys = (s, n, attr) => { const m = /\bkey(\d+)/.exec(s); if (m && +m[1] !== n) bad(e, `${n} letters are typed, so write ${attr}="key${n}"`); };
      if (e.matches('.stream')) { p.kind = 'stream'; p.D = +e.dataset.dur || .8; p.rows = [...e.children]; p.win = Math.min(+e.dataset.rows || 3, p.rows.length); p.in = make('div'); p.in.append(...p.rows); e.append(p.in); e.style.height = p.win * RH + 'px'; }
      else if (e.matches('.diff')) { p.kind = 'diff'; p.open = +e.dataset.dur || .8; p.rows = [...e.children]; p.del = e.querySelector('.del'); p.add = e.querySelector('.add'); const b = p.add?.querySelector('b');
        if (!p.del || !b) { bad(e, 'a .diff needs a .del row and an .add row with a <b>'); return p; }
        p.len = p.del.textContent.length; p.pre = p.add.textContent.length - b.textContent.length; const s = make('s'); s.append(...p.del.childNodes); p.del.append(s);
        p.ch = letters(b); keys(end, p.ch.length, 'data-sfx-end'); p.D = p.open + (K[p.ch.length - 1] ?? 9); gutter(p.del, '−'); gutter(p.add, '+'); }
      else if (e.matches('.cmd')) { p.kind = 'cmd'; p.hold = e.matches('.hold'); p.ch = letters(e); const n = p.ch.length; p.D = p.hold ? K[n - 1] ?? 9 : enterAt(n); keys(snd, n, 'data-sfx'); gutter(e, '$');
        if (/\benter\b/.test(end) && +e.dataset.dur !== p.D) bad(e, `Enter falls after ${p.D} s, so write data-dur="${p.D}"`); }
      else { p.len = e.textContent.length; p.bar = e.querySelector('.bar'); if (e.matches('.ok')) gutter(e, 'M6 28 L20 42 L46 10'); if (e.matches('.bad')) gutter(e, 'M10 10 L42 42 M42 10 L10 42');
        if (p.bar) { p.barT = when(p.bar); p.barD = +p.bar.dataset.dur || .9; p.val = make('span', 'val'); while (p.bar.nextSibling) p.val.append(p.bar.nextSibling); p.bar.after(p.val); p.D = Math.max(.1, p.barT + p.barD - p.T); } }
      const typed = p.ch?.length; if (typed > MAX) bad(e, `${typed} letters is too long to watch being typed (at most ${MAX})`);
      for (const r of p.rows || [e]) if ((r.textContent.length - (r._g?.textContent.length || 0)) > COLS) bad(r, `wider than ${COLS} columns`);
      return p; });
    pieces.forEach((p, j) => { const q = pieces[j - 1]; if (q && !p.el.textContent.trim()) p.T = q.T + q.D;      // an empty row is spacing
      if (q && !(p.T === -99 && q.T === -99) && p.T < q.T + (q.ch ? q.D : 0) - .001) bad(p.el, q.ch && p.T >= q.T ? `comes ${(q.T + q.D - p.T).toFixed(2)} s before the typing above it ends; cue it on a later word` : 'comes before the row above it; cues run down the block'); });
    const rows = pieces.reduce((n, p) => n + (p.kind === 'stream' ? p.win : p.kind === 'diff' ? p.rows.length : 1), 0); if (rows > 7) bad(b, `${rows} rows in one block; 7 fit`);
    if (i && lines[i0 - 1] && lines[i0 - 1].beat === L0.beat) problems.push(`card ${name}: the block of line ${L0.id} needs its own "beat" in script.json, or the feed has no sound`);
    const say = [0, 1].map(() => { const r = make('div', 'ln say'); gutter(r, '#'); r._t = make('span', '', r); return r; }); b.prepend(...say, make('div', 'ln'));
    return { el: b, i0, t0: L0.vs, pieces, say }; });
  blks.forEach((b, i) => { b.i1 = (blks[i + 1]?.i0 ?? lines.length) - 1; while (b.i1 > b.i0 && lines[b.i1].v.card !== name) b.i1--; });
  for (const l of lines) if (l.v.card === name && wrap(l.cap).length > 2) problems.push(`line ${l.id}: the caption is longer than two rows of ${COLS}; shorten its "cap"`);
  const zooms = [...el.querySelectorAll('[data-zoom]')].map(e => ({ el: e, row: e.closest('.ln'), blk: blks.findIndex(b => b.el.contains(e)), T: when(e), D: +e.dataset.dur || .8, ve: lines[IDX[lineOf(e, name)]]?.ve }));
  for (const z of zooms) if (z.el.closest('.stream')) bad(z.el, 'no zoom inside a .stream');
  sheets[name] = { card, el, blks, zooms }; }

const op = (e, v) => { e.style.opacity = v; };
function row(e, s) { op(e, s >= 0 ? 1 : 0); e.style.clipPath = s >= 0 && s < .1 ? `inset(0 ${(100 - 1000 * s).toFixed(1)}% 0 -100px)` : ''; e.style.setProperty('--cool', clamp((s - .5) / .4).toFixed(3));
  const path = e._g?.firstElementChild; if (path) { path.style.strokeDashoffset = (1 - clamp(s / .2)).toFixed(3); op(e._g, s > 0 ? 1 : 0); e.style.setProperty('--band', (s < 0 ? 0 : .3 * Math.exp(-6 * s)).toFixed(3)); } }
const typedBy = (p, s) => { let n = 0; while (n < p.ch.length && s >= K[n]) n++; return n; };
function piece(p, prev, t) { const s = t - p.T, e = p.el;
  if (p.kind === 'cmd') { op(e, !prev || t >= prev.T + prev.D ? 1 : 0); const n = typedBy(p, s); p.ch.forEach((c, i) => op(c, i < n ? 1 : 0)); }
  else if (p.kind === 'stream') { op(e, 1); const n = p.rows.length, gap = p.D / Math.max(1, n - 1); let up = 0;
    p.rows.forEach((r, i) => { row(r, s - i * gap); if (i >= p.win) up += snap((s - i * gap) / .12); }); p.in.style.transform = `translateY(${(-up * RH).toFixed(1)}px)`;
    e.style.maskImage = up > .01 ? 'linear-gradient(transparent, #000 28px)' : ''; p.shown = s < 0 ? 0 : Math.min(n, Math.floor(s / gap + 1e-6) + 1); }
  else if (p.kind === 'diff') { op(e, 1); const a = clamp(s / (p.open / 2)), o = snap((s - p.open / 2) / (p.open / 2)), n = typedBy(p, s - p.open);
    p.del.style.setProperty('--cut', ease(a).toFixed(3)); p.del.style.setProperty('--band', a.toFixed(3)); p.del.style.setProperty('--cool', a.toFixed(3)); op(p.del._g, a > 0 ? 1 : 0);
    p.add.style.height = (RH * o).toFixed(1) + 'px'; op(p.add, o > 0 ? 1 : 0); p.ch.forEach((c, i) => op(c, i < n ? 1 : 0)); }
  else { row(e, s); if (p.bar) { const k = ease((t - p.barT) / p.barD), w0 = +p.bar.dataset.w0 || 0; op(p.bar, t >= p.barT ? 1 : 0); p.bar.style.width = (w0 + (p.bar.dataset.w - w0) * k).toFixed(1) + 'px'; op(p.val, t >= p.barT + p.barD ? 1 : 0); } } }

// where the cursor stands in its block: after what was typed, at the next prompt, or at the start of the row that comes next
function rest(b, t) { const ps = b.pieces; let j = ps.length - 1; while (j >= 0 && ps[j].T > t) j--;
  const p = ps[j], q = ps[j + 1], s = p ? t - p.T : 0, over = !p || s >= p.D, top = e => e.offsetTop, at = (x, y, since, busy) => ({ x, y, since, busy }), done = p ? Math.max(b.t0, p.T + p.D) : b.t0;
  if (p?.kind === 'cmd' && (!over || p.hold)) { const n = typedBy(p, s); return at(X0 + GUT + n * CW, top(p.el), p.T + K[Math.max(0, n - 1)], !over); }
  if (p?.kind === 'diff') { const n = typedBy(p, s - p.open); if (!q || !over) return s < p.open / 2 ? at(X0 + GUT + p.len * CW, top(p.del), p.T, true) : at(X0 + GUT + (p.pre + n) * CW, top(p.add), p.T + p.D, !over); }
  if (over && q?.kind === 'cmd') return at(X0 + GUT, top(q.el), done);
  if (over && q?.kind === 'diff') return at(X0 + GUT + q.len * CW, top(q.del), done);
  if (!p) return at(X0, q ? top(q.el) : PAD + 3 * RH, b.t0);
  if (p.kind === 'stream' && !over) return at(X0, top(p.el) + Math.min(p.shown, p.win) * RH, p.T, true);
  const y = top(p.el) + p.el.offsetHeight; return y > PAD + 9 * RH ? at(X0 + GUT + p.len * CW, top(p.el), done) : at(X0, y, Math.min(done, t)); }

window.pieceHook = (card, line, p, t) => { const S = sheets[line.v.card]; if (!S) { cur.style.display = 'none'; return; }
  const now = IDX[line.id]; let i = 0; S.blks.forEach((b, j) => { if (b.i0 <= now) i = j; });
  const B = S.blks[i], u = clamp((t - B.t0) / FEED), feeds = i > 0 && u < 1 && lines[B.i0 - 1].v.card === line.v.card, pos = 900 * (feeds ? i - Math.pow(1 - u, 4) : i);
  S.blks.forEach((b, j) => { const near = j === i || feeds && j === i - 1 || Math.abs(j - i) === 1; b.el.style.visibility = near ? 'visible' : 'hidden'; op(b.el, ''); if (!near) return;
    const cap = wrap(lines[Math.min(b.i1, Math.max(b.i0, now))].cap); b.say.forEach((r, k) => { if (r._t.textContent !== (cap[k] || '')) r._t.textContent = cap[k] || ''; op(r, cap[k] ? 1 : 0); });
    b.pieces.forEach((q, k) => piece(q, b.pieces[k - 1], t)); });
  // the zoom: from the cue to the end of its line, then 0.3 s back
  let a = 0, Z = null; for (const z of S.zooms) { op(z.el, 1); if (t < z.T || t >= z.ve + .3) continue; a = snap((Math.min(t, z.ve) - z.T) / z.D) * (t > z.ve ? 1 - snap((t - z.ve) / .3) : 1); Z = z; }
  let zs = 1, tx = 0, ty = -pos, box;
  if (Z) { box = { x: X0 + Z.el.offsetLeft, y: Z.blk * 900 + Z.row.offsetTop, w: Z.el.offsetWidth }; const cx = box.x + box.w / 2, cy = box.y + RH / 2;
    zs = Math.pow(Math.min(4, Math.max(2, 880 / box.w)), a); tx = cx + (800 - cx) * a - zs * cx; ty = cy - pos + (450 - cy + pos) * a - zs * cy;
    for (const r of S.blks[Z.blk].el.querySelectorAll('.ln')) if (r !== Z.row && r.style.opacity !== '0') op(r, (1 - .88 * a).toFixed(3)); }
  S.el.style.transform = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${zs.toFixed(4)})`;
  const sig = feeds ? Math.min(22, 3600 * Math.pow(1 - u, 3) / FEED / 136) : 0, f = sig > .5 ? 'url(#feedblur)' : ''; blur.setAttribute('stdDeviation', `0 ${sig.toFixed(1)}`); card.style.filter = cur.style.filter = f;
  // the cursor stands on the sheet but lives outside the card, so its blink does not hide a picture that stands still
  const c = rest(B, t); let x = c.x, y = i * 900 + c.y + 8, w = CW, h = 64;
  if (a > 0) { const m = (p, q, k = a) => p + (q - p) * k, low = clamp(a * 3); x = m(x, box.x); y = m(y, box.y + RH - 6, low); w = m(w, box.w); h = m(h, 16 / zs, low); }   // flat first, then wide, so it never crosses the letters
  const on = a > 0 || c.busy || t - c.since < .5 || Math.floor((t - c.since - .5) / .53) % 2 === 1;
  Object.assign(cur.style, { display: on ? 'block' : 'none', width: (w * zs).toFixed(1) + 'px', height: (h * zs).toFixed(1) + 'px', transform: `translate(${(tx + zs * x).toFixed(1)}px, ${(ty + zs * y).toFixed(1)}px)` }); };
window.frameHook = line => { if (line.v.type !== 'card') cur.style.display = 'none'; };
const draw = window.setTime; window.setTime = async t => { await Promise.all([400, 600, 700].map(w => document.fonts.load(`${w} 58px "Martian Mono"`))); return draw(t); };   // cells are measured, so the font comes first
})();
