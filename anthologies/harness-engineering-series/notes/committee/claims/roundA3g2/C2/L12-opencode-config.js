// GET-only: what OpenCode (4400) is configured with, with every secret value masked.
const fs = require('fs'), os = require('os'), path = require('path');
const pw = fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', 'opencode-server-password'), 'utf8').trim();
const h = { authorization: 'Basic ' + Buffer.from('opencode:' + pw).toString('base64') };
const mask = (o) => JSON.parse(JSON.stringify(o, (k, v) => (/key|token|password|authorization|secret/i.test(k) && typeof v === 'string' && v ? '<masked>' : v)));
(async () => {
  console.log('now', new Date().toISOString());
  for (const p of ['/global/health', '/config', '/config/providers']) {
    const r = await fetch('http://127.0.0.1:4400' + p, { headers: h }); const j = await r.json().catch(() => null);
    if (p === '/config') { const c = mask(j); console.log(p, r.status, JSON.stringify({ model: c.model, small_model: c.small_model, enabled_providers: c.enabled_providers, disabled_providers: c.disabled_providers, providers: Object.fromEntries(Object.entries(c.provider || {}).map(([k, v]) => [k, (v.options || {}).baseURL])) , agent: c.agent, mcp: Object.keys(c.mcp || {}).filter((x) => /habanero/.test(x)) })); }
    else if (p === '/config/providers') { console.log(p, r.status, JSON.stringify({ providers: (j.providers || []).map((x) => ({ id: x.id, baseURL: (x.options || {}).baseURL, models: Object.keys(x.models || {}) })), default: j.default })); }
    else console.log(p, r.status, JSON.stringify(j));
  }
})().catch((e) => console.log('ERR', e.message));
