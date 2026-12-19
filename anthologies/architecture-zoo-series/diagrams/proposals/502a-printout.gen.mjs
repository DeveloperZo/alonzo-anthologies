// DIA-502A. Tradition: line-printer output on green-bar fanfold, about 1972. Ten characters and six lines to the
// inch, 132 columns, sprocket holes every half inch, three-line bars printed the same on every form.
// The listing is made by running a KWIC index over Parnas's own comparison. The characters are drawn, not a font.
import { write, f, rng } from './lib.mjs';
import { G } from './glyphs.mjs';
import { kwic } from './kwic.mjs';
import { DEC, STORAGE, M1, M2, R1, R2 } from './parnas.mjs';
const LP = 17, CW = 10.2, W = 1518, X0 = (W - 132 * CW) / 2, SHEET = LP * 48, H = SHEET * 2, rnd = rng(1972);
// hammers: each print position has its own height and strength, all the way down the paper
const ham = Array.from({ length: 132 }, (_, c) => ({ dy: (rnd() - 0.5) * 1.7, k: 0.9 + 0.1 * Math.sin(c / 19) - rnd() * 0.07 }));
ham[12].k = 0.62; ham[47].k = 0.7; ham[101].k = 0.66; ham[47].dy = 1.5;
const cols = Array.from({ length: 132 }, () => ''), used = new Set(), code = (c) => 'p502a-' + c.codePointAt(0);
const print = (col, y, text) => [...text].forEach((c, i) => {
  if (c === ' ') return;
  if (!G[c] || col + i > 131) throw new Error(`cannot print ${c} in: ${text}`);
  used.add(c); cols[col + i] += `<use href="#${code(c)}" x="${f(X0 + (col + i) * CW + 1.6)}" y="${f(y + ham[col + i].dy + (rnd() - 0.5) * 0.5)}"/>`;
});
const BIG = { 1: ['..1..', '.11..', '..1..', '..1..', '..1..', '..1..', '11111'], 4: ['4...4', '4...4', '4...4', '44444', '....4', '....4', '....4'] };
const banner = (n, col, y) => [...String(n)].forEach((d, k) => BIG[d].forEach((row, r) => { for (let z = 0; z < 2; z++) [...row].forEach((c, q) => { if (c !== '.') print(col + k * 18 + q * 3, y + (r * 2 + z) * LP, d.repeat(3)); }); }));
let red = '', bars = '', holes = '';
const tick = (x, y) => { const b = rnd() * 3; red += `<path d="M ${f(x + rnd() * 7 - 5)} ${f(y - 6 - b)} q ${f(1.5 + rnd() * 2)} 3 ${f(3.5 + rnd())} ${f(6 + b)} q ${f(2 + rnd() * 4)} ${f(-7 - rnd() * 3)} ${f(10 + rnd() * 7)} ${f(-11 - rnd() * 4)}" stroke-width="${f(2 + rnd() * 1.2)}"/>`; };
const under = (c0, c1, y) => { red += `<path d="M ${f(X0 + c0 * CW)} ${f(y + 5)} q ${f((c1 - c0) * CW / 2)} 5 ${f((c1 - c0) * CW)} -2" stroke-width="2.6"/>`; };
const job = (top, page, name, mods, reach, n) => {
  const row = (k) => top + 12 + k * LP;
  print(4, row(1), 'KWIC INDEX OF MODULE CHANGES'); print(42, row(1), 'COUNTED FROM D. L. PARNAS, COMMUNICATIONS OF THE ACM, DECEMBER 1972'); print(120, row(1), `PAGE ${page}`);
  print(4, row(4), name);
  print(14, row(7), 'IF THIS DECISION CHANGES'); print(42, row(7), 'THIS MODULE MUST CHANGE');
  const lines = reach.flatMap((ms, d) => ms.map((m) => [DEC[d], mods[m]])), out = kwic(lines, mods);
  if (out.length !== n) throw new Error('count');
  out.forEach((o, i) => { const l = lines[o.line]; print(38 - l[0].length, row(9 + i), l[0]); print(42, row(9 + i), o.key); if (STORAGE.includes(DEC.indexOf(l[0]))) tick(X0 + 2.5 * CW, row(9 + i)); });
  print(42, row(10 + n), `${n} MODULE CHANGES`);
  banner(n, n > 9 ? 88 : 106, row(9));
  return row;
};
const a = job(0, 1, 'FIRST DESIGN. ONE MODULE FOR EACH STEP OF THE WORK.', M1, R1, 14);
print(4, a(28), 'TWO DECISIONS ARE ABOUT HOW THE LINES ARE STORED. THEY CAUSE 10 OF THE 14.'); under(65, 77, a(28));
print(4, a(32), 'THE PROGRAM MAKES A KWIC INDEX, WHICH LISTS EVERY ROTATION OF EVERY LINE OF A TEXT IN ALPHABETICAL ORDER.');
print(4, a(33), 'A ROTATION IS CALLED A CIRCULAR SHIFT. BOTH PAGES DESCRIBE THE SAME PROGRAM, DIVIDED INTO MODULES IN TWO WAYS.');
print(4, a(36), 'NOT COUNTED. SORTING THE LIST ONCE, UP FRONT. PARNAS CALLS CHANGING THAT DIFFICULT IN THIS DESIGN');
print(4, a(37), 'AND DOES NOT SAY HOW MANY MODULES IT TOUCHES.');
const b = job(SHEET, 2, 'SECOND DESIGN. EACH MODULE HIDES A DECISION.', M2, R2, 4);
print(4, b(18), 'THE SAME TWO DECISIONS CAUSE 2 OF THE 4.'); under(33, 43, b(18));
print(4, b(28), 'NOT COUNTED. SORTING THE LIST ONCE, UP FRONT. IN THIS DESIGN ONLY THE ALPHABETIZER CHANGES.');
print(4, b(30), 'NOT HIDDEN. THE ORDER OF THE SHIFTS, WHICH OTHER MODULES CAN RELY ON. PARNAS CALLS THAT A DESIGN ERROR.');
print(4, b(44), 'DIA-502  WHO HAS TO KNOW');
for (let y = 0; y < H; y += 6 * LP) bars += `<rect x="54" y="${y}" width="${W - 108}" height="${3 * LP}" class="bar"/>`;
for (let y = 25.5; y < H; y += 51) holes += `<circle cx="26" cy="${y}" r="8"/><circle cx="${W - 26}" cy="${y}" r="8"/>`;
await write(process.argv[2], {
  w: W, h: H, id: 'p502a', title: 'DIA-502 · Who Has to Know, as a line-printer listing',
  desc: 'Two pages of green-bar line-printer paper, counted from Parnas 1972. Page 1 lists every module that must change in the first of two designs when one of four decisions changes: fourteen lines, with a large printed 14. Page 2 lists the same four decisions for the second design: four lines, with a large printed 4, and most of the page blank. Red pencil ticks mark the lines caused by the two decisions about how text lines are stored: ten on page 1 and two on page 2.',
  style: `.pap { fill: #FBFBF9; } .bar { fill: #D5E8D4; } .hole { fill: #3E3E3E; } .perf { fill: none; stroke: #B4B8B2; stroke-width: 1; stroke-dasharray: 2 4; } .fold { fill: none; stroke: #8C908A; stroke-width: 1.4; stroke-dasharray: 9 5; } .ink { fill: none; stroke: #25252C; stroke-width: 1.55; stroke-linecap: round; stroke-linejoin: round; } .red { fill: none; stroke: #C8281E; stroke-linecap: round; stroke-linejoin: round; opacity: .9; }`,
  defs: [...used].map((c) => `<path id="${code(c)}" d="${G[c]}" transform="scale(1.14 1.2)"/>`).join('') + '<filter id="p502a-r" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="2" seed="9" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.4"/></filter>',
  body: `<rect width="${W}" height="${H}" class="pap"/>${bars}<path d="M 52 0 V ${H} M ${W - 52} 0 V ${H}" class="perf"/><path d="M 0 ${SHEET} H ${W}" class="fold"/><g class="hole">${holes}</g><g class="ink">${cols.map((c, i) => c && `<g opacity="${f(ham[i].k)}">${c}</g>`).join('')}</g><g class="red" filter="url(#p502a-r)">${red}</g>`,
});
