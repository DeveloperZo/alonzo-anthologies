// DIA-501: one program and one change as three architects see them. The pieces are the requests the program answers.
// Usage: node 501-same-application.gen.mjs <before> <after> <requests.json from requests.mjs> <out.svg>
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const [before, after, traced, out] = process.argv.slice(2), runs = JSON.parse(fs.readFileSync(traced, 'utf8'));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'), r = (n) => +n.toFixed(1), die = (m) => { throw new Error(m); };
// Which functions did the diff edit? Found by walking up from each edited line to the method that holds it.
const edited = new Set(); let editedLayers = new Set();
for (const d of ['controllers', 'services', 'repositories', '.']) for (const f of fs.readdirSync(path.join(after, d)).filter((f) => f.endsWith('.mjs'))) {
  const src = fs.readFileSync(path.join(after, d, f), 'utf8').split('\n');
  for (const m of spawnSync('git', ['diff', '--no-index', '-U0', path.join(before, d, f), path.join(after, d, f)], { encoding: 'utf8' }).stdout.matchAll(/^@@ -\S+ \+(\d+)(?:,(\d+))? @@/gm)) { editedLayers.add(d);
    for (let i = +m[1]; i < +m[1] + +(m[2] ?? 1); i++) { let k = i - 1; while (k >= 0 && !/^  (async )?\w+\(/.test(src[k])) k--; if (k >= 0) edited.add(`${d}/${f.replace('.mjs', '')}.${src[k].match(/^  (?:async )?(\w+)\(/)[1]}`); } } }
const LABEL = { 'create event': 'Create an event', 'list events': 'List events', seats: 'See the seats', hold: 'Hold a seat', buy: 'Buy a ticket', ticket: 'Look up a ticket', 'my tickets': 'My tickets', quote: 'Quote a refund', 'cancel ticket': 'Cancel a ticket', 'cancel event': 'Cancel an event', report: 'Sales report' };
const COMMANDS = ['create event', 'hold', 'buy', 'cancel event', 'cancel ticket'], QUERIES = ['list events', 'seats', 'ticket', 'my tickets', 'report', 'quote'], REC = ['event', 'hold', 'ticket'];
const all = Object.keys(LABEL), req = {};
for (const n of all) { const fns = runs[n].filter((f) => !/releaseExpired|hold\.findAll/.test(f)), uses = (v) => REC.filter((x) => fns.some((f) => f.startsWith(`repositories/${x}.`) && v.test(f.split('.')[1]))); req[n] = { hot: fns.some((f) => edited.has(f)), reads: uses(/^find/), writes: uses(/^(save|delete)/), rule: fns.includes('services/ticket.refundAmount') }; }
const hot = all.filter((n) => req[n].hot);
if (editedLayers.size !== 1 || !editedLayers.has('services')) die('edits outside the services');
if (hot.join() !== 'quote,cancel ticket,cancel event,report') die('changed requests: ' + hot);
if (all.filter((n) => req[n].rule).join() !== 'quote,cancel ticket') die('rule users');
if (QUERIES.some((n) => req[n].writes.length) || COMMANDS.some((n) => !req[n].writes.length)) die('commands write, queries only read');
const wrote = fs.readFileSync(path.join(after, 'services/ticket.mjs'), 'utf8').includes('ticket.refunded =') && fs.readFileSync(path.join(after, 'services/event.mjs'), 'utf8').includes('ticket.refunded =') && fs.readFileSync(path.join(after, 'services/report.mjs'), 'utf8').includes('t.refunded'); if (!wrote) die('refunded amount');
const W = 2400, M = 120, INK = '#2A2A35', RUST = '#B4472C'; let o = '';
const t = (x, y, s, c, a = 'start', e = '') => { o += `<text x="${r(x)}" y="${r(y)}" class="${c}" text-anchor="${a}"${e}>${esc(s)}</text>`; };
const line = (d, w, h, op = 1) => { o += `<path d="${d}" fill="none" stroke="${h ? RUST : INK}" stroke-width="${w}" opacity="${op}" stroke-linecap="butt"/>`; };
// Solid rust carries new data. Dashed rust joins two places that run the same new rule.
const rule = (d) => { o += `<path d="${d}" fill="none" stroke="${RUST}" stroke-width="7" stroke-dasharray="18 11"/>`; };
const dot = (x, y, R, h) => { o += `<circle cx="${r(x)}" cy="${r(y)}" r="${R}" fill="${h ? RUST : INK}"/>`; };
const S = (x0, y0, x1, y1) => `M${r(x0)} ${r(y0)}C${r((x0 + x1) / 2)} ${r(y0)} ${r((x0 + x1) / 2)} ${r(y1)} ${r(x1)} ${r(y1)}`, V = (x0, y0, x1, y1) => `M${r(x0)} ${r(y0)}C${r(x0)} ${r((y0 + y1) / 2)} ${r(x1)} ${r((y0 + y1) / 2)} ${r(x1)} ${r(y1)}`;
const head = (y, a, b) => { t(M, y, a, 'view'); t(W - M, y, b, 'says', 'end'); o += `<path d="M${M} ${y + 24}H${W - M}" stroke="${INK}"/>`; };

// 1. Layers. Every request falls through the same three layers to the records.
let y = 420; head(y, 'Controllers, services, and repositories', 'One layer of three is edited.');
const order = ['create event', 'list events', 'seats', 'hold', 'buy', 'ticket', 'my tickets', 'quote', 'cancel ticket', 'cancel event', 'report'], X0 = 420, X1 = W - M - 70, px = (n) => X0 + order.indexOf(n) * (X1 - X0) / (order.length - 1);
const yN = y + 130, yC = y + 260, yS = y + 430, yR = y + 740;
for (const [yy, n] of [[yC, 'Controllers'], [yS, 'Services'], [yR, 'Repositories']]) t(M, yy + 10, n, 'band');
const rx = { event: px('seats'), hold: px('buy'), ticket: px('quote') + 60 }, users = (x) => order.filter((n) => req[n].reads.includes(x) || req[n].writes.includes(x)), step = (x) => (x === 'hold' ? 64 : 30), half = (x) => users(x).length * step(x) / 2;
for (const n of order) { for (const x of REC) { const u = users(x), k = u.indexOf(n); if (k >= 0) line(V(px(n), yS, rx[x] - half(x) + (k + .5) * step(x), yR - 16), 4, false, .55); } line(`M${r(px(n))} ${yN + 24}V${yS}`, 4, false); }
const two = (n) => LABEL[n].replace(/ (event|seat|seats|ticket|refund|events|tickets|report)$/, '|$1').split('|');
for (const n of order) { two(n).forEach((s, i) => t(px(n), yN - 30 + i * 32, s, req[n].hot ? 'name hot' : 'name', 'middle')); dot(px(n), yC, 10, false); }
rule(`M${r(px('quote'))} ${yS}H${r(px('cancel ticket'))}`); t((px('quote') + px('cancel ticket')) / 2, yS - 22, 'same rule', 'small', 'middle');
for (const n of order) dot(px(n), yS, req[n].hot ? 34 : 14, req[n].hot);
for (const x of REC) { o += `<rect x="${r(rx[x] - half(x))}" y="${yR - 16}" width="${2 * half(x)}" height="26" fill="${INK}"/>`; t(rx[x], yR + 50, { event: 'Events', hold: 'Holds', ticket: 'Tickets' }[x], 'name', 'middle'); }

// 2. Commands write the records, queries read them.
y = yR + 200; const top2 = y; head(y, 'Commands and queries', 'The change passes from writing to reading.');
const L = 560, Rr = W - 560, C = W / 2, BW = 236, y2 = y + 170, ROW = 104, ly = (n) => y2 + (COMMANDS.indexOf(n) + .5) * ROW, ry = (n) => y2 + QUERIES.indexOf(n) * ROW;
t(L, y + 92, 'Commands write', 'band', 'end'); t(C, y + 92, 'Stored records', 'band', 'middle'); t(Rr, y + 92, 'Queries read', 'band');
const ph = 16, wOf = (n, x) => (x === 'ticket' && ['cancel ticket', 'cancel event', 'report'].includes(n) ? 20 : 7), bars = {}; let by = y2 - 40;
for (const x of ['event', 'hold', 'ticket']) { const ls = COMMANDS.filter((n) => req[n].writes.includes(x)), rs = QUERIES.filter((n) => req[n].reads.includes(x)), need = (a) => a.reduce((s, n) => s + wOf(n, x) + ph, ph), h = Math.max(need(ls), need(rs), 84, x === 'ticket' ? 204 : 0); bars[x] = { y: by, h, ls, rs, need }; by += h + 62; }
// Inside the ticket record, the strands that carry the new amount meet at the new fact.
const AT = { buy: 36, 'cancel event': 105, 'cancel ticket': 139, ticket: 24, 'my tickets': 50, report: 122, quote: 186 };
for (const pass of [false, true]) for (const x of REC) { const b = bars[x]; for (const [ns, left] of [[b.ls, true], [b.rs, false]]) { let yy = b.y + (b.h - b.need(ns)) / 2 + ph; for (const n of ns) { const w = wOf(n, x), h = w > 7, m = x === 'ticket' ? b.y + AT[n] : yy + w / 2; yy += w + ph; if (h !== pass) continue; line(left ? S(L + 24, ly(n), C - BW / 2, m) : S(C + BW / 2, m, Rr - 24, ry(n)), w, h, h ? 1 : .55); } } }
for (const x of REC) { const b = bars[x]; o += `<rect x="${C - BW / 2}" y="${r(b.y)}" width="${BW}" height="${r(b.h)}" fill="${INK}"/>`; t(C, b.y + (x === 'ticket' ? 48 : b.h / 2 + 11), { event: 'Events', hold: 'Holds', ticket: 'Tickets' }[x], 'rec', 'middle'); }
{ const b = bars.ticket; o += `<rect x="${C - BW / 2}" y="${r(b.y + 80)}" width="${BW}" height="84" fill="${RUST}"/>`; t(C, b.y + 114, 'new field:', 'fact', 'middle'); t(C, b.y + 146, 'amount refunded', 'fact', 'middle'); }
const yb = Math.max(by, ry('quote') + 60) + 50; rule(`M${L} ${r(ly('cancel ticket') + 30)}C${L} ${r(yb)} ${L + 60} ${r(yb)} ${L + 200} ${r(yb)}H${Rr - 200}C${Rr - 60} ${r(yb)} ${Rr} ${r(yb)} ${Rr} ${r(ry('quote') + 30)}`);
t(C, yb + 84, 'Commands also read, but only their writes are drawn here. Left out of this drawing and the one above: payments,', 'foot', 'middle');
t(C, yb + 122, 'and freeing seats whose hold has run out, which the program does before every request, even a query.', 'foot', 'middle');
t(C, yb - 24, 'both run the same new rule: how much to give back', 'note', 'middle');
for (const [ns, f, left] of [[COMMANDS, ly, true], [QUERIES, ry, false]]) for (const n of ns) { const x = left ? L : Rr; dot(x, f(n), req[n].hot ? 30 : 13, req[n].hot); t(left ? x - 50 : x + 50, f(n) + 10, LABEL[n], req[n].hot ? 'name hot' : 'name', left ? 'end' : 'start'); }

// 3. One deployable unit. The strands that did not change ship with the ones that did.
y = yb + 262; const still = all.length - hot.length; head(y, 'What can be deployed independently', `Nothing can. ${still} unchanged requests ship with the ${hot.length} that changed.`);
const y3 = y + 110, rr = 46, mid = y3 + (all.length - 1) * rr / 2, K = 17, xe = W - M - 360;
order.forEach((n, i) => { const yy = y3 + i * rr, e = mid + (i - (all.length - 1) / 2) * K; t(L - 10, yy + 10, LABEL[n], req[n].hot ? 'name hot' : 'name', 'end'); line(`M${L + 14} ${r(yy)}C${C - 60} ${r(yy)} ${C - 220} ${r(e)} ${C + 100} ${r(e)}H${xe}`, K - 5, req[n].hot); });
{ const h = all.length * K + 22; o += `<rect x="${C + 100}" y="${r(mid - h / 2)}" width="${xe - C - 100 + 14}" height="${r(h)}" fill="none" stroke="${INK}" stroke-width="5"/>`; }
t(xe + 44, mid + 12, 'One release', 'view');
const H = Math.round(y3 + all.length * rr + 170);
const body = o; o = '';
t(M, 118, 'PLATE I', 'run'); t(W - M, 118, 'PART I \u00b7 CHAPTER 1 \u00b7 ARCHITECTURE AS A SYSTEM', 'run', 'end'); t(W / 2, 222, 'The same application', 'title', 'middle');
t(W / 2, 290, `A ticket office answers ${all.length} requests. A new refund rule means editing the code behind ${hot.length} of them.`, 'sub', 'middle');
t(W / 2, H - 86, 'DIA-501 \u00b7 The change stays in one layer, reaches the sales report through the ticket record, and ships with everything else.', 'cap', 'middle');
fs.writeFileSync(out, `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="t d"><title id="t">The same application</title><desc id="d">A ticket office that answers eleven requests, drawn three ways. By layer, a new refund rule edits only the services behind four requests. By commands and queries, the two cancellations write a new refunded amount into the ticket record and the sales report reads it, while one new rule serves both cancelling and quoting. As something to deploy, the seven unchanged requests ship with the four that changed.</desc>
<style>@import url('https://fonts.googleapis.com/css2?family=Great+Vibes&amp;family=Spectral:ital,wght@0,400;0,600;1,400&amp;display=swap');
text{font-family:Spectral,Georgia,serif;fill:${INK}}.run{font-size:20px;letter-spacing:3px;fill:#6B6873}.title{font:400 110px 'Great Vibes',cursive}.sub{font-size:34px;font-style:italic;fill:#5E5B66}.view{font-size:42px;font-weight:600}.says{font-size:38px;font-style:italic;fill:${RUST}}.band{font-size:32px;font-style:italic;fill:#5E5B66}.name{font-size:30px}.hot{fill:${RUST};font-weight:600}.rec{font-size:32px;fill:#F2EEE3}.fact{font-size:24px;fill:#FFF8EE;font-weight:600}.note{font-size:30px;font-style:italic;fill:${RUST}}.small{font-size:25px;font-style:italic;fill:${RUST}}.foot{font-size:27px;font-style:italic;fill:#5E5B66}.cap{font-size:30px}</style>
<rect width="${W}" height="${H}" fill="#F2EEE3"/><rect x="36" y="36" width="${W - 72}" height="${H - 72}" fill="none" stroke="${INK}" stroke-width="2.4"/><rect x="46" y="46" width="${W - 92}" height="${H - 92}" fill="none" stroke="${INK}" stroke-width=".8"/>${body}${o}</svg>`);
console.log({ H, hot, edited: [...edited] });
