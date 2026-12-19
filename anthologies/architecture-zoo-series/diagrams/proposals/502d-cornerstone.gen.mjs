// DIA-502D. Tradition: Aaron Douglas's silhouettes under stepped rings of light, cut as a protest linocut.
// The figure is Line Storage, the module the first design did not have, drawn as the foundation stone.
// Above, the two storage decisions run through all five modules of the first design, beside an empty place.
// Below they land on one, and stop there.
import { write, f, rng } from './lib.mjs';
import { R1, R2, STORAGE } from './parnas.mjs';
const W = 1200, rnd = rng(1934), j = (a) => (rnd() - 0.5) * a;
const K = '#12100E', BONE = '#F3E9C9', RED = '#CC2019', RING = ['#EBDFA6', '#BCC896', '#86AA8B', '#4E7F79', '#2A5256'];
const poly = (pts) => 'M' + pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L') + 'Z';
const cut = (pts, a = 5) => poly(pts.map(([x, y]) => [x + j(a), y + j(a)])); // every edge is cut by hand
// a gouge is a wedge: it enters thin, opens off center and leaves thin
const gouge = ([x0, y0], [x1, y1], w, bend = 0) => { const L = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / L, ny = (x1 - x0) / L, t = 0.35 + rnd() * 0.3, mx = x0 + (x1 - x0) * t + nx * bend, my = y0 + (y1 - y0) * t + ny * bend; return poly([[x0, y0], [mx + nx * w / 2, my + ny * w / 2], [x1, y1], [mx - nx * w / 2, my - ny * w / 2]]); };
const LT = {
  N: [[[0, 0], [34, 0], [66, 78], [66, 0], [98, 0], [98, 150], [66, 150], [32, 70], [32, 150], [0, 150]]], O: [[[14, 0], [84, 0], [98, 18], [98, 132], [84, 150], [14, 150], [0, 132], [0, 18]], [[36, 34], [62, 34], [62, 116], [36, 116]]],
  B: [[[0, 0], [76, 0], [92, 16], [92, 58], [80, 72], [96, 88], [96, 134], [80, 150], [0, 150]], [[34, 30], [58, 30], [58, 58], [34, 58]], [[34, 88], [61, 88], [61, 120], [34, 120]]], D: [[[0, 0], [72, 0], [96, 26], [96, 124], [72, 150], [0, 150]], [[34, 32], [62, 32], [62, 118], [34, 118]]],
  Y: [[[0, 0], [35, 0], [50, 52], [65, 0], [100, 0], [67, 92], [67, 150], [33, 150], [33, 92]]], E: [[[0, 0], [82, 0], [82, 32], [34, 32], [34, 58], [74, 58], [74, 90], [34, 90], [34, 118], [84, 118], [84, 150], [0, 150]]], L: [[[0, 0], [34, 0], [34, 117], [80, 117], [80, 150], [0, 150]]],
  S: [[[14, 0], [88, 0], [88, 33], [34, 33], [34, 56], [82, 56], [94, 70], [94, 136], [80, 150], [4, 150], [4, 117], [60, 117], [60, 91], [14, 91], [0, 77], [0, 14]]], H: [[[0, 0], [34, 0], [34, 56], [63, 56], [63, 0], [97, 0], [97, 150], [63, 150], [63, 90], [34, 90], [34, 150], [0, 150]]],
  A: [[[30, 0], [70, 0], [102, 150], [68, 150], [63, 120], [37, 120], [32, 150], [-2, 150]], [[50, 38], [58, 90], [42, 90]]], T: [[[0, 0], [90, 0], [90, 34], [62, 34], [62, 150], [28, 150], [28, 34], [0, 34]]], M: [[[0, 0], [38, 0], [60, 62], [82, 0], [120, 0], [120, 150], [88, 150], [88, 70], [70, 118], [50, 118], [32, 70], [32, 150], [0, 150]]],
  V: [[[0, 0], [35, 0], [50, 92], [65, 0], [100, 0], [68, 150], [32, 150]]], I: [[[0, 0], [34, 0], [34, 150], [0, 150]]], R: [[[0, 0], [76, 0], [94, 18], [94, 70], [80, 86], [98, 150], [63, 150], [50, 94], [34, 94], [34, 150], [0, 150]], [[34, 32], [60, 32], [60, 64], [34, 64]]], G: [[[14, 0], [92, 0], [92, 34], [34, 34], [34, 117], [62, 117], [62, 96], [48, 96], [48, 66], [94, 66], [94, 150], [14, 150], [0, 134], [0, 16]]],
};
const wide = (c) => Math.max(...LT[c][0].map((p) => p[0])), GAP = 11, SP = 46;
// set a word to an exact width and return its path and height
const word = (t, x, y, width) => {
  const n = [...t].reduce((s, c) => s + (c === ' ' ? SP : wide(c) + GAP), -GAP), k = width / n; let d = '';
  for (const c of t) { if (c === ' ') { x += SP * k; continue; } const r = j(0.03), dy = j(4) * k; for (const s of LT[c]) d += cut(s.map(([a, b]) => [x + a * k - b * k * r, y + b * k + dy]), 3.2 * k); x += (wide(c) + GAP) * k; }
  return { d, h: 150 * k };
};
const tx = (x, y, a, c, lh, an = 'start') => a.map((q, i) => `<text x="${f(x)}" y="${f(y + i * lh)}" text-anchor="${an}" class="${c}">${q}</text>`).join('');
// the head is drawn level, then lifted: points above the collar turn about the base of the neck
const DY = -196, LIFT = 8 * Math.PI / 180;
const P = ([x, y]) => { const t = Math.max(0, Math.min(1, (1215 - y) / 170)), a = LIFT * t, u = x - 690, v = y - 1120; return [690 + u * Math.cos(a) - v * Math.sin(a), 1120 + u * Math.sin(a) + v * Math.cos(a) + DY]; };
const T = 1240 + DY, BL = 250, BR = 1172; // top, left and right of the foundation stone
const lines = [['NOBODY'], ['ELSE HAS'], ['TO MOVE']]; let y = T + 146; const mids = []; const slogan = lines.map(([t]) => { mids.push(y - 18); const w = word(t, BL + 34, y, BR - BL - 70); y += w.h + 34; return w.d; }).join('');
const FOOT = y + 14, H = Math.round(FOOT + 96);
const HEAD = [[392, 1240], [470, 1226], [530, 1204], [566, 1168], [580, 1120], [572, 1080], [530, 1066], [486, 1066], [464, 1050], [458, 1026], [465, 1003], [446, 991], [440, 975], [460, 962], [436, 957], [434, 945], [453, 934], [456, 921], [428, 913], [419, 897], [430, 878], [452, 842], [468, 810], [457, 778], [460, 730], [474, 680], [512, 628], [572, 592], [652, 576], [732, 590], [794, 634], [828, 704], [836, 788], [820, 862], [794, 920], [780, 972], [778, 1042], [790, 1112], [820, 1180], [872, 1226], [900, 1240]].map(P);
const BLOCK = [[BL, T + 4], ...HEAD.slice(0, 1), ...HEAD.slice(1, -1), [BR, T - 3], [BR + 5, T + 420], [BR - 2, H + 10], [BL - 5, H + 10], [BL + 4, T + 380]];
const g = (a, b, w, bend) => gouge(P(a), P(b), w, bend);
const light = poly([[474, 690], [488, 694], [474, 768], [463, 772]].map(P)) + poly([[473, 815], [482, 824], [458, 874], [434, 892], [455, 848]].map(P)) // forehead and nose planes
  + g([466, 786], [556, 774], 9, -7) + g([512, 640], [546, 622], 5) // brow, hairline
  + poly([[640, 850], [598, 872], [556, 912], [530, 966], [572, 934], [606, 896]].map(P)) + g([524, 862], [500, 908], 6, -4) // cheekbone
  + g([652, 1000], [516, 1052], 12, 8) + g([600, 1034], [548, 1056], 5) + g([474, 1024], [484, 1050], 6) // jaw and chin
  + g([734, 944], [586, 1212], 17, -12) + g([742, 1010], [650, 1206], 7, -10) + g([620, 1080], [598, 1150], 5) // tendon of the neck
  + g([822, 716], [818, 846], 8, 6) + g([806, 900], [784, 962], 5); // rim light behind
const ear = poly([[690, 806], [722, 794], [744, 816], [738, 858], [712, 896], [722, 850], [722, 822], [708, 812]].map(P)) + g([700, 830], [704, 872], 8, 4);
let hair = ''; for (let i = 0; i < 120; i++) { const x = 560 + rnd() * 262, yy = 596 + rnd() * 300, d = Math.hypot((x - 650) / 178, (yy - 760) / 180); if (d > 0.97 || d < 0.6 || x < 590 + (yy - 600) * 0.45 || (x > 672 && x < 762 && yy > 776 && yy < 914)) continue; const a = Math.atan2(yy - 760, x - 650) + 1.5 + j(0.5), l = 8 + rnd() * 13; hair += g([x, yy], [x + Math.cos(a) * l, yy + Math.sin(a) * l], 2 + rnd() * 3); }
const eye = `<path d="${poly([[486, 808], [506, 797], [542, 802], [526, 812], [502, 815]].map(P))}" fill="${BONE}"/><path d="${poly([[480, 794], [512, 792], [508, 818], [480, 818]].map(P))}" fill="${K}"/><path d="${g([460, 963], [506, 968], 5, 1)}" fill="${BONE}"/>`;
const rings = [[1500, 4], [690, 3], [510, 2], [350, 1], [236, 0]].map(([r, c]) => { const n = 40, p = []; for (let q = 0; q < n; q++) { const a = q / n * 2 * Math.PI + j(0.05); p.push([640 + Math.cos(a) * (r + j(9)), 800 + DY + Math.sin(a) * (r + j(9))]); } return `<path d="${poly(p)}" fill="${RING[c]}"/>`; }).join('');
const stone = (x, y0, w, h, t) => { let m = ''; for (let i = 0; i < w / 30; i++) { const s = rnd() < 0.5, u = x + 18 + rnd() * (w - 36), l = 12 + rnd() ** 2 * 14; m += s ? gouge([u, y0 + 9], [u + j(9), y0 + 11 + l], 3 + rnd() * 3) : gouge([u, y0 + h - 9], [u + j(9), y0 + h - 11 - l], 3 + rnd() * 3); } return `<path d="${cut([[x, y0], [x + w * 0.55, y0], [x + w, y0], [x + w, y0 + h], [x + w * 0.4, y0 + h], [x, y0 + h]], 4)}" fill="${K}"/><path d="${cut([[x + 7, y0 + 8], [x + w - 8, y0 + 7], [x + w - 7, y0 + h - 8], [x + 8, y0 + h - 7]], 4)}" fill="${BONE}"/><path d="${m}" fill="${K}"/>` + tx(x + w / 2, y0 + h / 2 + 8 - (t.length - 1) * 12.5, t, 's', 25, 'middle'); };
// a crack runs out of the beam and into the stone
const crack = (x, y0, dir, len) => { let px = x, py = y0, l = [], r = [], w = 5 + rnd() * 3; const n = 3 + Math.floor(rnd() * 3); for (let i = 0; i <= n; i++) { const ww = w * (1 - i / n); l.push([px - ww, py]); r.unshift([px + ww, py]); px += j(26); py += dir * len / n; } return poly([...l, ...r]); };
const t2 = (s) => s === 1 || s === 4; // two-line labels sit lower, so their cracks are shorter
const NAMES = [['All lines held', 'in memory'], ['Four characters', 'per machine word']];
// first design
const YA = 100, HA = 214, TOP = [[186, 104, ['Input']], [294, 124, ['Circular', 'Shift']], [422, 200, ['Alphabetizing']], [626, 124, ['Output']], [754, 130, ['Master', 'Control']]];
let top = TOP.map(([x, w, t]) => stone(x, YA, w, HA, t)).join(''), hits = 0;
STORAGE.forEach((d, q) => {
  const yb = YA + (q ? HA - 72 : 18), m = yb + 27;
  let c = ''; R1[d].forEach((s) => { hits++; const x = TOP[s][0] + TOP[s][1] * (0.3 + rnd() * 0.4); c += q ? crack(x, yb + 4, -1, t2(s) ? 9 : 16 + rnd() * 6) + crack(x + j(40), yb + 50, 1, 24) : crack(x, yb + 50, 1, 14 + rnd() * 8) + crack(x + j(40), yb + 4, -1, 22); });
  top += `<path d="${c}" fill="${K}"/><path d="${cut([[-10, yb], [420, yb + 2], [884, yb - 1], [914, yb + 12], [892, yb + 22], [922, yb + 36], [886, yb + 54], [460, yb + 53], [-10, yb + 55]], 4)}" fill="${RED}"/>` + tx(18, m - 4, NAMES[q], 'bm', 20);
});
if (hits !== 10) throw new Error('count');
top += `<path d="${cut([[950, YA], [1172, YA - 2], [1170, YA + HA], [952, YA + HA + 2]], 4)}" fill="${K}"/>` + tx(1061, YA + 66, ['No module', 'hides how', 'the lines', 'are stored'], 'em', 29, 'middle');
// second design: the others stand on the foundation stone, the beams break on its side
const S = 124, stones = stone(BL + 6, T - S, 158, S, ['Circular', 'Shifter']) + stone(BL + 2, T - 2 * S, 150, S, ['Input']) + stone(902, T - S, 266, S, ['Alphabetizer']) + stone(906, T - 2 * S, 118, S, ['Output']) + stone(1026, T - 2 * S, 140, S, ['Master', 'Control']);
let beams = '', stops = 0;
STORAGE.forEach((d, q) => {
  const m = mids[q], yb = m - 42; stops += R2[d].length;
  // the crack runs into the stone along the gap between two lines of lettering
  const top = [], low = []; let x = BL + 6, yy = m, fork = ''; const zz = [0, -7, 6, -3, 9, -8, 1, -5]; for (let i = 0; i <= 7; i++) { const w = 9 * (1 - i / 7) ** 0.7; top.push([x, yy - w / 2]); low.unshift([x, yy + w / 2]); if (i === (q ? 2 : 4)) fork = poly([[x - 3, yy], [x + 22, yy + (yy > m ? -11 : 11)], [x + 44, yy + (yy > m ? -15 : 15)], [x + 20, yy + (yy > m ? -7 : 7)]]); x += (i % 2 ? 34 : 9) + rnd() * 16; yy = m + zz[(i + 1 + q * 2) % 8]; }
  const sp = [[-30, -16, -62, -78, 19], [-58, -22, -118, -52, 12], [-14, -34, -26, -74, 10], [-26, 100, -70, 164, 18], [-62, 104, -128, 128, 11], [-12, 112, -20, 150, 9]].filter((_, i) => (q ? [0, 3, 4, 5] : [0, 1, 2, 4]).includes(i)).map(([a, b, c, e, w]) => gouge([BL + a + j(8), yb + b], [BL + c + j(10), yb + e], w)).join('');
  beams += `<path d="${poly([...top, ...low])}${fork}" fill="${RING[2]}"/><path d="${cut([[-10, yb], [150, yb + 2], [216, yb - 4], [BL + 8, yb - 12], [BL + 2, yb + 16], [BL + 20, yb + 24], [BL + 10, yb + 42], [BL + 22, yb + 58], [BL + 3, yb + 68], [BL + 9, yb + 95], [212, yb + 86], [-10, yb + 82]], 4)}${sp}" fill="${RED}"/>` + tx(16, yb + 35, NAMES[q], 'bm', 21);
});
if (stops !== 2) throw new Error('count 2');
const bar = word('LINE STORAGE', BL + 52, T + 35, 470);
let chisel = ''; for (let i = 0; i < 13; i++) { const x = BL + 580 + rnd() * 130, yy = T + 34 + i * 6.2; chisel += gouge([x, yy], [x + 90 + rnd() * 110, yy + 5 + j(5)], 2 + rnd() * 3); }
const body = `<rect width="${W}" height="${H}" fill="${RING[4]}"/>${rings}
<rect width="${W}" height="76" fill="${K}"/>${tx(20, 51, ['First design: 10 module changes'], 'c', 0)}${tx(1180, 49, ['2 storage decisions, 5 modules each'], 'd', 0, 'end')}
${top}${tx(20, 388, ['Second design:', '2 module changes'], 'c2', 42)}${tx(20, 466, ['Only Line Storage knows', 'how the lines are stored.'], 'd2', 27)}
${stones}
<path d="${poly(BLOCK)}" fill="${K}"/><path d="${light}" fill="${RING[0]}"/><path d="${hair}" fill="${RING[1]}"/><path d="${ear}" fill="${RING[0]}"/>${eye}<path d="${chisel}" fill="${RING[2]}"/>
<path d="${cut([[BL + 34, T + 30], [BL + 540, T + 28], [BL + 544, T + 104], [BL + 32, T + 106]], 5)}" fill="${RED}"/><path d="${bar.d}" fill="${BONE}" fill-rule="evenodd"/>
<path d="${slogan}" fill="${BONE}" fill-rule="evenodd"/>${beams}
${tx(BL + 36, FOOT, ['DIA-502. The program lists every rotation of every line of a text, in alphabetical order.', 'Parnas divides it into modules two ways. Only the two storage decisions are drawn. With two', 'others counted, the totals are 14 and 4. The drawing does not show which module calls', 'which. Counted from D. L. Parnas, Communications of the ACM, December 1972.'], 'n', 20)}`;
await write(process.argv[2], {
  w: W, h: H, id: 'p502d', title: 'DIA-502 · Nobody else has to move', fonts: 'family=Libre+Franklin:wght@600;800',
  desc: 'A linocut poster. At the top, two red beams, the two decisions about how lines are stored, run through five stones, the modules of the first design, cracking all five: ten module changes. Beside them is an empty black place: no module hides how the lines are stored. Below, in the second design, a black foundation stone marked Line Storage rises into a head in profile, chin lifted, in rings of light. The other five modules stand on the stone. The same two beams strike its side and stop, each leaving a crack in it and in nothing else: two module changes. Large cut letters read: Nobody else has to move.',
  style: `text { font-family: "Libre Franklin", "Franklin Gothic Medium", Arial, sans-serif; } .s { font-size: 22px; font-weight: 800; fill: ${K}; } .c { font-size: 37px; font-weight: 800; fill: ${BONE}; } .c2 { font-size: 37px; font-weight: 800; fill: ${K}; } .d { font-size: 22px; font-weight: 600; fill: ${BONE}; } .d2 { font-size: 23px; font-weight: 800; fill: ${K}; } .em { font-size: 24px; font-weight: 800; fill: ${BONE}; } .bm { font-size: 17.5px; font-weight: 800; fill: ${BONE}; } .n { font-size: 16.5px; font-weight: 600; fill: ${BONE}; }`,
  body,
});
