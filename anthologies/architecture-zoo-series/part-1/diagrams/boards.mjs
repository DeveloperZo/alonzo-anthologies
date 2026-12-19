// Draws the five boards of chapter 1. The money comes from running the program:
// node boards.mjs <csr> <csr-change-1> <csr-change-1 with the old report> <out folder>
import { write, board, line, curve, arrow, ring, dot, wiped, seed } from './hand.mjs';
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const [before, after, stale, out] = process.argv.slice(2), here = path.dirname(fileURLToPath(import.meta.url));
const run = (a) => JSON.parse(execFileSync(process.execPath, [path.join(here, 'figures.mjs'), a], { encoding: 'utf8' })), m = (c) => '$' + c / 100;
const A = run(before), B = run(stale), C = run(after);
const want = (ok, t) => { if (!ok) throw new Error('The program no longer matches the board: ' + t); };
want(A.givenBack === A.paid && A.report.refunded === A.paid, 'old rule'); want(B.report.refunded === B.paid && B.givenBack < B.paid, 'stale report'); want(C.report.refunded === C.givenBack, 'fixed report');
const W = 1500, at = (n, fn) => { seed(n * 7919 + 13); return fn(); }, T = (n, ...a) => at(n, () => write(...a));
const mid = (n, t, x, y, size, color) => T(n, t, x, y, { size, color, at: 'middle' });
const box = (n, x, y, w, h, color, wd = 5) => at(n, () => line([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], { w: wd, color }));
const L = 215, M = 750, R = 1270;
const cancel = (back, color) => box(1, 70, 300, 290, 120, color) + mid(2, 'cancel part', L, 372, 34, color) + mid(3, 'gives Ana', L, 478, 27) + mid(4, m(back), L, 562, 46, color);
const ticket = (extra = '') => box(5, 590, 270, 320, extra ? 350 : 280) + mid(6, "Ana's ticket", M, 326, 30) + at(7, () => line([[592, 348], [908, 348]], { w: 2.5, o: .6 })) + mid(8, 'paid ' + m(A.paid), M, 420, 32) + mid(9, 'cancelled', M, 492, 34) + extra;
const a1 = (color) => at(10, () => arrow([[376, 356], [476, 344], [576, 362]], { color, w: 5 })) + T(11, 'writes on it', 476, 318, { size: 22, at: 'middle', color });
const a2 = () => at(12, () => arrow([[924, 362], [1020, 344], [1106, 358]], { w: 5 })) + T(13, 'looks at it', 1016, 318, { size: 22, at: 'middle' });
const report = (v, color, nc) => box(14, 1125, 300, 290, 120, color) + mid(15, 'report part', R, 372, 34, color) + mid(16, 'says we gave back', R, 478, 27) + mid(17, m(v), R, 562, 46, nc);
const rule = (n, t, color) => T(n, t, 70, 138, { size: 38, color });
const ask = (n, t, y = 740) => T(n, t, W / 2, y, { size: 38, color: 'blue', at: 'middle' });
const save = (id, t, desc, body) => { const c = `DIA-${id}. ${t}`; fs.writeFileSync(path.join(out, `DIA-${id}.svg`), board(W, 880, 'b' + id, c, desc, body + T(99, c, W / 2, 846, { size: 18, at: 'middle', o: .75 }))); };

save('501A', 'Two parts and a ticket.', `The cancel part gives Ana ${m(A.givenBack)} and writes cancelled on her ticket. The report part looks at the ticket and says ${m(A.report.refunded)} was given back.`,
  rule(20, 'rule: cancel and get all your money back') + cancel(A.givenBack) + a1() + ticket() + a2() + report(A.report.refunded) + at(21, () => curve([[1352, 550], [1366, 572], [1402, 514]], { color: 'green', w: 7 })) + ask(22, 'The report is right.'));
save('501B', 'We changed one part. A different part went wrong.', `The cancel part now gives Ana ${m(B.givenBack)}. The report part was not touched and still says ${m(B.report.refunded)}.`,
  at(23, () => wiped(write('rule: cancel and get all your money back', 70, 58, { size: 38 }), 70, 18, 930, 46, .2)) + rule(24, 'new rule: cancel late and get less back', 'red') + cancel(B.givenBack, 'red') + a1('red') + ticket() + a2() + report(B.report.refunded) + at(25, () => ring(R, 543, 84, 44, { color: 'blue', w: 5 })) + ask(26, 'Nobody touched the report. Why is it wrong?'));
save('501C', 'One word, two meanings.', 'Both parts use the word cancelled on the ticket. The cancel part writes it to mean we gave back some, or none. The report part reads it to mean we gave back all of it.',
  box(30, 590, 330, 320, 130) + mid(31, 'cancelled', M, 414, 46) + mid(32, "on Ana's ticket", M, 300, 24) +
  mid(33, 'cancel part', L, 300, 32, 'red') + mid(34, '"we gave back', L, 392, 32, 'red') + mid(35, 'some, or none"', L, 440, 32, 'red') + at(36, () => arrow([[384, 396], [480, 382], [576, 394]], { color: 'red', w: 5 }) + write('writes it', 480, 356, { size: 22, at: 'middle', color: 'red' })) +
  mid(37, 'report part', R, 300, 32) + mid(38, '"we gave back', R, 392, 32) + mid(39, 'all of it"', R, 440, 32) + at(40, () => arrow([[924, 394], [1010, 382], [1104, 396]], { w: 5 }) + write('reads it', 1012, 356, { size: 22, at: 'middle' })) + ask(41, 'Same word. Two meanings. That is the bug.', 640));
save('501D', 'Write the amount down.', `The ticket gets a new line, gave back ${m(C.givenBack)}. The cancel part writes it and the report part reads it, so the report now says ${m(C.report.refunded)}.`,
  rule(24, 'new rule: cancel late and get less back', 'red') + cancel(C.givenBack, 'red') + a1('red') + ticket(mid(42, 'gave back ' + m(C.givenBack), M, 574, 32, 'red')) + a2() + report(C.report.refunded, 'red', 'red') + at(21, () => curve([[1352, 550], [1366, 572], [1402, 514]], { color: 'green', w: 7 })) + ask(43, 'Now nobody has to guess.'));

want(Object.keys(JSON.parse(fs.readFileSync(path.join(here, 'requests.json')))).length === 11, 'eleven jobs');
const px = [60, 560, 1060], c = (i) => px[i] + 190, dots = (x, y, n, red, gap) => Array.from({ length: n }, (_, i) => dot(x + (i - (n - 1) / 2) * gap, y, 11, i >= n - red ? 'red' : 'black')).join('');
save('501E', 'One change, three questions.', 'The shop does eleven jobs and four of them, in red, had to be edited. Asked what kind of work changed, only the deciding. Asked who changes tickets and who only looks, some of both. Asked what has to be updated together, everything.',
  mid(50, 'The shop does 11 jobs. We had to edit 4 of them.', M, 84, 36) +
  mid(51, 'What kind of work', c(0), 170, 26) + mid(52, 'changed?', c(0), 208, 26) + mid(53, 'Who writes, and', c(1), 170, 26) + mid(54, 'who only looks?', c(1), 208, 26) + mid(55, 'What gets', c(2), 170, 26) + mid(56, 'updated together?', c(2), 208, 26) +
  ['talking to people', 'deciding', 'remembering'].map((t, i) => box(57 + i, px[0], 258 + i * 124, 380, 96, i === 1 ? 'red' : undefined, 4) + mid(60 + i, t, c(0), 318 + i * 124, 30, i === 1 ? 'red' : undefined)).join('') +
  box(63, px[1], 258, 380, 158, undefined, 4) + mid(64, 'writes', c(1), 308, 28) + at(65, () => dots(c(1), 366, 5, 2, 52)) + box(66, px[1], 444, 380, 158, undefined, 4) + mid(67, 'only looks', c(1), 494, 28) + at(68, () => dots(c(1), 552, 6, 2, 52)) +
  box(69, px[2], 258, 380, 344, undefined, 4) + mid(70, 'the whole shop', c(2), 320, 28) + at(71, () => dots(c(2), 390, 4, 0, 64) + dots(c(2), 456, 4, 1, 64) + dots(c(2), 522, 3, 3, 64)) +
  mid(72, 'just one kind', c(0), 672, 30, 'blue') + mid(73, 'some of both', c(1), 672, 30, 'blue') + mid(74, 'all of it', c(2), 672, 30, 'blue') + ask(75, 'Small change or big change? Depends what you ask.', 768));
console.log('ok');
