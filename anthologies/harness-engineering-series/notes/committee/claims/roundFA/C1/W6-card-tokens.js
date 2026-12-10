// Independent recompute of card home tokens from result.json worker tails (own parser, not factory-belt.js).
const fs = require('fs'), path = require('path');
const FAC = 'F:\\Programming\\williams-home-library\\Factory';
const roots = [path.join(FAC, 'runs'), path.join(FAC, 'smoke', 'root', 'runs')];
const k = (s) => { const m = /^([\d.]+)(k?)$/i.exec(s); return Math.round(parseFloat(m[1]) * (m[2] ? 1000 : 1)); };
let tin = 0, tout = 0, atts = 0, withTok = 0, runs = 0;
for (const r of roots) for (const d of fs.readdirSync(r, { withFileTypes: true })) {
  if (!d.isDirectory()) continue;
  let j; try { j = JSON.parse(fs.readFileSync(path.join(r, d.name, 'result.json'), 'utf8')); } catch { continue; }
  runs++;
  for (const [key, v] of Object.entries(j.stages || {})) {
    if (!/^attempt-\d+$/.test(key)) continue; atts++;
    const m = /Tokens: ([\d.]+k?) sent, ([\d.]+k?) received/.exec(String((v.worker || {}).tail || ''));
    if (m) { tin += k(m[1]); tout += k(m[2]); withTok++; }
  }
}
console.log({ runs, attempts: atts, attemptsWithTokens: withTok, tin, tout, total: tin + tout });
const story = 249052 + 125622, batch = 3490736 + 1563779;
console.log({ story, batch, home_total: story + tin + tout + batch });
