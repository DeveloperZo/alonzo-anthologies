// WCAG 2.x contrast for every text/surface token pair in public/style.css, both themes.
// Usage: node design-passes/contrast.js > design-passes/pass-N/contrast.md
const fs = require('fs'), path = require('path');
const css = fs.readFileSync(path.join(__dirname, '..', 'public', 'style.css'), 'utf8');
const block = (sel) => { const m = css.match(new RegExp(sel.replace(/[[\]()=,]/g, '\\$&') + '\\s*\\{([^}]*)\\}')); const o = {}; for (const [, k, v] of m[1].matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6,8})/g)) o[k] = v; return o; };
const T = { dark: block(':root, [data-theme=dark]'), light: block('[data-theme=light]') };
const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const rgb = (h, under) => { const n = (i) => parseInt(h.slice(i, i + 2), 16); let [r, g, b] = [n(1), n(3), n(5)]; if (h.length === 9 && under) { const a = n(7) / 255, u = rgb(under); [r, g, b] = [r * a + u[0] * (1 - a), g * a + u[1] * (1 - a), b * a + u[2] * (1 - a)]; } return [r, g, b]; };
const L = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const ratio = (fg, bg, under) => { const a = L(rgb(fg, under)), b = L(rgb(bg, under)); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
// [text, surface, use, min] ; surfaces with alpha are composited over --bg
const PAIRS = [['tx', 'bg', 'body text', 4.5], ['tx', 's1', 'list, inspector text', 4.5], ['tx', 's2', 'cards, composer', 4.5], ['tx', 's3', 'selected row, chips', 4.5],
  ['tx2', 'bg', 'secondary text', 4.5], ['tx2', 's1', 'secondary on panels', 4.5], ['tx2', 's2', 'secondary on cards', 4.5], ['tx2', 's3', 'secondary on chips', 4.5],
  ['tx3', 'bg', 'times, hints', 4.5], ['tx3', 's1', 'hints on panels', 4.5], ['tx3', 's2', 'hint on composer', 4.5],
  ['ac', 'bg', 'links, accent text', 4.5], ['ac', 's1', 'active rail label', 4.5], ['acfg', 'ac', 'primary button', 4.5], ['ac', 'acsub', 'running pill', 4.5],
  ['ok', 's2', 'ok text', 4.5], ['ok', 'oksub', 'finished pill', 4.5], ['warn', 'warnsub', 'needs-you pill', 4.5], ['warnfg', 'warn', 'approve button', 4.5], ['bad', 'bg', 'error text', 4.5], ['bad', 'badsub', 'failed pill', 4.5],
  ['addtx', 'addbg', 'diff added', 4.5], ['deltx', 'delbg', 'diff removed', 4.5], ['bd2', 's2', 'input border (non-text)', 3], ['ac', 'bg', 'focus ring (non-text)', 3]];
const rows = []; let fails = 0;
for (const [th, v] of Object.entries(T)) for (const [f, b, use, min] of PAIRS) {
  const under = v.bg; const bg = v[b].length === 9 ? (() => { const c = rgb(v[b], under); return '#' + c.map((x) => Math.round(x).toString(16).padStart(2, '0')).join(''); })() : v[b];
  const r = ratio(v[f], bg); const pass = r >= min; if (!pass) fails++;
  rows.push(`| ${th} | --${f} on --${b} | ${use} | ${r.toFixed(2)} | ${min} | ${pass ? 'pass' : 'FAIL'} |`);
}
console.log(`| theme | pair | use | ratio | needs | result |\n|---|---|---|---|---|---|\n${rows.join('\n')}\n\n${fails} failing pairs of ${rows.length}.`);
process.exitCode = fails ? 1 : 0;
