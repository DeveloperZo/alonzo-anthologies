// Read-only: which forbidden folders does OpenCode's generated permission config deny, per action?
// Forbidden: Studio, harness, memory, secrets, all of ~/.studio, and every .git folder.
// Usage: node qa/floor-coverage.js
const path = require('path');
const HERE = path.resolve(__dirname, '..'), SERIES = path.resolve(HERE, '..');
const SECRETS = path.resolve(process.env.STUDIO_SECRETS_DIR || path.join(require('os').homedir(), '.studio', 'secrets'));
const floors = { studio: HERE, harness: path.join(SERIES, 'harness'), memory: path.join(SERIES, 'memory'), secrets: SECRETS, 'home .studio': path.join(require('os').homedir(), '.studio') };
const perm = require('../scripts/opencode-config.js').floorPermission();
const fw = (p) => p.replace(/\\/g, '/');
let gaps = 0;
const show = (action, n, ok) => { if (!ok) gaps++; console.log((ok ? 'deny  ' : 'GAP   ') + action.padEnd(19) + n); };
for (const action of ['read', 'edit']) {
  for (const [n, d] of Object.entries(floors)) show(action, n, (perm[action] || {})[fw(d) + '/*'] === 'deny');
  for (const p of ['*/.git/*', '*/.git']) show(action, p, (perm[action] || {})[p] === 'deny');
}
for (const [n, d] of Object.entries({ secrets: SECRETS, 'home .studio': floors['home .studio'] })) show('external_directory', n, (perm.external_directory || {})[fw(d) + '/*'] === 'deny');
console.log(gaps + ' gaps');
