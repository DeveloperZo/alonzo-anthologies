// Read-only: which forbidden folders (Studio, harness, memory, secrets) does OpenCode's generated permission config deny, per action?
// Usage: node qa/floor-coverage.js     (also does one GET of the live OpenCode /config when STUDIO_OC_PW_FILE is not needed: skipped)
const path = require('path');
const HERE = path.resolve(__dirname, '..'), SERIES = path.resolve(HERE, '..');
const SECRETS = path.resolve(process.env.STUDIO_SECRETS_DIR || path.join(require('os').homedir(), '.studio', 'secrets'));
const floors = { studio: HERE, harness: path.join(SERIES, 'harness'), memory: path.join(SERIES, 'memory'), secrets: SECRETS };
const perm = require('../scripts/opencode-config.js').floorPermission();
const fw = (p) => p.replace(/\\/g, '/');
let gaps = 0;
for (const action of ['read', 'edit']) for (const [n, d] of Object.entries(floors)) {
  const rules = perm[action] || {}; const ok = rules[fw(d) + '/*'] === 'deny';
  if (!ok) gaps++; console.log((ok ? 'deny  ' : 'GAP   ') + action.padEnd(19) + n);
}
console.log(gaps + ' gaps');
