// Museum runtime. scene.html loads it AFTER engine.js. It lights the wall, raises and sinks the objects, walks from one exhibit to the next, and writes the label.
// Every object has its own SVG filter: its blurred outline is a height map, one distant lamp rakes over it, and the shadows fall away from that lamp.
// The lamp turns for the whole video. That lives in the filters, outside the cards, so the STILL check still sees a wall where nothing happens.
(() => {
const STONE = '#e9e3d8', FLOOR = '#ddd6c9', WALK = 1.1, EL = 40, rad = Math.PI / 180, NS = 'http://www.w3.org/2000/svg';
const make = (tag, cls, to, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; to?.append(e); return e; };
const wall = make('div'); wall.id = 'wall'; const grain = make('canvas'); grain.id = 'grain'; grain.width = 1920; grain.height = 1080; document.body.prepend(wall); document.body.append(grain);
{ const g = grain.getContext('2d'), d = g.createImageData(1920, 1080); let s = 7; for (let i = 0; i < d.data.length; i += 4) { s = (s * 1103515245 + 12345) & 0x7fffffff; d.data[i] = 128; d.data[i + 1] = 115; d.data[i + 2] = 102; d.data[i + 3] = (s >> 16 & 255) * .3; } g.putImageData(d, 0, 0); }
const defs = document.createElementNS(NS, 'svg'); defs.setAttribute('style', 'position:absolute;width:0;height:0'); document.body.append(defs);
const label = make('div'); label.id = 'label'; document.body.append(label); const lN = make('small', '', label), lT = make('b', '', label), lP = make('p', '', label), lD = make('i', '', label);

const azimuth = t => 222 + 14 * Math.sin(2 * Math.PI * t / 23);
// k: 1 raised, 0 level with the wall, -1 cut into it. thin: a sheet of paper
function light(k, az, thin) { const a = az * rad, up = Math.max(0, k), dn = Math.max(0, -k), off = d => `dx="${(-Math.cos(a) * d).toFixed(2)}" dy="${(-Math.sin(a) * d).toFixed(2)}"`, n = v => v.toFixed(3);
  const [scale, cast, soft, dark, touch] = thin ? [1.6, 7, 5, .16, .22] : [6, 26, 14, .42, .55], sun = e => `<feDistantLight azimuth="${az.toFixed(2)}" elevation="${e}"/>`, S = (k * scale).toFixed(3), fade = (i, s, r) => `<feComponentTransfer in="${i}" result="${r}"><feFuncA type="linear" slope="${n(s)}"/></feComponentTransfer>`;
  return `<feGaussianBlur in="SourceAlpha" stdDeviation="2.4" result="h"/><feDiffuseLighting in="h" surfaceScale="${S}" diffuseConstant="${n(1 / Math.sin(EL * rad))}" lighting-color="${k < 0 ? FLOOR : STONE}" result="lit">${sun(EL)}</feDiffuseLighting>`
    + (up ? `<feSpecularLighting in="h" surfaceScale="${S}" specularConstant="${n(.3 * up)}" specularExponent="18" lighting-color="#fffaf0" result="sp">${sun(50)}</feSpecularLighting><feComposite in="lit" in2="sp" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="lit"/>` : '') + '<feComposite in="lit" in2="SourceAlpha" operator="in" result="face"/>'
    + (up ? `<feGaussianBlur in="SourceAlpha" stdDeviation="${soft}"/><feOffset ${off(cast * up)} result="a"/>${fade('a', dark * up, 'b')}<feFlood flood-color="#4a3f30"/><feComposite in2="b" operator="in" result="cast"/><feGaussianBlur in="SourceAlpha" stdDeviation="3"/><feOffset ${off(5 * up)} result="c"/>${fade('c', touch * up, 'd')}<feFlood flood-color="#3a3024"/><feComposite in2="d" operator="in" result="near"/><feMerge><feMergeNode in="cast"/><feMergeNode in="near"/><feMergeNode in="face"/></feMerge>`
      : `<feFlood flood-color="#000"/><feComposite in2="SourceAlpha" operator="out"/><feGaussianBlur stdDeviation="7"/><feOffset ${off(10 * dn)} result="e"/>${fade('e', .5 * dn, 'f')}<feFlood flood-color="#3a3024"/><feComposite in2="f" operator="in"/><feComposite in2="SourceAlpha" operator="in" result="inner"/><feMerge><feMergeNode in="face"/><feMergeNode in="inner"/></feMerge>`); }

const cards = {}, order = []; let dots = 0;
for (const card of document.querySelectorAll('.card')) { const name = card.id.slice(5); if (!FIRST[name]) continue;
  const bad = m => problems.push(`card ${name}: ${m}`), all = s => [...card.querySelectorAll(s)], mine = lines.filter(l => l.v.card === name);
  const when = e => { const l = lines[IDX[lineOf(e, name)]]; return !l || e.dataset.a === undefined ? -99 : cueTime(l, e.dataset.a) ?? 1e9; };
  const then = (e, k) => { const s = e.dataset[k]; if (!s) return 1e9; const [id, w] = s.includes(':') ? s.split(':') : [lineOf(e, name), s], l = lines[IDX[id]], T = l && cueTime(l, w); if (T === undefined) { bad(l ? `data-${k}="${s}" was not heard. Heard: ${l.words.map(q => q[0]).join(' ')}` : `data-${k}="${s}" names no line`); return 1e9; } return T; };
  const lamp = (el, thin) => { const f = document.createElementNS(NS, 'filter'); f.id = 'lamp' + defs.childElementCount; for (const [k, v] of [['x', '-25%'], ['y', '-25%'], ['width', '150%'], ['height', '150%'], ['color-interpolation-filters', 'sRGB']]) f.setAttribute(k, v); defs.append(f); el.style.filter = `url(#${f.id})`; return { el, f, thin }; };
  const S = cards[name] = { card, T0: mine[0].vs, T1: mine[mine.length - 1].ve, n: order.push(name), objs: [], note: card.dataset.note || '', noteT: card.dataset.noteL ? lines[IDX[card.dataset.noteL]]?.vs ?? (bad(`data-note-l="${card.dataset.noteL}" is not a line`), 1e9) : -99 };
  if (mine.some((l, i) => i && IDX[l.id] !== IDX[mine[i - 1].id] + 1)) bad('it comes back after another exhibit; make a second card for it');
  if (IDX[mine[0].id] && lines[IDX[mine[0].id] - 1].beat === mine[0].beat) bad(`line ${mine[0].id} walks to a new exhibit, so it needs its own "beat" in script.json, or the walk has no sound`);
  for (const el of all('.relief')) { const D = +el.dataset.dur || 1.2, cut = el.matches('.cut'), T = when(el), out = then(el, 'out'), down = then(el, 'down'); if (!el.querySelector('svg') && parseFloat(getComputedStyle(el).fontSize) < 120) bad(`"${el.textContent}" is too small to be cut in stone; 120 px or more, or put it in the label`);
    S.objs.push({ ...lamp(el), k: t => { let k = ease((t - T) / D); if (cut) k = t < out ? -k : -1 + 2 * ease((t - out) / D); return k * (1 - ease((t - down) / .7)); } }); }
  for (const el of all('.stack')) { const n = +el.dataset.n || 8, T = when(el), down = then(el, 'down'); for (let i = n - 1; i >= 0; i--) { const s = document.createElementNS(NS, 'svg'); s.setAttribute('width', 300); s.setAttribute('height', 470); s.style.cssText = `left:${i * 10}px;top:${i * 7}px`; s.innerHTML = i ? '<path d="M0 0h300v470h-300z"/>' : '<path d="M0 0h230l70 70v400h-300z"/>'; el.append(s); const j = n - 1 - i;
      S.objs.push({ ...lamp(s, i > 0), k: t => ease((t - T - j * .08) / .45) * (i ? 1 - ease((t - down - (n - 1 - i) * .05) / .6) : 1) }); if (!i) { const c = s.cloneNode(); c.innerHTML = '<path d="M230 0l70 70h-58q-12 0 -12 -12z"/>'; el.append(c); S.objs.push({ ...lamp(c), k: S.objs[S.objs.length - 1].k }); } } }
  S.dot = all('.dot').map(e => { dots++; return when(e); })[0] ?? 1e9; }
if (dots > 1) problems.push(`${dots} red dots; one a video, on the last card`);

const old = i => { const l = lines[i], q = lines[i - 1]; return q?.v.type === 'card' && l.v.type === 'card' && q.v.card !== l.v.card ? q : null; };
window.pieceHook = (card, line, p, t) => { const S = cards[line.v.card]; if (!S) return; const az = azimuth(t);
  for (const o of S.objs) { const k = o.k(t), v = clamp(Math.abs(k) * 4); o.el.style.opacity = v.toFixed(3); if (v > 0) o.f.innerHTML = light(k, az, o.thin); } };
window.frameHook = (line, p, t) => { const S = cards[line.v.card], on = line.v.type === 'card'; for (const e of [wall, grain]) e.style.display = on ? '' : 'none'; label.style.display = S ? '' : 'none'; if (!S) return;
  wall.style.setProperty('--lx', (38 + (222 - azimuth(t)) * .25).toFixed(3) + '%');
  // the walk: the wall, the lamp and the label stay; the objects pass
  const q = S.T0 > 0 && old(IDX[FIRST[line.v.card]]), w = q ? (t - S.T0) / WALK : 1, e = ease(w); S.card.style.translate = w < 1 ? `${(1700 * (1 - e)).toFixed(1)}px 0` : 'none';
  if (w < 1) { const before = cards[q.v.card].card; drawCard(before, q, 1, t); before.style.display = 'block'; before.style.opacity = 1; before.style.scale = before.style.filter = ''; before.style.translate = `${(-1700 * e).toFixed(1)}px 0`; }
  stage.style.setProperty('--push', (1 + .03 * (w < 1 ? 1 - e : clamp((t - S.T0 - (q ? WALK : 0)) / (S.T1 - S.T0 - (q ? WALK : 0))))).toFixed(5));
  // the label: a new title fades in, the small print only when it changes
  const s = t - line.vs, first = IDX[line.id] === 0, fresh = line.id === FIRST[line.v.card], late = q ? .25 : 0; lN.textContent = `${S.n} of ${order.length}`; lT.textContent = line.cap; lT.style.opacity = first ? 1 : clamp((s - (fresh ? late : 0)) / .3).toFixed(3); lN.style.opacity = first || !fresh ? 1 : clamp((s - late) / .3).toFixed(3);
  lP.innerHTML = S.note; lP.style.opacity = (S.noteT > 0 ? clamp((t - S.noteT) / .4) : first || !fresh ? 1 : clamp((s - late - .15) / .3)).toFixed(3);
  const d = t - S.dot; lD.style.opacity = d >= 0 ? 1 : 0; lD.style.scale = 1.6 - .6 * snap(d / .18); };
const load = () => Promise.all([document.fonts.load('50px Gloock'), document.fonts.load('500 26px "Hanken Grotesk"'), document.fonts.load('600 20px "Hanken Grotesk"')]);
const draw = window.setTime; window.setTime = async t => { await load(); return draw(t); };
let engine = false, checked = false; Object.defineProperty(window, 'ready', { get: () => engine && checked, set: v => { engine = v; } });      // the renderer reads the mistakes once this is true, so the captions are measured first
load().then(() => { for (const l of lines) if (cards[l.v.card]) { lT.textContent = l.cap; if (lT.offsetHeight > 170) problems.push(`line ${l.id}: the label title takes more than three rows; shorten its "cap"`); }
  for (const [n, S] of Object.entries(cards)) { S.card.style.display = 'block'; for (const e of S.card.querySelectorAll('.relief')) if (e.offsetLeft + e.offsetWidth > 1040) problems.push(`card ${n}: "${e.textContent.trim()}" ends at x ${e.offsetLeft + e.offsetWidth} and runs into the label; keep it left of 1040`); S.card.style.display = 'none'; } checked = true; });
})();
