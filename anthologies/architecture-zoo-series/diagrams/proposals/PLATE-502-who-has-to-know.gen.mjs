// DIA-502. Usage: node PLATE-502-who-has-to-know.gen.mjs <out.svg>
// Minard manner: one stream per module a change reaches. Width W per module, on both sides.
// Data: Parnas 1972, "Changeability" and "The Criteria". See the companion file.
import { plate, write, f } from './frame.mjs';
import { rng, line, bezier, join, straight, offsetLine, ribbon, chev, FLOW_STYLE } from './flow.mjs';
const W = 11, PITCH = 15, LX = 196, RX = 764, CL = 398, CR = 562, rnd = rng(502);
const LM = ['Input', 'Circular Shift', 'Alphabetizing', 'Output', 'Master Control'];
const RM = ['Input', 'Line Storage', 'Circular Shifter', 'Alphabetizer', 'Output', 'Master Control'];
const D = [
  { t: ['Input format'], l: [0], r: [0] },
  { t: ['All lines are', 'held in memory'], l: [0, 1, 2, 3, 4], r: [1], a: 1 },
  { t: ['Four characters', 'per machine word'], l: [0, 1, 2, 3, 4], r: [1], a: 1 },
  { t: ['Circular shifts are', 'kept as an index'], l: [1, 2, 3], r: [2] },
  { t: ['The list is sorted', 'once, up front'], l: [2, 3], r: [3], dash: 'l' },
  { t: ['The shifts come', 'in a fixed order'], l: [], r: [2, 3], dash: 'r' },
];
// decision rows: gap fixed, row height = streams leaving on the left
const TOP = 154, BOT = 524;
const hs = D.map((d) => Math.max(d.l.length * PITCH, 32)), RULE = 28, gap = (BOT - TOP - RULE - hs.reduce((a, b) => a + b, 0)) / (D.length - 1);
let y = TOP; D.forEach((d, i) => { d.y = y + hs[i] / 2; y += hs[i] + gap; if (i === 3) { d.rule = y - gap / 2 + 9; y += RULE; } });
// module walls: height = streams arriving, spaced evenly
const walls = (names, side) => {
  const n = names.map((_, m) => D.filter((d) => d[side].includes(m)).length), h = n.map((k) => Math.max(k * PITCH, 18));
  const g = (BOT - TOP - h.reduce((a, b) => a + b, 0)) / (names.length - 1); let y = TOP;
  return names.map((t, m) => { const o = { t, n: n[m], h: h[m], y0: y, c: y + h[m] / 2 }; y += h[m] + g; return o; });
};
const L = walls(LM, 'l'), R = walls(RM, 'r');
let streams = [], s = '';
for (const side of ['l', 'r']) {
  const M = side === 'l' ? L : R, seen = M.map(() => 0);
  D.forEach((d) => d[side].forEach((m, k) => {
    const y0 = d.y + (k - (d[side].length - 1) / 2) * PITCH, y1 = M[m].c + (seen[m]++ - (M[m].n - 1) / 2) * PITCH;
    const x0 = side === 'l' ? CL : CR, x1 = side === 'l' ? LX : RX, q = (x1 - x0) * 0.5;
    streams.push({ d, side, cl: bezier([[x0, y0], [x0 + q, y0], [x1 - q, y1], [x1, y1]], 60), dy: Math.abs(y1 - y0) });
  }));
}
// longest crossings first, rust last so that it lies on top
streams.sort((a, b) => (a.d.a || 0) - (b.d.a || 0) || b.dy - a.dy);
for (const t of streams) {
  const a = offsetLine(t.cl, W / 2 - 0.6), b = offsetLine(t.cl, -W / 2 + 0.6), hollow = t.d.dash === t.side;
  s += `<path d="${line(a.concat([...b].reverse()))} Z" class="paper"/>`;
  if (hollow) s += `<path d="${line(a)}" class="dsh"/><path d="${line(b)}" class="dsh"/>`;
  else s += ribbon({ cl: t.cl, hw: W / 2 - 0.6, rnd, pitch: 3.4, wobble: 0.35, cls: t.d.a ? 'sta' : 'st', bankCls: t.d.a ? 'la' : 'l' }).replaceAll('class="la"', 'class="la" style="stroke-width:1.1"').replaceAll('class="l"', 'class="l" style="stroke-width:1"');
}
let lab = '';
D.forEach((d, j) => { const n = d.t.length; lab += `<text x="${CL + 8}" y="${f(d.y + 5 - (n - 1) / 2 * 17)}" class="dec${d.a ? ' ra' : ''}">${j + 1}</text>`; if (d.rule) lab += `<line x1="${CL}" y1="${f(d.rule)}" x2="${CR}" y2="${f(d.rule)}" class="thin"/><text x="480" y="${f(d.rule + 12)}" text-anchor="middle" class="sm">not in the totals</text>`; d.t.forEach((t, i) => { lab += `<text x="424" y="${f(d.y + 5 + (i - (n - 1) / 2) * 17)}" class="dec${d.a ? ' ra' : ''}">${t}</text>`; }); });
const wall = (o, x, left) => `<rect x="${left ? x - 11 : x}" y="${f(o.y0 - 3)}" width="11" height="${f(o.h + 6)}" class="${o.n ? 'hb' : 'b'}"/>` +
  `<text x="${left ? x - 20 : x + 20}" y="${f(o.c + (o.n ? 0 : 5))}" text-anchor="${left ? 'end' : 'start'}" class="mod">${o.t}</text>` +
  (o.n ? '' : '');
L.forEach((o) => { lab += wall(o, LX, true); }); R.forEach((o) => { lab += wall(o, RX, false); });
const cnt = (o, x, left, txt) => `<text x="${x}" y="${f(o.c + 17)}" text-anchor="${left ? 'end' : 'start'}" class="sm">${/,/.test(txt) ? 'decisions' : 'decision'} ${txt}</text>`;
[['1, 2, 3'], ['2, 3, 4'], ['2, 3, 4, (5)'], ['2, 3, 4, (5)'], ['2, 3']].forEach((t, i) => { lab += cnt(L[i], LX - 20, true, t[0]); });
[['1'], ['2, 3'], ['4, (6)'], ['5, (6)']].forEach((t, i) => { lab += cnt(R[i], RX + 20, false, t[0]); });
[4, 5].forEach((i) => { lab += `<text x="${RX + 20}" y="${f(R[i].c + 21)}" class="sm">none</text>`; });
const body = `
  <text x="296" y="88" text-anchor="middle" class="hd">First design: one module for each step</text>
  <text x="664" y="88" text-anchor="middle" class="hd">Second design: each module hides a decision</text>
  <text x="296" y="128" text-anchor="middle" class="huge">14 <tspan class="nsub">module changes, decisions 1 to 4</tspan></text>
  <text x="664" y="128" text-anchor="middle" class="huge">4 <tspan class="nsub">module changes, decisions 1 to 4</tspan></text>
  <text x="480" y="148" text-anchor="middle" class="sm">if this decision changes</text>
  ${s}${lab}
  <text x="480" y="554" text-anchor="middle" class="it">Change <tspan style="fill:var(--accent)">how the lines are stored</tspan> and all five modules of the first design must change. In the second, only Line Storage must.</text>
  <text x="480" y="573" text-anchor="middle" class="sm">Solid: a module that must change. Dashed, and in brackets: Parnas describes the change but does not count modules, so we inferred which.</text>
  <text x="480" y="589" text-anchor="middle" class="sm">Decision 6 is from later in the paper. The second design puts that order in a definition other modules can rely on. He calls it a design error.</text>`;
write(process.argv[2], plate({
  n: 502, roman: 'II', section: 2, sectionName: 'DEFINING CHANGE AND ITS COST', title: 'Who Has to Know',
  caption: 'A program that lists every rotation of every line in alphabetical order, divided into modules two ways. Data: Parnas, 1972.',
  desc: 'Six design decisions of one small program stand in a column down the middle. Streams run left to the five modules of a first design and right to the six modules of a second. One solid stream is one module that must change. On the left, a change of input format reaches one module, changes to how lines are held in memory and how characters are packed reach all five, and storing shifts as an index reaches three: fourteen streams. On the right the same four changes send one stream each, four in all. The two changes about stored lines are in rust: ten streams on the left, two on the right, both into Line Storage. The fifth decision, sorting the list once, is dashed on the left because Parnas gives no count, and reaches one module on the right. The sixth, a fixed order for the shifts, is dashed on the right and runs to the Circular Shifter and the Alphabetizer.', style: FLOW_STYLE + ` .hd { font-size: 16px; } .dec { font-size: 14.5px; } .ra { fill: var(--accent); } .nsub { font-size: 14px; font-style: italic; } .mod { font-size: 15px; } .dsh { fill: none; stroke: var(--soft); stroke-width: 1.1; stroke-dasharray: 5 4; }`,
  body,
}));
