// DIA-506C. Tradition: the printer's progressive proof. A sheet goes through the press once per ink, and a progressive
// shows the sheet after each pass. Three writes are three inks, so a half-finished sale is a sheet that came off early.
// Only three inks are used. Text and marks are the overprint of all three.
import { write, f, rng } from './lib.mjs';
import { orders, stops } from './states.mjs';
const W = 1240, H = 1560, rnd = rng(506);
const INK = ['#2B4FA2', '#FF4C78', '#FFD21F'], ID = ['s', 'p', 't'], ALL = '#2B1309';
const bad = (v) => v[1] && !(v[0] && v[2]);
const tone = (x0, y0, x1, y1, p, deg, fn) => {
  const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), R = Math.hypot(x1 - x0, y1 - y0) / 2, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; let d = '';
  for (let u = -R; u < R; u += p) for (let v = -R; v < R; v += p) {
    const x = cx + u * c - v * s, y = cy + u * s + v * c; if (x < x0 || x > x1 || y < y0 || y > y1) continue;
    const r = p * 0.72 * Math.sqrt(Math.max(0, Math.min(1, fn(x, y)))); if (r > 0.5) d += `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0`;
  }
  return d;
};
// a theater seat from the front, artwork in a 400 by 400 field
const back = 'M112 232V96C112 60 146 48 206 48C266 48 300 60 300 96V232Z';
const seat = `<clipPath id="p506c-b"><path d="${back}"/></clipPath><g id="p506c-ink-s"><g clip-path="url(#p506c-b)"><path d="${tone(108, 40, 304, 240, 8, 22, (x, y) => 0.07 + 0.55 * Math.abs((x - 206) / 94) ** 2.2 + Math.max(0, y - 175) / 260)}"/></g>
<path d="${back}M124 232H288V100C288 72 258 61 206 61C154 61 124 72 124 100Z" fill-rule="evenodd"/><path d="M184 74H228V94H184Z"/>
<path d="M108 242H304V258H108ZM112 264H300C308 264 310 272 308 282L302 304C300 310 296 312 290 312H122C116 312 112 310 110 304L104 282C102 272 104 264 112 264Z"/>
<path d="M58 168H102V186H92V360H106V374H54V360H68V186H58ZM310 168H354V186H344V360H358V374H306V360H320V186H310Z"/></g>`;
const KX = 262, KY = 142, R0 = 118;
let mill = ''; for (let i = 0; i < 72; i++) { const a = i * Math.PI / 36; mill += `M${f(KX + Math.cos(a) * 119)} ${f(KY + Math.sin(a) * 119)}L${f(KX + Math.cos(a) * 126)} ${f(KY + Math.sin(a) * 126)}`; }
const coin = `<clipPath id="p506c-c"><circle cx="${KX}" cy="${KY}" r="90"/></clipPath><mask id="p506c-m" maskUnits="userSpaceOnUse" x="120" y="0" width="290" height="290"><rect x="120" y="0" width="290" height="290" fill="#fff"/><g transform="rotate(-11 ${KX} ${KY})"><rect x="${KX - 106}" y="${KY - 40}" width="212" height="80" fill="#000"/></g></mask>
<g id="p506c-ink-p"><g mask="url(#p506c-m)"><path d="M${KX - R0} ${KY}a${R0} ${R0} 0 1 0 ${2 * R0} 0a${R0} ${R0} 0 1 0 ${-2 * R0} 0M${KX - 100} ${KY}a100 100 0 1 1 200 0a100 100 0 1 1 -200 0" fill-rule="evenodd"/><g clip-path="url(#p506c-c)"><path d="${tone(KX - 100, KY - 100, KX + 100, KY + 100, 7.5, 52, (x, y) => 0.22 + 0.6 * Math.abs(y - KY) / 90)}"/></g></g><g transform="rotate(-11 ${KX} ${KY})"><path d="M${KX - 124} ${KY - 34}h248v7h-248ZM${KX - 124} ${KY + 27}h248v7h-248Z"/><text x="${KX}" y="${KY + 21}" text-anchor="middle" style="font-size:60px;font-weight:700;letter-spacing:.05em;fill:inherit">PAID</text></g><path d="${mill}" stroke="${INK[1]}" stroke-width="5" fill="none"/></g>`;
const tk = (x, y, w, h, r) => `M${x} ${y}H${x + w}V${y + h / 2 - r}a${r} ${r} 0 0 0 0 ${2 * r}V${y + h}H${x}V${y + h / 2 + r}a${r} ${r} 0 0 0 0 ${-2 * r}Z`;
let holes = ''; for (let i = 0; i < 8; i++) holes += `M292 ${221 + i * 14}a3 3 0 1 0 6 0a3 3 0 1 0 -6 0`;
let code = ''; for (let i = 0, x = 312; x < 362; i++) { const w = [3, 6, 2, 4, 7, 3, 5][i % 7]; code += `M${x} 236h${w}v74h${-w}Z`; x += w + [4, 3, 5][i % 3]; }
const ticket = `<clipPath id="p506c-k"><path d="M36 236H268V310H36Z"/></clipPath><g id="p506c-ink-t"><g transform="rotate(-17 200 270)"><path d="${tk(14, 214, 372, 118, 17)}M30 230V316H274V230Z${holes}${code}" fill-rule="evenodd"/><g clip-path="url(#p506c-k)"><path d="${tone(20, 220, 284, 326, 8.5, 8, (x) => 0.18 + 0.75 * Math.max(0, x - 34) / 236)}"/></g></g></g>`;
const pass = () => [(rnd() - 0.5) * 7, (rnd() - 0.5) * 7, (rnd() - 0.5) * 1.1]; // each pass lands a little off
const sheet = (v, x, y, k, off = [pass(), pass(), pass()]) => `<g transform="translate(${f(x)} ${f(y)}) scale(${k})">` + [2, 1, 0].filter((i) => v[i]).map((i) => `<use href="#p506c-ink-${ID[i]}" fill="${INK[i]}" class="ink" transform="translate(${f(off[i][0])} ${f(off[i][1])}) rotate(${f(off[i][2])} 200 200)"/>`).join('') + '</g>';
const tx = (x, y, a, c, lh = 24) => a.map((q, i) => `<text x="${f(x)}" y="${f(y + i * lh)}" class="${c}">${q}</text>`).join('');
// the large sheet: seat and charge are laid, the ticket never was, so its register mark is missing too
const K = 2.3, off = [[0, 0, 0], [2.4, -1.6, 0.3], [0, 0, 0]];
const reg = (x, y) => [0, 1].map((i) => `<path d="M${f(x - 15 + off[i][0] * K)} ${f(y + off[i][1] * K)}h30m-15 -15v30m-8 -15a8 8 0 1 0 16 0a8 8 0 1 0 -16 0" stroke="${INK[i]}" class="ink rg"/>`).join('');
const hero = sheet([1, 1, 0], 396, -62, K, [off[0], [-14, 10, 0.3], off[2]]) + reg(476, 64) + reg(476, 790);
const NM = { s: 'seat', p: 'charge', o: 'ticket' };
const cols = orders().map((o) => ({ o, st: stops(o) })).map((r) => ({ ...r, n: r.st.filter(bad).length })).sort((a, b) => b.n - a.n || (a.o < b.o ? -1 : 1));
const XC = [132, 304, 506, 678, 880, 1052], S = 144, Y1 = 944, RH = 218;
let g = '', cr = '', n = 0;
cols.forEach((r, i) => {
  g += tx(XC[i], Y1 - 22, [[...r.o].map((c) => NM[c]).join(', ')], 'or');
  r.st.forEach((v, k) => {
    const y = Y1 + k * RH, b = bad(v); if (b) n++;
    cr += `M${XC[i]} ${y - 3}v-9M${XC[i] + S} ${y - 3}v-9M${XC[i]} ${y + S + 3}v9M${XC[i] + S} ${y + S + 3}v9` + (i % 2 ? `M${XC[i] + S + 3} ${y}h9M${XC[i] + S + 3} ${y + S}h9` : `M${XC[i] - 3} ${y}h-9M${XC[i] - 3} ${y + S}h-9`); g += sheet(v, XC[i] + 4, y + 4, 0.35);
    if (b) g += `<rect x="${XC[i]}" y="${y + S + 17}" width="6" height="32" fill="${INK[1]}"/>`;
    g += tx(XC[i] + (b ? 13 : 0), y + S + 29, [v[1] ? 'charged,' : 'not charged,', v[0] && v[2] ? 'seat and ticket' : v[0] ? 'seat, no ticket' : v[2] ? 'ticket, no seat' : 'no seat, no ticket'], 'st', 17);
  });
});
if (n !== 6) throw new Error('count');
g += ['Charge first', 'Charge second', 'Charge last'].map((t, i) => tx(XC[i * 2], Y1 - 70, [t], 'h3') + tx(XC[i * 2], Y1 - 48, [['Pink on both unfinished sheets', 'Pink on one unfinished sheet', 'No unfinished sheet has pink'][i]], 'st')).join('') + tx(36, Y1 + 66, ['after', 'ink 1'], 'or', 20) + tx(36, Y1 + RH + 66, ['after', 'ink 2'], 'or', 20);
const YP = 1424;
const note = (x, h, t) => tx(x, YP, [h], 'or') + tx(x, YP + 22, t, 'st', 18);
const body = `<rect width="${W}" height="${H}" class="bg"/>${hero}
${tx(38, 100, ['Pulled', 'off the press', 'too early'], 'h', 62)}
${tx(40, 296, ['A ticket sale is three writes,', 'printed here as three inks.', 'This sheet came off before', 'the yellow: the seat is taken', 'and the buyer is charged,', 'but no ticket is written.'], 'p', 27)}
${[['Blue: the seat is taken', 0], ['Pink: the buyer is charged', 1], ['Yellow: the ticket is written', 2]].map(([t, i]) => `<rect x="40" y="${500 + i * 34}" width="24" height="24" fill="${INK[i]}"/>${tx(76, 518 + i * 34, [t], 'p')}`).join('')}
${tx(40, 660, ['A crash can leave the sale in', 'any state below, until something', 'finishes it or undoes it.'], 'p', 27)}
<path d="${cr}" class="crop"/>${g}
${note(40, 'One commit', ['No unfinished sheet. Possible if', 'the money sat in the same', 'database.'])}
${note(304, 'Seat and ticket in one commit', ['One unfinished sheet: pink if the', 'charge goes first, not if it goes last.'])}
${note(590, 'Three commits', ['Two unfinished sheets, as in the', 'rows above. A crash can fall after', 'the first ink or the second.'])}
<rect x="880" y="${YP - 13}" width="6" height="${32}" fill="${INK[1]}"/>${tx(893, YP, ['Charged, but the seat or the ticket is', 'missing. The other sheets are unfinished', 'too: nobody has paid.'], 'st', 18)}
${tx(880, YP + 66, ['The sheets show what is true, not what', 'the program knows: after a crash it may', 'have to ask the payment company.'], 'st', 18)}
${tx(40, 1526, ['DIA-506. Found by listing every order and every state. Card authorization, a step before the charge, is left out.'], 's')}`;
await write(process.argv[2], {
  w: W, h: H, id: 'p506c', title: 'DIA-506 · Pulled off the press too early', fonts: 'family=Familjen+Grotesk:wght@400;500;700',
  desc: 'A three-ink proof. The large sheet shows a blue theater seat overprinted with a round pink stamp reading PAID, and no yellow ticket: the seat is taken, the buyer is charged, the ticket is missing. Below, six columns show every order of the three inks, with the sheet after the first ink and after the second. Charge first shows pink on both unfinished sheets, charge second on one, charge last on none. Pink on an unfinished sheet means the buyer is charged but lacks a seat or a ticket. Notes at the bottom say that one commit leaves no unfinished sheet, two commits leave one and three leave two.',
  style: `.bg { fill: #FDFDFC; } .ink { mix-blend-mode: multiply; } .rg { fill: none; stroke-width: 1.6; } .crop { fill: none; stroke: ${ALL}; stroke-width: 1; } text { font-family: "Familjen Grotesk", "Franklin Gothic Medium", Arial, sans-serif; fill: ${ALL}; } .h { font-size: 66px; font-weight: 700; letter-spacing: -.02em; } .h3 { font-size: 23px; font-weight: 700; } .p { font-size: 20px; font-weight: 500; } .or { font-size: 16px; font-weight: 700; } .st { font-size: 15.5px; font-weight: 500; } .s { font-size: 14.5px; font-weight: 500; }`,
  defs: seat + coin + ticket,
  body,
});
