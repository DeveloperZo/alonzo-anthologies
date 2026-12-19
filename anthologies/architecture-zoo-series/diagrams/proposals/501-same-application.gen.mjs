// Plate 1: one program as three architects see it. Every line is printed; rust lines are the diff between two versions.
// Usage: node plate1.gen.mjs <before> <after> <lines.json from trace.mjs> <out.svg>
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const [before, after, traced, out] = process.argv.slice(2), prog = JSON.parse(fs.readFileSync(traced, 'utf8'));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'), r = (n) => +n.toFixed(2);
let all = [], changed = 0;
for (const f in prog) {
  const d = spawnSync('git', ['diff', '--no-index', '-U0', path.join(before, f), path.join(after, f)], { encoding: 'utf8' }).stdout, hit = new Set();
  for (const m of d.matchAll(/^@@ -\S+ \+(\d+)(?:,(\d+))? @@/gm)) for (let i = 0; i < +(m[2] ?? 1); i++) hit.add(+m[1] + i);
  // Blank lines are not printed or counted.
  prog[f].forEach((l, i) => { if (l.text.trim()) all.push({ ...l, f, i, hot: hit.has(i + 1) }); });
}
changed = all.filter((l) => l.hot).length;
const W = 2400, M = 110, IN = W - 2 * M, LH = 8.3, FS = 5.55, CW = FS * .6, GAP = 14, PAD = 14;
const colW = (IN - 5 * GAP) / 6; if (99 * CW > colW) throw new Error(`columns too narrow: ${100 * CW} > ${colW}`);
let o = '';
const text = (x, y, s, c, extra = '') => { o += `<text x="${r(x)}" y="${r(y)}" class="${c}"${extra}>${esc(s)}</text>`; };
// One slab holds one part of the program, poured into n columns. Ink is what stays, rust is what has to move.
function slab(lines, x, y, n, ships) {
  const rows = []; let last = ''; for (const l of lines) { if (l.f !== last) { rows.push({ label: l.f }); last = l.f; } rows.push(l); }
  const h = Math.ceil(rows.length / n), w = n * colW + (n - 1) * GAP, H = h * LH + 2 * PAD;
  o += `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(H)}" class="${ships ? 'hot' : 'still'}"/>`;
  rows.forEach((l, k) => { const c = Math.floor(k / h), cx = x + c * (colW + GAP), cy = y + PAD + (k % h) * LH;
    if (l.label) return text(cx + 8, cy + LH * .74, l.label, 'file');
    if (l.hot) o += `<rect x="${r(cx)}" y="${r(cy - .1)}" width="${r(colW)}" height="${LH + .2}" class="${ships ? 'moved' : 'hot'}"/>`;
    const ind = l.text.length - l.text.trimStart().length; text(cx + 8 + ind * CW, cy + LH * .74, l.text.trim(), l.hot ? (ships ? 'code on2' : 'code on') : 'code'); });
  return H;
}
const head = (y, a, b) => { text(M, y, a, 'view'); text(W - M, y, b, 'says', ' text-anchor="end"'); o += `<path d="M${M} ${y + 20}H${W - M}" class="rule"/>`; };
let y = 372;
// The first architect: layers.
head(y, 'Controllers, services, and repositories', 'The change stays inside one layer.'); y += 62;
const layer = (l) => l.f.split('/')[0]; const inLayers = all.filter((l) => l.f.includes('/'));
for (const [k, name] of [['app.mjs', 'Wiring'], ['controllers', 'Controllers'], ['services', 'Services'], ['repositories', 'Repositories']]) { text(M, y, name, 'band'); y += 12; y += slab(all.filter((l) => layer(l) === k), M, y, 6) + 42; }
// The second: commands and queries.
y += 60; head(y, 'Commands and queries', 'The change lands in all of them.'); y += 62;
const use = { command: [], query: [], both: [], shared: [] }; for (const l of all) use[l.use].push(l);
for (const [k, name] of [['command', 'Only commands'], ['both', 'Both'], ['query', 'Only queries'], ['shared', 'Neither: imports, constructors, wiring']]) { text(M, y, name, 'band'); y += 12; y += slab(use[k], M, y, 6) + 42; }
// The third: what can be deployed on its own.
y += 60; head(y, 'What can be deployed independently', `Nothing can. All ${all.length} lines ship together.`); y += 48;
const top = y; const h3 = slab(all, M, y, 6, true); y += h3 + 64;
const H = Math.round(y + 116), files = new Set(all.filter((l) => l.hot).map((l) => l.f)).size;
const by = (f) => all.filter((l) => l.hot && f(l)).length;
if (by((l) => layer(l) === 'services') !== changed || !by((l) => l.use === 'command') || !by((l) => l.use === 'query') || !by((l) => l.use === 'both') || !by((l) => l.use === 'shared')) throw new Error('the headings no longer match the code');
console.log({ lines: all.length, changed, files, H, command: by((l) => l.use === 'command'), query: by((l) => l.use === 'query'), shared: changed - by((l) => l.use === 'command') - by((l) => l.use === 'query') });
const body = o; o = '';
text(M, 118, 'PLATE I', 'run'); text(W - M, 118, 'PART I \u00b7 CHAPTER 1 \u00b7 ARCHITECTURE AS A SYSTEM', 'run', ' text-anchor="end"');
text(W / 2, 216, 'The same application', 'title', ' text-anchor="middle"');
text(W / 2, 276, `One ticket office, printed whole three times. A new refund rule adds or rewrites ${changed} of its ${all.length} lines.`, 'sub', ' text-anchor="middle"');
text(W / 2, H - 82, `DIA-501 \u00b7 The same ${changed} lines change each time. How far the change reaches depends on which architect you ask.`, 'cap', ' text-anchor="middle"');
fs.writeFileSync(out, `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="t d"><title id="t">The same application</title><desc id="d">All ${all.length} lines of a small ticketing program printed three times. Sorted by layer, the ${changed} changed lines fall only in the services. Sorted by commands and queries, they fall in every group. Seen as something to deploy, the program is one piece and every line ships.</desc>
<style>@import url('https://fonts.googleapis.com/css2?family=Great+Vibes&amp;family=IBM+Plex+Mono:wght@400;600&amp;family=Spectral:ital,wght@0,400;0,600;1,400&amp;display=swap');
.bg{fill:#F2EEE3}.still{fill:#2A2A35}.hot{fill:#C9502F}.moved{fill:#F2EEE3}.code{font:400 ${FS}px 'IBM Plex Mono',monospace;fill:#E8E1D2}.on{fill:#FFF8EE;font-weight:600}.on2{fill:#8E3A26;font-weight:600}.file{font:italic 400 7.6px Spectral,serif;fill:#F2EEE3}.run{font:400 19px Spectral,serif;letter-spacing:3px;fill:#6B6873}.title{font:400 104px 'Great Vibes',cursive;fill:#2A2A35}.sub{font:italic 400 29px Spectral,serif;fill:#6B6873}.view{font:600 38px Spectral,serif;fill:#2A2A35}.says{font:italic 400 33px Spectral,serif;fill:#A34530}.band{font:italic 400 24px Spectral,serif;fill:#6B6873}.cap{font:400 25px Spectral,serif;fill:#2A2A35}.rule{stroke:#2A2A35;stroke-width:1;fill:none}.fr{fill:none;stroke:#2A2A35}</style>
<rect width="${W}" height="${H}" class="bg"/><rect x="36" y="36" width="${W - 72}" height="${H - 72}" class="fr" stroke-width="2.4"/><rect x="46" y="46" width="${W - 92}" height="${H - 92}" class="fr" stroke-width=".8"/>${o}${body}</svg>`);
