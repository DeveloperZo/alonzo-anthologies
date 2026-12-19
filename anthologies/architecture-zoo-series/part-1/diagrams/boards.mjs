// Draws the boards of Part I. Money and file counts come from the programs, which are read from one folder:
// node boards.mjs <programs> <out folder>    <programs> holds csr, csr-change-1, old-report, disk, six-copies, one-copy
import { write, board, line, curve, arrow, ring, dot, wiped, seed } from './hand.mjs';
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const [progs, out] = process.argv.slice(2), P = (n) => path.join(progs, n), before = P('csr'), after = P('csr-change-1'), stale = P('old-report'), here = path.dirname(fileURLToPath(import.meta.url));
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
  mid(37, 'report part', R, 300, 32) + mid(38, '"we gave back', R, 392, 32) + mid(39, 'all of it"', R, 440, 32) + at(40, () => arrow([[924, 394], [1010, 382], [1104, 396]], { w: 5 }) + write('reads it', 1012, 356, { size: 22, at: 'middle' })) + ask(41, 'Same word. Two meanings. That is the mistake.', 640));
save('501D', 'Write the amount down.', `The ticket gets a new line, gave back ${m(C.givenBack)}. The cancel part writes it and the report part reads it, so the report now says ${m(C.report.refunded)}.`,
  rule(24, 'new rule: cancel late and get less back', 'red') + cancel(C.givenBack, 'red') + a1('red') + ticket(mid(42, 'gave back ' + m(C.givenBack), M, 574, 32, 'red')) + a2() + report(C.report.refunded, 'red', 'red') + at(21, () => curve([[1352, 550], [1366, 572], [1402, 514]], { color: 'green', w: 7 })) + ask(43, 'Now nobody has to guess.'));


// Which files differ between two versions, by layer.
const files = (dir) => ['controllers', 'services', 'repositories'].flatMap((l) => fs.readdirSync(path.join(dir, l)).map((f) => l + '/' + f));
const changed = (a, b) => files(b).filter((f) => !fs.existsSync(path.join(a, f)) || fs.readFileSync(path.join(a, f), 'utf8').replace(/\r/g, '') !== fs.readFileSync(path.join(b, f), 'utf8').replace(/\r/g, ''));
const rule1 = changed(before, after), disk = changed(after, P('disk')), late = changed(after, P('six-copies'));
want(rule1.join() === 'services/event.mjs,services/report.mjs,services/ticket.mjs', 'refund rule files'); want(disk.join() === 'repositories/event.mjs,repositories/hold.mjs,repositories/ticket.mjs', 'storage files');
want(late.join() === 'services/hold.mjs,services/ticket.mjs,repositories/event.mjs', 'late sale files');
const copies = files(after).map((f) => (fs.readFileSync(path.join(after, f), 'utf8').match(/new Date\(event\.startsAt\) <=/g) || []).length).reduce((a, b) => a + b, 0); want(copies === 6, 'six copies');
const LATE = (n) => JSON.parse(execFileSync(process.execPath, [path.join(here, 'late.mjs'), P(n)], { encoding: 'utf8' })); const l1 = LATE('six-copies'), l2 = LATE('one-copy');
const RS = JSON.parse(execFileSync(process.execPath, [path.join(here, 'restart.mjs'), P('disk')], { encoding: 'utf8' })); want(RS.found === 200 && RS.refunded === 2500, 'a ticket survives a restart');
want(l1.buy === 201 && l1.callOff === 409 && l2.buy === 201 && l2.callOff === 200 && l2.refunded > 0, 'late sales');

const sq = (x, y, w, h, red) => (red ? `<path d="M${x + 5} ${y + h * .32}L${x + w - 5} ${y + h * .28}M${x + 5} ${y + h * .72}L${x + w - 5} ${y + h * .7}" stroke="#C8281E" stroke-width="${h * .44}" stroke-linecap="butt" opacity=".8"/>` : '') + line([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], { w: 4, color: red ? 'red' : undefined });
const stack = (n, x, title, hit) => mid(n, title, x + 290, 178, 34, 'red') + [['controllers', 'talks to people'], ['services', 'decides'], ['repositories', 'remembers']].map(([l, t], i) => { const y = 226 + i * 136, fl = files(after).filter((f) => f.startsWith(l)); return T(n + 1 + i, t, x, y + 54, { size: 25 }) + at(n + 5 + i, () => fl.map((f, k) => sq(x + 262 + k * 66, y, 50, 78, hit.includes(f))).join('')); }).join('');
save('504', 'Same program, same three kinds of code, two changes.', 'Each box is one file. The refund rule changed three of the five files that decide. Moving the records to disk changed all three files that remember, and no others.',
  mid(100, 'each box is one file', M, 92, 26) + stack(110, 60, 'new refund rule', rule1) + stack(130, 830, 'records moved to disk', disk) + at(140, () => line([[750, 170], [748, 620]], { w: 3, o: .45 })) + ask(141, 'The shop was built ready for one of these.', 742));

const P1 = [[0], [0, 1, 2, 3, 4], [0, 1, 2, 3, 4], [1, 2, 3]], P2 = [[1], [0], [0], [2]]; // Parnas 1972, "Changeability"; see EVIDENCE.md
save('502', 'Two ways to split one program. After D. L. Parnas, 1972.', 'Four changes to two designs of one program. In the first design they touch one, five, five and three of five pieces. In the second, each touches one of six.',
  mid(150, 'split by steps: 5 pieces', 745, 96, 30) + mid(151, 'split by secrets: 6 pieces', 1200, 96, 30) + [['how text', 'is read in'], ['how lines', 'are stored'], ['how letters', 'are packed'], ['how the list', 'is kept']].map(([a, b], i) => { const y = 148 + i * 130; return T(152 + i * 2, a, 130, y + 34, { size: 28 }) + T(153 + i * 2, b, 130, y + 72, { size: 28 }) + at(170 + i, () => [0, 1, 2, 3, 4].map((k) => sq(580 + k * 68, y, 52, 78, P1[i].includes(k))).join('') + [0, 1, 2, 3, 4, 5].map((k) => sq(1000 + k * 68, y, 52, 78, P2[i].includes(k))).join('')); }).join('') + ask(180, 'Same four changes. Red pieces have to change.', 756));

save('505', 'One line, two rules.', 'Six places ask whether the concert has started. Three of them decide when selling stops. The other three decide when backing out stops.',
  box(190, 560, 120, 380, 110) + mid(191, 'has it started?', M, 188, 36) +
  mid(192, 'when do we stop selling?', 330, 330, 32, 'red') + mid(193, 'when is it too late to back out?', 1150, 330, 32) + at(194, () => arrow([[640, 244], [500, 262], [384, 290]], { color: 'red', w: 5 }) + arrow([[860, 244], [1000, 262], [1110, 290]], { w: 5 })) +
  [['show the concert list', 'hold a seat', 'buy a ticket'], ['quote a refund', 'cancel a ticket', 'call off the concert']].map((g, k) => g.map((t, i) => mid(195 + k * 3 + i, t, k ? 1150 : 330, 420 + i * 72, 29, k ? undefined : 'red')).join('')).join('') + mid(203, 'red = the owner wanted this changed', M, 640, 25, 'red') + ask(202, 'Same line six times. Two different rules.', 742));

save('503', 'Knight Capital, August 1, 2012. From the SEC order.', 'A switch is on for eight computers. On seven it starts the new feature. On the eighth, which missed the update, it starts an old one that no longer knew when to stop.',
  box(210, 600, 70, 300, 96) + mid(211, 'switch: ON', M, 132, 38) + at(212, () => Array.from({ length: 8 }, (_, i) => { const x = 110 + i * 168 + (i === 7 ? 48 : 0); return arrow([[M + (i - 3.5) * 32, 176], [x + 50, 296]], { w: 4, color: i === 7 ? 'red' : undefined, head: 15 }) + line([[x - 10, 308], [x + 110, 308], [x + 110, 412], [x - 10, 412], [x - 10, 308]], { w: i === 7 ? 6 : 4, color: i === 7 ? 'red' : undefined }) + write(i === 7 ? 'old' : 'new', x + 50, 372, { size: 28, at: 'middle', color: i === 7 ? 'red' : undefined }); }).join('')) +
  at(213, () => curve([[102, 440], [122, 462], [600, 464], [662, 482], [724, 464], [1200, 462], [1222, 440]], { w: 3.5 })) + mid(214, 'on = start the new feature', 662, 534, 30) + mid(215, 'on = start', 1384, 478, 27, 'red') + mid(216, 'the old one', 1384, 518, 27, 'red') + mid(217, '(never stops)', 1384, 560, 24, 'red') + ask(218, 'Same switch. Two meanings. $460 million.', 700));

save('506', 'What builds up.', 'A bathtub. The tap adds one more part that relies on the word cancelled. The drain, where parts stop relying on it, barely runs. The level is what a change has to deal with.',
  at(220, () => curve([[480, 280], [486, 470], [540, 554], [750, 572], [960, 554], [1014, 470], [1020, 280]], { w: 7 }) + line([[440, 278], [494, 278]], { w: 7 }) + line([[1006, 278], [1060, 276]], { w: 7 })) + at(221, () => [350, 390, 430, 470, 510].map((y, i) => curve([[500 + i * 9, y], [620, y - 8], [750, y + 6], [880, y - 6], [1000 - i * 9, y]], { color: 'blue', w: 4, o: .55 })).join('')) +
  at(222, () => line([[560, 70], [560, 140], [640, 140], [640, 186]], { w: 8 }) + [212, 238, 264, 292].map((y) => line([[640, y], [640, y + 12]], { color: 'blue', w: 6 })).join('')) + T(223, 'in: one more part reads the word', 690, 130, { size: 29 }) + T(224, 'easy, happens all the time', 690, 174, { size: 23, o: .8 }) +
  at(225, () => line([[740, 580], [740, 626]], { w: 8 }) + line([[740, 640], [740, 648]], { color: 'blue', w: 6 })) + T(226, 'out: a part stops reading it', 790, 622, { size: 29 }) + T(227, 'rare', 790, 662, { size: 23, o: .8 }) + T(228, 'everything that', 90, 400, { size: 28 }) + T(229, 'relies on', 90, 442, { size: 28 }) + T(230, '"cancelled"', 90, 484, { size: 28 }) + at(231, () => arrow([[340, 436], [400, 430], [466, 434]], { w: 4 })) + ask(232, 'The higher the water, the costlier the change.', 786));

console.log('ok');
