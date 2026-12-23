// node board.mjs   board.json -> scenes/board.js: one engraved paper board the camera flies over, plus window.PLACES (name -> board px).
// It prints every place in board px, for pins (data-at="name" does it for you) and camera keys ({"c": "name", "w": 3000}).
//
// A board is layers. Pick a surface, add whatever the story needs on top, and when nothing fits, draw your own (STORY.md, "Pick the board").
// Every key is optional except size. Points are board px, except on a "geo" map where they are [lon, lat].
//
//   "size": [7200, 4000]                 board px. Plan shots against it: the frame shows w px across, 16:9.
//   "surface": "map" | "desk" | "paper" | "page"     (default "map" when there is geo or land, else "paper")
//
// map: sea, coast ripples and hatched land
//   "geo": {"bounds": [lonW, latS, lonE, latN], "borders": true, "graticule": 10, "detail": "110m", "min": 900, "smooth": 2}
//                                        real coastlines and borders (Natural Earth), equirectangular at the mid latitude. "50m" for close shots;
//                                        islands under min px² are dropped; smooth = Chaikin passes on the coast.
//   "land": [{"id": "billing", "pts": [[x,y], ...], "rough": 0.2}]    invented land from a few corners, given a seeded fractal coast
//   "borders": [[[x,y], ...]]            dashed lines, clipped to the land
//   "compass": [x, y]
// desk: engraved wood grain in planks. "items" pins papers to it, "threads" ties them together
//   "items": [{"id": "memo", "at": [x,y], "w": 700, "h": 900, "tilt": -3, "paper": "beige" | "white" | "grid", "title": "INCIDENT 42",
//              "lines": 12, "pin": true}]   a sheet of paper; lines = how many lines of greeked type
//   "threads": [["memo", "photo"], ...]  a sagging ink thread between the pins of two items
// paper: plain board; "grid": 80 draws graph paper with a heavier line every 5
// page: a giant newspaper page
//   "page": {"title": "THE DAILY LEDGER", "date": "MONDAY, 21 DECEMBER 2026", "columns": 5}
//   "blocks": [{"id": "lead", "col": 0, "span": 3, "y": 900, "h": 1400, "headline": "Invoices go out on time", "size": 150}]
//
// on any surface
//   "timeline": {"y": 2000, "x0": 600, "x1": 11400, "from": 2019, "to": 2026, "step": 1, "minor": 4,
//                "eras": [{"id": "beta", "from": 2021, "to": 2022.5, "label": "BETA"}]}
//                                        an engraved ruler; places "t2021" at each labelled tick, era ids at their middle
//   "nodes": [{"id": "billing", "at": [x,y], "w": 900, "h": 520, "label": "BILLING", "sub": "turns contracts into invoices"}]
//                                        stations of a machine: an engraved slab with depth
//   "pipes": [{"from": "contracts", "to": "billing", "via": [[x,y], ...]}]
//                                        hollow pipes between nodes, square bends; each centre line is a path with id "pipe-<from>-<to>",
//                                        so a prop can ride it: data-ride="pipe-contracts-billing"
//   "featured": [{"id": "x", "land" | "country" | "pts" | "node" | "era" | "block" | "item" | "rect": [x,y,w,h],
//                 "line": "01", "word": "billing"}]   painted yellow from the bottom up on that word, multiplied over the ink;
//                                        on a map it is cross-hatched first ("hatch": true or false to choose)
//   "places": {"name": [x,y]}  "dots": ["name"]  "labels": [{"text": "...", "at": [x,y], "size": 120, "italic": true, "sp": 22}]
//   "svg": "custom.svg"                  your own engraved drawing in board px (a fragment: <path>, <g>, <text>...), drawn last.
//                                        Use the vocabulary in look.css (.e .e-thin .e-dash .e-paper .e-hatch .e-cross .e-label .e-type)
import fs from 'fs';
const B = JSON.parse(fs.readFileSync('board.json', 'utf8'));
const [W, H0] = B.size, G = B.geo;
const SURF = B.surface || (G || B.land ? 'map' : 'paper');
const rad = Math.PI / 180, f1 = v => (+v).toFixed(1);
let M = p => p, H = H0, land = [], borders = [];
const PLACES = {};
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pathOf = (q, close) => 'M' + q.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L') + (close ? 'Z' : '');
const smooth = (q, it = 3) => { for (let n = 0; n < it; n++) { const o = [];
  for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length];
    o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } q = o; } return q; };
// seeded fractal coast: each edge is split again and again, every new point pushed sideways by a shrinking random amount
const roughen = (pts, amp, seed) => { if (!amp) return pts; const r = rng(seed), out = [];
  const split = (a, b, k, d) => { if (d === 0) return; const len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 40) return;
    const nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len, o = (r() * 2 - 1) * k * len, m = [(a[0] + b[0]) / 2 + nx * o, (a[1] + b[1]) / 2 + ny * o];
    split(a, m, k * .62, d - 1); out.push(m); split(m, b, k * .62, d - 1); };
  pts.forEach((a, i) => { out.push(a); split(a, pts[(i + 1) % pts.length], amp, 6); }); return out; };
const poly = pts => pathOf(smooth(pts.map(p => M(p))), true);
const line = (pts, sm = true) => { let q = pts.map(p => M(p));
  if (sm) for (let n = 0; n < 3; n++) { const o = [q[0]]; for (let i = 0; i < q.length - 1; i++) { const a = q[i], b = q[i + 1];
    o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } o.push(q[q.length - 1]); q = o; }
  return pathOf(q); };
const text = (x, y, s, o = {}) => `<text x="${f1(x)}" y="${f1(y)}" class="${o.type ? 'e-type' : 'e-label'}" style="font-size:${o.size || 60}px;letter-spacing:${o.sp ?? (o.size || 60) * .2}px;${o.italic ? 'font-style:italic;' : ''}${o.anchor ? `text-anchor:${o.anchor};` : ''}${o.op ? `fill-opacity:${o.op};` : ''}">${esc(s)}</text>`;
// greeked type: rows of short ink bars, like text seen from afar
const greek = (x, y, w, rows, seed, lh = 34, h = 9) => { const r = rng(seed), d = [];
  for (let i = 0; i < rows; i++) { let cx = x; const end = x + w * (i === rows - 1 ? .35 + r() * .3 : .86 + r() * .14);
    while (cx < end - 20) { const ww = Math.min(end - cx, 30 + r() * 110); d.push(`M${f1(cx)} ${f1(y + i * lh)}h${f1(ww)}`); cx += ww + 14 + r() * 8; } }
  return `<path d="${d.join('')}" class="e-greek" style="stroke-width:${h}px"/>`; };

// ---------------------------------------------------------------- map geometry
let countries = null, geoPath = null;
if (G) {
  const d3 = await import('d3-geo'), topo = await import('topojson-client');
  const world = JSON.parse(fs.readFileSync(new URL(import.meta.resolve(`world-atlas/countries-${G.detail || '110m'}.json`))));
  const [l0, b0, l1, b1] = G.bounds, cos0 = Math.cos((b0 + b1) / 2 * rad), k = W / ((l1 - l0) * cos0 * rad);
  H = H0 || Math.round((b1 - b0) * rad * k);
  const proj = d3.geoProjection((x, y) => [x * cos0, y]).scale(k).translate([-l0 * rad * cos0 * k, b1 * rad * k])
    .clipExtent([[-400, -400], [W + 400, H + 400]]).precision(.3);
  M = p => proj(p); geoPath = d3.geoPath(proj);
  const lf = topo.feature(world, world.objects.land), polys = lf.features ? lf.features.flatMap(f => f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates)
    : lf.geometry.type === 'Polygon' ? [lf.geometry.coordinates] : lf.geometry.coordinates;
  // projected, then smoothed like a hand-drawn coast: real outlines, engraved feel at every zoom
  const ring = r => pathOf(smooth(r.slice(0, -1).map(p => proj(p)).filter(Boolean), G.smooth ?? 2), true);
  land.push(polys.filter(c => geoPath.area({ type: 'Polygon', coordinates: c }) >= (G.min ?? 900)).map(c => c.map(ring).join('')).join(''));
  countries = topo.feature(world, world.objects.countries).features;
  if (G.borders !== false) borders.push(geoPath(topo.mesh(world, world.objects.countries, (a, b) => a !== b)));
}
H = H || 4000;
B.land?.forEach((l, i) => land.push(pathOf(smooth(roughen(l.pts.map(p => M(p)), l.rough ?? .2, 17 + i * 101), 2), true)));
for (const b of B.borders || []) borders.push(line(b));
const LAND = land.join(' ');

// ---------------------------------------------------------------- layers
const L = { surface: [], fills: [], feat: [], lines: [], text: [] };
const defs = [`<pattern id="bd-hatch" patternUnits="userSpaceOnUse" width="22" height="22" patternTransform="rotate(17)"><line x1="11" y1="-2" x2="11" y2="24" class="e-thin" style="stroke-opacity:.38"/></pattern>`,
  `<pattern id="bd-cross" patternUnits="userSpaceOnUse" width="13" height="13" patternTransform="rotate(45)"><line x1="6.5" y1="-2" x2="6.5" y2="15" class="e-thin" style="stroke-width:2.4;stroke-opacity:.7"/><line x1="-2" y1="6.5" x2="15" y2="6.5" class="e-thin" style="stroke-width:2.2;stroke-opacity:.45"/></pattern>`,
  `<pattern id="bd-shade" patternUnits="userSpaceOnUse" width="9" height="9" patternTransform="rotate(-45)"><line x1="4.5" y1="-2" x2="4.5" y2="11" class="e-thin" style="stroke-opacity:.6"/></pattern>`,
  `<pattern id="bd-waves" patternUnits="userSpaceOnUse" width="289.03" height="22"><path d="${Array.from({ length: 49 }, (_, i) => { const x = i * 289.03 / 48; return (i ? 'L' : 'M') + x.toFixed(2) + ' ' + (11 - 4 * Math.sin(x / 46)).toFixed(2); }).join('')}" class="e-thin" style="stroke-width:2.2;stroke-opacity:.42"/></pattern>`,
  `<filter id="bd-shadow" x="-10%" y="-10%" width="130%" height="130%"><feGaussianBlur stdDeviation="9"/></filter>`];

if (SURF === 'map') {
  defs.push(`<clipPath id="bd-land"><path d="${LAND}"/></clipPath>`,
    `<mask id="bd-sea" maskUnits="userSpaceOnUse" x="-500" y="-500" width="${W + 1000}" height="${H + 1000}"><rect x="-500" y="-500" width="${W + 1000}" height="${H + 1000}" fill="#fff"/><path d="${LAND}" fill="#000"/></mask>`);
  L.surface.push(`<rect x="-400" y="-400" width="${W + 800}" height="${H + 800}" fill="url(#bd-waves)" mask="url(#bd-sea)"/>`,
    `<g mask="url(#bd-sea)" fill="none" stroke-linejoin="round"><path d="${LAND}" class="e-erase" style="stroke-width:128px"/>` +
    [[48, 2.6], [32, 3], [19, 3.6], [8, 4.4]].map(([d, w]) => `<path d="${LAND}" class="e" style="stroke-opacity:.85;stroke-width:${2 * d + w}px"/><path d="${LAND}" class="e-erase" style="stroke-width:${2 * d - w}px"/>`).join('') + '</g>',
    `<path d="${LAND}" class="e-hatch"/>`);
  if (G && G.graticule) { const g = G.graticule, [l0, b0, l1, b1] = G.bounds, d = [];
    for (let x = Math.ceil(l0 / g) * g; x <= l1; x += g) d.push(line([[x, b0 - 5], [x, b1 + 5]], false));
    for (let y = Math.ceil(b0 / g) * g; y <= b1; y += g) d.push(line([[l0 - 5, y], [l1 + 5, y]], false));
    L.surface.push(`<path d="${d.join(' ')}" class="e-thin e-dash" style="stroke-opacity:.8"/>`); }
  L.lines.push(`<path d="${LAND}" class="e" style="stroke-width:6px"/>`);
  if (borders.length) L.lines.push(`<path d="${borders.join(' ')}" class="e e-dash" clip-path="url(#bd-land)"/>`);
}
if (SURF === 'desk') {   // planks of engraved wood grain, with knots the grain flows around
  const r = rng(5), plank = 560, knots = Array.from({ length: Math.round(W * H / 2.2e6) }, () => [r() * W, r() * H, 40 + r() * 70]), d = [], seams = [];
  for (let y0 = 0; y0 < H + plank; y0 += plank) { seams.push(`M-400 ${y0}H${W + 400}`); const ph = r() * 9;
    for (let y = y0 + 14; y < y0 + plank - 8; y += 24 + r() * 10) { const q = [];
      for (let x = -400; x <= W + 400; x += 50) { let dy = 7 * Math.sin(x / 520 + ph + y / 90) + 3 * Math.sin(x / 140 + y);
        for (const [kx, ky, kr] of knots) { const dd = Math.hypot(x - kx, y - ky); if (dd < kr * 4) dy += (y < ky ? -1 : 1) * kr * 1.1 * Math.exp(-(dd * dd) / (kr * kr * 3)); }
        q.push([x, Math.min(y0 + plank - 6, Math.max(y0 + 6, y + dy))]); }
      d.push(pathOf(q)); } }
  for (const [kx, ky, kr] of knots) for (let i = 1; i <= 4; i++) d.push(`M${f1(kx - kr * i * .45)} ${f1(ky)}a${f1(kr * i * .45)} ${f1(kr * i * .22)} 0 1 0 ${f1(kr * i * .9)} 0a${f1(kr * i * .45)} ${f1(kr * i * .22)} 0 1 0 ${f1(-kr * i * .9)} 0`);
  L.surface.push(`<path d="${d.join('')}" class="e-thin" style="stroke-opacity:.26"/>`, `<path d="${seams.join('')}" class="e" style="stroke-opacity:.55"/>`);
}
if (SURF === 'paper' && B.grid) { const g = B.grid, a = [], b = [];
  for (let x = 0; x <= W; x += g) (Math.round(x / g) % 5 ? a : b).push(`M${x} 0V${H}`);
  for (let y = 0; y <= H; y += g) (Math.round(y / g) % 5 ? a : b).push(`M0 ${y}H${W}`);
  L.surface.push(`<path d="${a.join('')}" class="e-thin" style="stroke-opacity:.14"/>`, `<path d="${b.join('')}" class="e-thin" style="stroke-opacity:.3"/>`); }
const P = B.page;
let colX = null;
if (SURF === 'page' && P) {   // a newspaper page: masthead, rules, columns of greeked type
  const m = 300, top = P.top ?? 760, n = P.columns || 5, gut = 70, cw = (W - 2 * m - gut * (n - 1)) / n;
  colX = i => m + i * (cw + gut); P._cw = cw; P._gut = gut;
  L.surface.push(`<rect x="${m - 90}" y="80" width="${W - 2 * m + 180}" height="${H - 160}" class="e-paper" filter="url(#torn)"/>`);
  L.text.push(text(W / 2, 330, P.title || 'THE DAILY', { size: 230, sp: 30, anchor: 'middle' }));
  L.lines.push(`<path d="M${m} 420H${W - m}M${m} 440H${W - m}M${m} ${top - 70}H${W - m}" class="e"/>`);
  if (P.date) L.text.push(text(W / 2, top - 105, P.date, { type: true, size: 44, sp: 12, anchor: 'middle' }));
  const taken = (B.blocks || []).map(b => [b.col, b.col + (b.span || 1), b.y, b.y + b.h]);
  for (let i = 0; i < n; i++) { if (i) { const cut = taken.filter(([c0, c1]) => i > c0 && i < c1).sort((a, b) => a[2] - b[2]); let y0 = top, d = '';
      for (const [, , a, b] of cut) { if (a > y0) d += `M${f1(colX(i) - gut / 2)} ${y0}V${a - 40}`; y0 = Math.max(y0, b + 40); }
      d += `M${f1(colX(i) - gut / 2)} ${y0}V${H - 220}`; L.lines.push(`<path d="${d}" class="e-thin"/>`); }
    let y = top + 30; const free = (y0, y1) => !taken.some(([c0, c1, a, b]) => i >= c0 && i < c1 && y1 > a && y0 < b);
    while (y < H - 260) { const h = 160 + ((i * 7 + y) % 5) * 70; if (free(y, y + h)) L.fills.push(greek(colX(i), y, cw, Math.floor(h / 34), i * 31 + y)); y += h + 50; } }
  for (const [i, b] of (B.blocks || []).entries()) { const x = colX(b.col), w = cw * (b.span || 1) + gut * ((b.span || 1) - 1), sz = b.size || 110;
    const words = b.headline.split(' '), rows = []; let cur = '';
    for (const wd of words) { const t = cur ? cur + ' ' + wd : wd; if (t.length * sz * .56 > w && cur) { rows.push(cur); cur = wd; } else cur = t; } rows.push(cur);
    rows.forEach((r, k) => L.text.push(text(x, b.y + sz * (k + .85), r, { size: sz, sp: 0, anchor: 'start' })));
    const ty = b.y + sz * rows.length + 60; L.fills.push(greek(x, ty, w, Math.max(0, Math.floor((b.y + b.h - ty) / 34)), 900 + i * 17));
    PLACES[b.id] = [Math.round(x + w / 2), Math.round(b.y + b.h / 2)]; b._r = [x - 20, b.y - 10, w + 40, sz * rows.length + 40]; }   // featured paints the headline
}

// items: papers on the board, each with a pin; threads between pins
const IT = {};
for (const [i, it] of (B.items || []).entries()) { const [x, y] = it.at, w = it.w || 600, h = it.h || 780, t = it.tilt ?? ((i % 2 ? 1 : -1) * (1.5 + i % 3));
  const fill = it.paper === 'grid' ? 'e-paper-w' : it.paper === 'white' ? 'e-paper-w' : 'e-paper';
  const g = [`<rect x="${-w / 2 + 14}" y="${-h / 2 + 22}" width="${w}" height="${h}" class="e-shadow" filter="url(#bd-shadow)"/>`,
    `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" class="${fill}" filter="url(#torn)"/>`];
  if (it.paper === 'grid') { const d = []; for (let gx = -w / 2 + 34; gx < w / 2; gx += 34) d.push(`M${gx} ${-h / 2 + 8}V${h / 2 - 8}`); for (let gy = -h / 2 + 34; gy < h / 2; gy += 34) d.push(`M${-w / 2 + 8} ${gy}H${w / 2 - 8}`); g.push(`<path d="${d.join('')}" class="e-thin" style="stroke-opacity:.18"/>`); }
  let ty = -h / 2 + 90;
  if (it.title) { g.push(text(-w / 2 + 50, ty, it.title, { type: true, size: 40, sp: 6, anchor: 'start' })); ty += 60; }
  if (it.lines) g.push(greek(-w / 2 + 50, ty, w - 100, it.lines, 300 + i * 13, 30, 7));
  if (it.pin !== false) g.push(`<circle cx="0" cy="${-h / 2 + 40}" r="17" class="e-pin"/><circle cx="-5" cy="${-h / 2 + 35}" r="5" style="fill:var(--paperw)"/>`);
  L.fills.push(`<g transform="translate(${x} ${y}) rotate(${t})">${g.join('')}</g>`);
  const a = t * rad, py = -h / 2 + 40, rot = ([lx, ly]) => [x + lx * Math.cos(a) - ly * Math.sin(a), y + lx * Math.sin(a) + ly * Math.cos(a)];
  IT[it.id] = { pin: rot([0, py]), poly: [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(rot) };
  PLACES[it.id] = [x, y]; }
for (const [a, b] of B.threads || []) { const p = IT[a].pin, q = IT[b].pin, sag = Math.hypot(q[0] - p[0], q[1] - p[1]) * .08;
  L.text.push(`<path d="M${f1(p[0])} ${f1(p[1])}Q${f1((p[0] + q[0]) / 2)} ${f1((p[1] + q[1]) / 2 + sag)} ${f1(q[0])} ${f1(q[1])}" class="e" style="stroke-width:3px"/>`); }

// timeline: an engraved ruler with ticks, labels and eras
const T = B.timeline;
let tx = null;
if (T) { const { y, x0, x1, from, to } = T, step = T.step || 1, minor = T.minor || 0; tx = v => x0 + (v - from) / (to - from) * (x1 - x0);
  for (const [i, e] of (T.eras || []).entries()) { const a = tx(e.from), b = tx(e.to);
    L.fills.push(`<rect x="${f1(a)}" y="${y - 330}" width="${f1(b - a)}" height="290" class="e-paper" filter="url(#torn)"/><rect x="${f1(a)}" y="${y - 330}" width="${f1(b - a)}" height="290" fill="url(#bd-shade)" style="opacity:.5"/>`);
    L.text.push(text((a + b) / 2, y - 160, e.label || e.id, { size: 64, anchor: 'middle' }));
    if (e.id) PLACES[e.id] = [Math.round((a + b) / 2), y - 185]; e._r = [a, y - 330, b - a, 290]; }
  const d = [`M${x0 - 80} ${y}H${x1 + 80}M${x0 - 80} ${y + 34}H${x1 + 80}`], dm = [];
  for (let v = from; v <= to + 1e-9; v += step) { const x = tx(v); d.push(`M${f1(x)} ${y - 40}V${y + 74}`);
    L.text.push(text(x, y + 170, T.labels?.[v] ?? v, { size: 72, anchor: 'middle', sp: 8 })); PLACES['t' + v] = [Math.round(x), y];
    if (minor && v + step <= to + 1e-9) for (let k = 1; k < minor; k++) dm.push(`M${f1(tx(v + step * k / minor))} ${y}V${y + 34}`); }
  L.lines.push(`<rect x="${x0 - 80}" y="${y}" width="${x1 - x0 + 160}" height="34" class="e-paper"/><path d="${d.join('')}" class="e"/><path d="${dm.join('')}" class="e-thin"/>`); }

// nodes and pipes: an engraved machine. Pipes are hollow (ink, then paper inside); their centre lines are rideable paths
const N = {};
for (const n of B.nodes || []) { const [cx, cy] = n.at, w = n.w || 800, h = n.h || 480, x = cx - w / 2, y = cy - h / 2, dp = n.depth ?? 46;
  N[n.id] = { cx, cy, x, y, w, h }; PLACES[n.id] = [cx, cy]; n._r = [x, y, w, h]; }
for (const p of B.pipes || []) { const a = N[p.from], b = N[p.to]; if (!a || !b) throw new Error(`pipe ${p.from} -> ${p.to}: no such node`);
  const pts = [[a.cx, a.cy], ...(p.via || []), [b.cx, b.cy]];
  if (!p.via) { if (Math.abs(a.cy - b.cy) > 10 && Math.abs(a.cx - b.cx) > 10) pts.splice(1, 0, [(a.cx + b.cx) / 2, a.cy], [(a.cx + b.cx) / 2, b.cy]); }
  const r = 70, q = [pts[0]]; let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) { const [p0, p1, p2] = [pts[i - 1], pts[i], pts[i + 1]], l1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), l2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), k = Math.min(r, l1 / 2, l2 / 2);
    const s = [p1[0] - (p1[0] - p0[0]) / l1 * k, p1[1] - (p1[1] - p0[1]) / l1 * k], e = [p1[0] + (p2[0] - p1[0]) / l2 * k, p1[1] + (p2[1] - p1[1]) / l2 * k];
    d += `L${f1(s[0])} ${f1(s[1])}Q${f1(p1[0])} ${f1(p1[1])} ${f1(e[0])} ${f1(e[1])}`; }
  d += `L${f1(pts.at(-1)[0])} ${f1(pts.at(-1)[1])}`; const id = `pipe-${p.from}-${p.to}`;
  L.fills.push(`<path d="${d}" class="e" style="stroke-width:${p.width || 64}px;stroke-linecap:butt"/><path d="${d}" class="e-erase" style="stroke-width:${(p.width || 64) - 12}px;stroke-linecap:butt"/><path d="${d}" class="e-thin" style="stroke-opacity:.4;stroke-dasharray:4 16"/><path id="${id}" d="${d}" fill="none" stroke="none"/>`); }
for (const n of B.nodes || []) { const { x, y, w, h } = N[n.id], dp = n.depth ?? 46;
  L.fills.push(`<path d="M${x + w} ${y}l${dp} ${dp}v${h}h${-w}l${-dp} ${-dp}Z" fill="url(#bd-shade)" class="e-thin"/><rect x="${x}" y="${y}" width="${w}" height="${h}" class="e-paper"/>`);
  L.lines.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" class="e" style="stroke-width:6px"/><rect x="${x + 16}" y="${y + 16}" width="${w - 32}" height="${h - 32}" class="e-thin"/>`);
  L.text.push(text(x + w / 2, y + h / 2 + (n.sub ? -10 : 25), n.label || n.id.toUpperCase(), { size: n.size || 76, anchor: 'middle' }));
  if (n.sub) L.text.push(text(x + w / 2, y + h / 2 + 60, n.sub, { type: true, size: 34, sp: 3, anchor: 'middle', op: .8 })); }

// featured: cross-hatch, then yellow paint that sweeps on from the bottom on its word
const featD = f => { const R = r => `M${r[0]} ${r[1]}h${r[2]}v${r[3]}h${-r[2]}Z`;
  if (f.country) return geoPath(countries.find(c => c.properties.name === f.country) || (() => { throw new Error('no country ' + f.country + ' in Natural Earth'); })());
  if (f.land) return poly(B.land.find(l => l.id === f.land).pts);
  if (f.node) return R(B.nodes.find(n => n.id === f.node)._r);
  if (f.era) return R(T.eras.find(e => e.id === f.era)._r);
  if (f.block) return R(B.blocks.find(b => b.id === f.block)._r);
  if (f.item) return pathOf(IT[f.item].poly, true);
  if (f.rect) return R(f.rect);
  return poly(f.pts); };
for (const f of B.featured || []) { const clip = SURF === 'map' && (f.pts || f.land || f.country) ? ' clip-path="url(#bd-land)"' : '', d = featD(f);
  if (f.hatch ?? SURF === 'map') L.feat.push(`<path d="${d}" fill="url(#bd-cross)"${clip}/>`);
  L.feat.push(
    `<g class="sweep"${f.line ? ` data-l="${f.line}"` : ''}${f.word ? ` data-a="${f.word}"` : ''}><g${clip}><path d="${d}" class="e-yel" filter="url(#paint)"/></g></g>`); }

for (const [n, p] of Object.entries(B.places || {})) PLACES[n] = M(p).map(v => Math.round(v));
for (const n of B.dots || []) { const [x, y] = PLACES[n]; L.text.push(`<circle cx="${x}" cy="${y}" r="10" class="e-dot"/>`); }
if (B.compass) { const [cx, cy] = M(B.compass), R = 170, pts = [];
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 - Math.PI / 2, rr = R * (k % 2 ? .8 : 1.3), tip = [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr],
      l = [cx + Math.cos(a + .35) * R * .2, cy + Math.sin(a + .35) * R * .2], r = [cx + Math.cos(a - .35) * R * .2, cy + Math.sin(a - .35) * R * .2];
    pts.push(`<path d="M${tip}L${l}L${cx},${cy}Z" class="e-dot"/><path d="M${tip}L${r}L${cx},${cy}" class="e" style="stroke-width:3px"/>`); }
  L.text.push(`<g><circle cx="${cx}" cy="${cy}" r="${R}" class="e"/><circle cx="${cx}" cy="${cy}" r="${R * .8}" class="e-thin"/>${pts.join('')}</g>`); }
for (const t of B.labels || []) { const [x, y] = M(t.at); L.text.push(text(x, y, t.text, { size: t.size, sp: t.sp, italic: t.italic, anchor: 'middle', op: .9 })); }
const custom = B.svg ? fs.readFileSync(B.svg, 'utf8') : '';

const S = `<svg class="engraved" xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="position:absolute;left:0;top:0;overflow:visible">
<defs>${defs.join('\n')}</defs>
${[...L.surface, ...L.fills, ...L.feat, ...L.lines, ...L.text].join('\n')}
${custom}
</svg>`;
fs.writeFileSync('scenes/board.js', `// written by board.mjs from board.json; do not edit\nwindow.PLACES = ${JSON.stringify(PLACES)};\n` +
  `document.querySelectorAll('.board').forEach(b => { b.style.width = '${W}px'; b.style.height = '${H}px'; b.insertAdjacentHTML('afterbegin', ${JSON.stringify(S)}); });\n`);
console.log(`board ${W} x ${H} px, surface ${SURF} -> scenes/board.js`);
const w = Math.max(...Object.keys(PLACES).map(n => n.length), 4);
for (const [n, [x, y]] of Object.entries(PLACES)) console.log(n.padEnd(w), String(x).padStart(6), String(y).padStart(6));
