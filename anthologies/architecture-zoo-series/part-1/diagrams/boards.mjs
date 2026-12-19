// Draws the four boards of chapter 1. The money figures come from running the program: node boards.mjs <csr> <csr-change-1> <csr-change-1 with the old report> <out folder>
import { write, board, line, curve, arrow, ring, dot, wiped, seed, measure } from './hand.mjs';
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const [before, after, stale, out] = process.argv.slice(2), here = path.dirname(fileURLToPath(import.meta.url));
const run = (a) => JSON.parse(execFileSync(process.execPath, [path.join(here, 'figures.mjs'), a], { encoding: 'utf8' })), m = (c) => (c / 100).toFixed(2);
const A = run(before), B = run(stale), C = run(after);
const want = (ok, t) => { if (!ok) throw new Error('The program no longer matches the board: ' + t); };
want(A.givenBack === A.paid && A.report.refunded === A.paid, 'old rule'); want(B.report.refunded === B.paid && B.givenBack < B.paid, 'stale report'); want(C.report.refunded === C.givenBack, 'fixed report'); want(C.quote.amount === C.givenBack, 'quote');
const W = 1500, at = (n, fn) => { seed(n * 7919 + 13); return fn(); };
const T = (n, ...a) => at(n, () => write(...a));
const tx = 590, ty = 330, tw = 330, th = 330;
const oldRule = () => T(1, 'cancel a ticket = get everything back', 70, 74, { size: 34 });
const ticket = (c = 0) => at(2, () => line([[tx, ty], [tx + tw, ty], [tx + tw, ty + th + c], [tx, ty + th + c], [tx, ty]], { w: 5 })) + at(3, () => line([[tx, ty + 72], [tx + tw, ty + 72]], { w: 2.5, o: .6 })) +
  T(4, "Ana's ticket", tx + tw / 2, ty + 48, { size: 27, at: 'middle' }) + [['price', m(A.paid - A.report.fees)], ['fee', m(A.report.fees)], ['paid', m(A.paid)]].map(([a, b], i) => T(10 + i, a, tx + 28, ty + 122 + i * 50, { size: 25 }) + T(20 + i, b, tx + tw - 28, ty + 122 + i * 50, { size: 25, at: 'right' })).join('') + T(30, 'cancelled', tx + tw / 2, ty + 296, { size: 29, at: 'middle' });
const jobs = (color) => T(40, 'cancel a ticket', 70, 432, { size: 29, color }) + at(41, () => arrow([[348, 421], [460, 410], [572, 424]], { color, w: 4.5 })) + T(42, 'writes', 420, 388, { size: 20, color }) +
  T(43, 'quote a refund', 70, 582, { size: 29, color }) + at(44, () => arrow([[572, 566], [460, 582], [352, 572]], { w: 4 })) + T(45, 'reads it first', 400, 622, { size: 20 });
const report = (color) => T(50, 'sales report', 1120, 378, { size: 31, color }) + at(51, () => line([[1118, 398], [1400, 394]], { w: 4 })) + at(52, () => arrow([[938, 474], [1020, 462], [1096, 470]], { w: 4 })) + T(53, 'reads', 984, 438, { size: 20 });
const formula = () => T(54, 'cancelled? then add', 1120, 450, { size: 24 }) + T(55, 'what they paid', 1120, 490, { size: 24 });
const refunded = (v, color) => T(56, 'refunded', 1120, 560, { size: 27 }) + T(57, m(v), 1290, 560, { size: 31, color });
const rule = () => { const y = 178, x = [110, 380, 1160, 1290]; return at(60, () => line([[x[0], y], [x[3], y]], { color: 'red', w: 5 })) + [x[1], x[2], x[3]].map((q, i) => at(61 + i, () => line([[q, y - 18], [q, y + 18]], { color: 'red', w: 5 }))).join('') +
  T(64, m(5000) + ' back', (x[0] + x[1]) / 2, 146, { size: 32, color: 'red', at: 'middle' }) + T(65, m(C.givenBack) + ' back', (x[1] + x[2]) / 2, 146, { size: 32, color: 'red', at: 'middle' }) + T(66, 'nothing', (x[2] + x[3]) / 2, 146, { size: 25, color: 'red', at: 'middle' }) +
  T(67, '7 days before', x[1], 232, { size: 21, at: 'middle', color: 'red' }) + T(68, '1 day before', x[2], 232, { size: 21, at: 'middle', color: 'red' }) + T(69, 'the event', x[3] + 18, 232, { size: 21, at: 'middle', color: 'red' }); };
const ana = () => at(70, () => line([[1018, 166], [1042, 190]], { w: 6 }) + line([[1042, 166], [1018, 190]], { w: 6 })) + T(71, 'Ana, 2 days before', 1000, 276, { size: 22, at: 'middle' }) + at(72, () => arrow([[1024, 250], [1029, 204]], { w: 3, head: 13 }));
const ask = (n, t, y = 800, o = {}) => T(n, t, W / 2, y, { size: 33, color: 'blue', at: 'middle', ...o });
const cap = (n, t) => T(n, t, W / 2, 874, { size: 17, at: 'middle', o: .75 });
const save = (id, t, desc, body) => { const c = `DIA-${id}. ${t}`; fs.writeFileSync(path.join(out, `DIA-${id}.svg`), board(W, 905, 'b' + id, c, desc, body + cap(99, c))); };

save('501A', 'One cancelled ticket under the old rule.', `Cancelling gives back all ${m(A.paid)} and marks the ticket cancelled. The sales report adds up what cancelled tickets paid and gets ${m(A.paid)}.`,
  oldRule() + ticket() + jobs() + report() + formula() + refunded(A.report.refunded) + at(80, () => curve([[1420, 548], [1432, 566], [1462, 520]], { color: 'green', w: 6 })) + ask(81, `Ana got ${m(A.givenBack)}. The report says ${m(A.report.refunded)}.`, 770));
save('501B', 'The new rule is in. Nobody has touched the report.', `Under the new rule Ana gets ${m(B.givenBack)} back. The report still adds up what cancelled tickets paid and says ${m(B.report.refunded)}.`,
  at(90, () => wiped(oldRule(), 70, 36, 730, 44, .2)) + rule() + ana() + ticket() + jobs('red') + report() + formula() + refunded(B.report.refunded) + at(91, () => ring(1342, 549, 76, 40, { color: 'blue', w: 5 })) + ask(92, `Ana got ${m(B.givenBack)}. Why does the report say ${m(B.report.refunded)}?`, 770));
save('501C', 'The ticket now says what was given back.', `The ticket gains a line, given back ${m(C.givenBack)}. Cancelling a ticket and cancelling an event both write it, and the report adds it up.`,
  rule() + ana() + ticket(62) + T(93, 'given back', tx + 22, ty + 358, { size: 25, color: 'red' }) + T(94, m(C.givenBack), tx + tw - 24, ty + 358, { size: 25, color: 'red', at: 'right' }) + jobs('red') + T(95, 'cancel an event', 70, 712, { size: 29, color: 'red' }) + at(96, () => arrow([[356, 702], [470, 706], [574, 690]], { color: 'red', w: 4.5 })) + T(97, 'writes that line too', 352, 744, { size: 20, color: 'red' }) +
  report('red') + at(98, () => wiped(formula(), 1120, 425, 300, 66, .03)) + T(100, 'add up what', 1120, 450, { size: 24, color: 'red' }) + T(101, 'was given back', 1120, 490, { size: 24, color: 'red' }) + refunded(C.report.refunded, 'red') + ask(102, 'Four red names. Only two of them are about the new rule.', 808));

const req = JSON.parse(fs.readFileSync(path.join(here, 'requests.json'))); want(Object.keys(req).length === 11 || req.length === 11, 'eleven requests');
const dots = (x, y, n, reds, gap = 34) => Array.from({ length: n }, (_, i) => dot(x + i * gap, y, 10.5, reds.includes(i) ? 'red' : 'black')).join('');
const px = [60, 560, 1060], hd = (i, t) => T(110 + i, t, px[i] + 190, 190, { size: 28, at: 'middle' }), ft = (i, t) => T(120 + i, t, px[i] + 190, 690, { size: 25, at: 'middle', color: 'blue' });
save('501D', 'The same change, three ways of looking.', 'Eleven requests, four of them red. By layer, all red is in services. By command and query, two red on each side. By release, all eleven together.',
  T(109, 'One program. Eleven requests. Red is what changed.', W / 2, 70, { size: 34, at: 'middle' }) + T(108, 'quote a refund, cancel a ticket, cancel an event, sales report', W / 2, 122, { size: 23, at: 'middle', color: 'red' }) + hd(0, 'which layer?') + hd(1, 'writes or reads?') + hd(2, 'ships with what?') +
  at(130, () => ['controllers', 'services', 'repositories'].map((t, i) => { const y = 290 + i * 135; return line([[px[0], y - 34], [px[0] + 380, y - 34], [px[0] + 380, y + 34], [px[0], y + 34], [px[0], y - 34]], { w: 4 }) + write(t, px[0] + 4, y - 46, { size: 18 }) + (i < 2 ? dots(px[0] + 20, y, 11, i ? [7, 8, 9, 10] : []) : [['events', 62], ['holds', 190], ['tickets', 318]].map(([t, q]) => write(t, px[0] + q, y + 9, { size: 22, at: 'middle' })).join('')); }).join('')) +
  at(131, () => ring(px[1] + 92, 435, 88, 165, { w: 4 }) + ring(px[1] + 290, 435, 88, 165, { w: 4 }) + write('writes', px[1] + 92, 250, { size: 21, at: 'middle' }) + write('reads', px[1] + 290, 250, { size: 21, at: 'middle' }) + [[92, 5], [290, 6]].map(([x, n]) => Array.from({ length: n }, (_, i) => dot(px[1] + x, 435 - (n - 1) * 23 + i * 46, 10.5, i >= n - 2 ? 'red' : 'black')).join('')).join('')) +
  at(132, () => ring(px[2] + 190, 425, 186, 130, { w: 5 }) + [4, 4, 3].map((n, k) => Array.from({ length: n }, (_, i) => dot(px[2] + 190 - (n - 1) * 32 + i * 64, 365 + k * 60, 10.5, (k === 2 || (k === 1 && i === 3)) ? 'red' : 'black')).join('')).join('')) +
  ft(0, 'one layer of three') + ft(1, 'two and two') + ft(2, 'all eleven, together') + at(134, () => dot(632, 744, 9) + dot(656, 744, 9, 'red') + write('= one request', 678, 752, { size: 20 })) + ask(133, 'Three true answers about one program.', 815));
console.log(JSON.stringify({ A, B, C }));
