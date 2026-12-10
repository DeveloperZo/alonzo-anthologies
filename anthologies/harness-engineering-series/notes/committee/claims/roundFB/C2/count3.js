const fs = require('fs'), path = require('path');
const B = require('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/factory-belt.js');
console.log('exports', Object.keys(B));
const F = 'F:\\Programming\\williams-home-library\\Factory';
for (const r of ['runs', 'smoke\\root\\runs']) { const ds = fs.readdirSync(path.join(F, r), { withFileTypes: true }).filter((d) => d.isDirectory()); console.log(r, 'dirs', ds.length, 'result.json', ds.filter((d) => fs.existsSync(path.join(F, r, d.name, 'result.json'))).length); }
const cs = B.cards ? B.cards() : [];
const c = {}; for (const x of cs) c[x.outcome] = (c[x.outcome] || 0) + 1;
console.log('cards()', cs.length, c, 'sources', [...new Set(cs.map((x) => x.root))]);
const live = JSON.parse(fs.readFileSync(path.join(__dirname, 'live-belt.json'), 'utf8'));
console.log('belt keys', Object.keys(live));
const lf = JSON.parse(fs.readFileSync(path.join(__dirname, 'live-floor.json'), 'utf8'));
console.log('floor keys', Object.keys(lf));
