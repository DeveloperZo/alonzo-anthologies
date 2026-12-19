// DIA-506A. Tradition: a page of a 17th century ringing book set in two pulls, black then red. Each row is one order of
// the bells, as in Tintinnalogia (1668); here the three bells are three writes. The line through one bell is a later
// ringers' habit. The wear is presswork only: the red pull sits off by one fixed amount, a few sorts print heavy.
import { write, f, rng } from './lib.mjs';
import { stops } from './states.mjs';
import { FELL } from './fell.mjs';
const W = 900, H = 1312, rnd = rng(1668), C = W / 2, L = 92, R = W - 92;
const NM = { p: 'charge', s: 'seat', o: 'ticket' }, NO = { p: 1, s: 2, o: 3 };
const ROWS = ['pso', 'spo', 'sop', 'osp', 'ops', 'pos'], WANT = [2, 1, 0, 0, 1, 2]; // plain hunt on three
const X = [290, 468, 646], Y0 = 500, DY = 75;
const bad = (v) => v[1] && !(v[0] && v[2]);
const dia = (x, y, r, red) => `<path d="M${f(x)} ${f(y - r)}l${r} ${r}l${-r} ${r}l${-r} ${-r}Z" class="${red ? 'f' : 'o'}"/>`;
const it = (x, y, t, c = 'b', a = 'start', len = 0) => `<text x="${f(x)}" y="${f(y)}" text-anchor="${a}" class="${c}"${len ? ` textLength="${len}"` : ''}>${t}</text>`;
const uneven = (t) => [...t].map((c) => (c !== ' ' && rnd() < 0.07 ? `<tspan class="hv">${c}</tspan>` : c)).join('');
// break and justify by word space only; the first two lines may stand beside a tall initial
const adv = (t) => [...t].reduce((s, c) => s + FELL[c], 0) * 0.0195;
const para = (y, text, ind = 0, lh = 25) => {
  const ws = text.split(' '), rows = [[]], left = (i) => L + (i < 2 ? ind : 0), sp = adv(' ');
  for (const w of ws) { const r = rows.at(-1), n = [...r, w]; if (r.length && n.reduce((s, q) => s + adv(q), 0) + (n.length - 1) * sp * 0.85 > R - left(rows.length - 1)) rows.push([w]); else r.push(w); }
  return rows.map((r, i) => { const gap = i === rows.length - 1 ? sp : (R - left(i) - r.reduce((s, q) => s + adv(q), 0)) / (r.length - 1); let x = left(i); return r.map((w) => { const o = it(x, y + i * lh, w, 'b'); x += adv(w) + gap; return o; }).join(''); }).join('');
};
const hair = (y, x0 = L, x1 = R) => `<path d="M${x0} ${y}H${x1}" class="hair"/>`;
let r = ''; const course = [];
let k = it(L, 66, 'DIA-506', 'sm') + it(C, 66, 'The Order of Writes', 'hd', 'middle') + it(R, 66, 'One Ticket Sale', 'sm', 'end') + hair(78)
  + it(C, 148, 'THE SIX CHANGES', 'h', 'middle') + it(C, 192, 'of a Ticket Sale', 'h2', 'middle') + it(C, 226, 'in three writes', 'h3', 'middle') + hair(246, C - 90, C + 90)
  + `<text x="${L - 3}" y="313" class="ini">A</text>`
  + para(284, 'SALE takes a seat, charges the buyer and writes a ticket. These three writes can happen in six orders, set out here as ringers set out the changes on three bells. From each row to the next, one pair trades places. A diamond marks the gap between two writes, where the sale is half finished. A crash can leave it there until something finishes it or undoes it.', 46)
  + it(L, 436, '1 charge, 2 seat, 3 ticket', 'key') + hair(448);
r += it(C + 18, 436, 'Red gap: charged, but the seat or the ticket is missing', 'key2', 'middle') + it(R, 436, 'red gaps', 'key2', 'end');
ROWS.forEach((o, i) => {
  const y = Y0 + i * DY, st = stops(o), n = st.filter(bad).length;
  if (n !== WANT[i]) throw new Error('count');
  k += it(L, y, [...o].map((c) => NO[c]).join(' '), 'i');
  [...o].forEach((c, j) => { const t = it(X[j], y, uneven(NM[c]), 'w', 'middle'); if (c === 'p') { r += t; course.push([X[j], y]); } else k += t; });
  st.forEach((v, j) => { const d = dia((X[j] + X[j + 1]) / 2, y - 11, bad(v) ? 9 : 8, bad(v)); if (bad(v)) r += d; else k += d; });
  const t = it(R, y, ['none', 'one', 'two'][n], 'n', 'end'); if (n) r += t; else k += t;
});
r += `<path d="${course.slice(1).map(([x, y], i) => `M${course[i][0]} ${course[i][1] + 20}L${x} ${y - 36}`).join('')}" class="course"/>`;
k += hair(904) + para(938, 'The red line shows where the charge falls in each order. When it is written last, there are no red gaps. The hollow gaps are unfinished too: a seat, a ticket or both are recorded and nobody has paid.')
  + it(L, 1030, 'Writes in one commit happen together, with no gap between them. Here the charge goes first:', 'bi');
const brace = (x0, x1, y) => { const m = (x0 + x1) / 2; return `<path d="M${x0} ${y}q0 6 10 6H${m - 9}q7 0 9 7q2 -7 9 -7H${x1 - 10}q10 0 10 -6" class="br"/>`; };
const EX = [['One commit for all three. Possible if the money', 'sat in the same database.'], ['Seat and ticket in one commit. The charge is', 'with the payment company.'], ['Three commits, one for each write.', '']];
EX.forEach((e, q) => {
  const y = 1072 + q * 54;
  r += it(132, y, 'charge', 'w2', 'middle'); k += it(226, y, 'seat', 'w2', 'middle') + it(318, y, 'ticket', 'w2', 'middle');
  if (q > 0) r += dia(183, y - 7, 6, 1); if (q > 1) r += dia(268, y - 7, 6, 1);
  if (q < 2) k += brace(q ? 202 : 94, 356, y + 8);
  k += it(396, y, e[0]) + (e[1] ? it(396, y + 21, e[1]) : '');
});
k += hair(1216) + it(L, 1240, 'The rows show what is true, not what the program knows: after a crash it may have to ask the payment company.', 'sm')
  + it(L, 1260, 'Card authorization is left out. Found by listing every order. Rows as in Tintinnalogia, London, 1668.', 'sm');
await write(process.argv[2], {
  w: W, h: H, id: 'p506a', title: 'DIA-506 · The six changes of a ticket sale', fonts: 'family=IM+Fell+English:ital@0;1&family=IM+Fell+Double+Pica:ital@0;1',
  desc: 'A page in red and black seventeenth century type, laid out like the changes of bell ringers. Six rows give every order of three writes: charge, seat, ticket. A thin red line follows the charge from row to row. Between neighbouring writes a diamond marks a half-finished state, red when the buyer is charged but lacks a seat or ticket. Charge first gives two red gaps, charge second gives one, charge last gives none. Below, three examples with the charge first show that writes in one commit have no gap between them: none, one and two gaps.',
  style: `.pap { fill: #F1E9D6; } text { font-family: "IM Fell English", Georgia, serif; } .bk { fill: #1F1B18; color: #1F1B18; } .rd { fill: #B8281B; color: #B8281B; } .h { font: 64px "IM Fell Double Pica", Georgia, serif; letter-spacing: .05em; } .h2 { font: italic 40px "IM Fell Double Pica", Georgia, serif; } .h3 { font-size: 24px; } .hd { font-size: 18px; font-style: italic; } .ini { font: 68px "IM Fell Double Pica", Georgia, serif; } .w { font: 43px "IM Fell Double Pica", Georgia, serif; } .w2 { font: 27px "IM Fell Double Pica", Georgia, serif; } .b { font-size: 19.5px; } .bi { font-size: 19px; font-style: italic; } .b { font-kerning: none; font-variant-ligatures: none; } .key2 { font-size: 17px; font-style: italic; } .key { font-size: 19px; } .n { font-size: 24px; font-style: italic; } .i { font-size: 26px; } .sm { font-size: 15.5px; } .hv { stroke: currentColor; stroke-width: .3px; } .f { fill: #B8281B; } .o { fill: none; stroke: #1F1B18; stroke-width: 1.5; } .hair { stroke: #1F1B18; stroke-width: 1; fill: none; } .br { stroke: #1F1B18; stroke-width: 1.5; fill: none; } .course { stroke: #B8281B; stroke-width: 1.8; fill: none; }`,
  defs: '<filter id="p506a-i" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".35" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale=".9"/></filter>',
  body: `<rect width="${W}" height="${H}" class="pap"/><g class="bk" filter="url(#p506a-i)">${k}</g><g transform="translate(1.3 -1.1)"><g class="rd">${r}</g></g>`,
});
