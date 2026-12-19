// DIA-506. Usage: node PLATE-506-corners.gen.mjs <out.svg>
// The state space of one sale, drawn as itself. Three yes/no facts give eight states, the corners of a cube.
// Axes: s = seat taken (right), p = buyer charged (up), o = ticket written (depth).
// A write moves along an edge. A commit covering two facts crosses a face. Routes come from states.mjs.
import { plate, write, f } from './frame.mjs';
import { orders, stops } from './states.mjs';
const cube = (x, y, S, dx, dy) => ([s, p, o]) => [x + s * S + o * dx, y - p * S - o * dy];
const E = []; for (let a = 0; a < 8; a++) for (let b = 0; b < 3; b++) if (!(a & (1 << b))) { const v = (n) => [n & 1, n >> 1 & 1, n >> 2 & 1]; E.push([v(a), v(a | 1 << b)]); }
const hid = ([s, p, o]) => s === 0 && p === 0 && o === 1;  // the corner behind the solid
const wire = (P) => E.map(([a, b]) => { const [x0, y0] = P(a), [x1, y1] = P(b); return `<line x1="${f(x0)}" y1="${f(y0)}" x2="${f(x1)}" y2="${f(y1)}" class="${hid(a) || hid(b) ? 'back' : 'edge'}"/>`; }).join('');
const leg = (P, a, b, w, r0, r1) => { const [x0, y0] = P(a), [x1, y1] = P(b), n = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / n, uy = (y1 - y0) / n; const hx = x1 - ux * r1, hy = y1 - uy * r1, k = w * 2.3;
  return `<line x1="${f(x0 + ux * r0)}" y1="${f(y0 + uy * r0)}" x2="${f(hx - ux * k)}" y2="${f(hy - uy * k)}" class="halo" style="stroke-width:${w + 5}"/><line x1="${f(x0 + ux * r0)}" y1="${f(y0 + uy * r0)}" x2="${f(hx - ux * k)}" y2="${f(hy - uy * k)}" class="route" style="stroke-width:${w}"/><path d="M ${f(hx)} ${f(hy)} L ${f(hx - ux * k * 1.3 - uy * k * 0.75)} ${f(hy - uy * k * 1.3 + ux * k * 0.75)} L ${f(hx - ux * k * 1.3 + uy * k * 0.75)} ${f(hy - uy * k * 1.3 - ux * k * 0.75)} Z" class="ink"/>`; };
const dot = (P, v, r, c) => { const [x, y] = P(v); return `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" class="${c}"/>`; };
const paid = (v) => v[1] === 1 && !(v[0] && v[2]);
const draw = (P, path, w, r) => { let s = wire(P); for (let i = 1; i < path.length; i++) s += leg(P, path[i - 1], path[i], w, r + 2, r + 2);
  path.forEach((v, i) => { const end = i === 0 || i === path.length - 1; s += dot(P, v, end ? r * 0.72 : r, end ? (i ? 'ink' : 'b') : paid(v) ? 'fa' : 'stop'); }); return s; };
const A = [0, 0, 0], Z = [1, 1, 1];
const S = 128, DX = 32, DY = 62, YB = 338, X = [108, 400, 692];
const P = X.map((x) => cube(x, YB, S, DX, DY));
const routes = [[A, Z], [A, [0, 1, 0], Z], [A, [0, 1, 0], [1, 1, 0], Z]];
let s = routes.map((r, i) => draw(P[i], r, 3.6, 8)).join('');
const heads = [['One commit for all three', 'possible if the money sat in the same database', 0], ['Seat and ticket in one commit', 'charge first, with the money kept elsewhere', 1], ['Three separate writes', 'charge first, with seat and ticket in two stores', 2]];
const HX = [188, 480, 772];
heads.forEach(([a, b, n], i) => { const cx = HX[i]; s += `<text x="${cx}" y="86" text-anchor="middle" class="hd">${a}</text><text x="${cx}" y="${YB + 37}" text-anchor="middle" class="sm">${b}</text><text x="${cx}" y="124" text-anchor="middle" class="huge">${n} <tspan class="nsub">half-finished ${n === 1 ? 'state' : 'states'}</tspan></text>`; });
// axis names on the first cube, stop names where they happen
s += `<text x="${X[0] + S / 2}" y="${YB + 19}" text-anchor="middle" class="it">seat taken</text><text transform="translate(${X[0] - 12} ${YB - S / 2}) rotate(-90)" text-anchor="middle" class="it">buyer charged</text><text transform="translate(${X[0] + S + DX / 2 + 11} ${YB - DY / 2 + 14}) rotate(${f(-Math.atan2(DY, DX) * 180 / Math.PI)})" text-anchor="middle" class="it">ticket written</text>`;
const note = (i, v, dx, dy, t, anc = 'start') => { const [x, y] = P[i](v); return t.map((q, k) => `<text x="${f(x + dx)}" y="${f(y + dy + k * 16)}" text-anchor="${anc}" class="ita nt">${q}</text>`).join(''); };
s += note(1, [0, 1, 0], -14, -12, ['charged,', 'no seat,', 'no ticket'], 'end') + note(2, [0, 1, 0], -14, -12, ['charged,', 'no seat,', 'no ticket'], 'end') + note(2, [1, 1, 0], -9, 22, ['charged,', 'seat taken,', 'no ticket'], 'end');
// six orders, sorted by how often the buyer is already charged at a stop
const s2 = 52, d2x = 19, d2y = 25, yb = 508, NM = { s: 'seat', p: 'charge', o: 'ticket' };
const rows = orders().map((o) => ({ o, st: stops(o) })).map((r) => ({ ...r, n: r.st.filter(paid).length })).sort((a, b) => b.n - a.n || a.o.localeCompare(b.o));
rows.forEach((r, i) => { const cx = 42 + 876 / 6 * (i + 0.5), Q = cube(cx - (s2 + d2x) / 2, yb, s2, d2x, d2y); s += draw(Q, [A, ...r.st, Z], 2, 5.2) + `<text x="${f(cx)}" y="${yb + 20}" text-anchor="middle" class="it">${[...r.o].map((c) => NM[c]).join(', ')}</text>`; });
s += `<line x1="42" y1="392" x2="918" y2="392" class="thin"/><text x="42" y="412" class="sc" style="fill:var(--ink)">THE THREE WRITES IN ALL SIX SEQUENCES</text><circle cx="462" cy="408" r="5" class="fa"/><text x="472" y="412" class="sm">charged, but seat or ticket missing</text><circle cx="676" cy="408" r="5" class="stop"/><text x="686" y="412" class="sm">not charged, but seat or ticket recorded</text>`;
const body = s + `<text x="480" y="553" text-anchor="middle" class="it">A crash can leave the sale in any half-finished state until something finishes it or undoes it.</text>
<text x="480" y="571" text-anchor="middle" class="it">Only the two sequences that charge last never leave a buyer charged without both a seat and a ticket.</text>
<text x="480" y="589" text-anchor="middle" class="sm">The corners show what is true, not what the program knows. After a crash or a timeout it may have to ask the payment company.</text>`;
write(process.argv[2], plate({
  n: 506, roman: 'VI', section: 6, sectionName: 'STRUCTURAL AND INCIDENTAL COMPLEXITY', title: 'The Corners of a Sale',
  caption: 'One sale is three facts. Each extra commit adds a half-finished state, and the sequence decides whether the buyer has already paid.',
  desc: 'A sale is three yes or no facts: seat taken, buyer charged, ticket written. The eight combinations are the corners of a cube. Three large cubes show the way from nothing done to everything done. One commit for all three crosses the middle of the cube with no half-finished state. Charging first and then committing seat and ticket together climbs one edge and crosses one face, with one half-finished state. Three separate writes follow three edges, with two. States where the buyer is charged but has no seat or no ticket are rust. Below, six small cubes show the three separate writes in every sequence. Charge first gives two rust states, charge second gives one, and charge last gives none.',
  style: `.edge { stroke: var(--soft); stroke-width: 0.9; } .back { stroke: var(--soft); stroke-width: 0.8; stroke-dasharray: 3 4; } .route { stroke: var(--ink); stroke-linecap: round; } .halo { stroke: var(--paper); } .stop { fill: var(--soft); stroke: none; } .huge { font-size: 34px; } .hugea { font-size: 34px; } .nsub { font-size: 14px; font-style: italic; } .hd { font-size: 16px; } .nt { font-size: 13.5px; }`,
  body,
}));
