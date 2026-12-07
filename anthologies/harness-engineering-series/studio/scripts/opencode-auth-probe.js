// Probes the live OpenCode server (127.0.0.1:4400) the way a hostile web page or a DNS-rebinding page would,
// and the way Studio does. Raw requests/responses go to evidence/opencode-auth-<ts>/probes.json. The secret is never written:
// the authorized probes record only "authorization: Basic <redacted>".
// Usage: node scripts/opencode-auth-probe.js [outDir]
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const STUDIO = path.join(__dirname, '..');
const OUT = path.resolve(process.argv[2] || path.join(STUDIO, 'evidence', 'opencode-auth-' + new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)));
fs.mkdirSync(OUT, { recursive: true });
const PORT = 4400;
const pw = fs.readFileSync(path.join(process.env.STUDIO_SECRETS_DIR || path.join(require('os').homedir(), '.studio', 'secrets'), 'opencode-server-password'), 'utf8').trim();
const good = 'Basic ' + Buffer.from('opencode:' + pw).toString('base64');
const wrong = 'Basic ' + Buffer.from('opencode:not-the-secret').toString('base64');
const req = (name, method, p, headers, body) => new Promise((res) => {
  const r = http.request({ host: '127.0.0.1', port: PORT, method, path: p, headers }, (rs) => { let b = ''; rs.on('data', c => b += c); rs.on('end', () => res({ name, request: { method, path: p, headers: { ...headers, ...(headers.authorization ? { authorization: headers.authorization === good ? 'Basic <redacted: the real secret>' : headers.authorization } : {}) }, body: body || null }, response: { status: rs.statusCode, headers: rs.headers, body: b.slice(0, 400) } })); });
  r.on('error', e => res({ name, error: String(e) })); r.end(body);
});
(async () => {
  const j = { 'content-type': 'application/json' };
  const create = JSON.stringify({ title: 'forged' });
  const shell = JSON.stringify({ agent: 'build', command: 'echo pwned > pwned.txt' });
  const probes = [
    await req('no-secret: create session', 'POST', '/session', { ...j }, create),
    await req('no-secret: run shell in a session', 'POST', '/session/ses_x/shell', { ...j }, shell),
    await req('no-secret: read config', 'GET', '/config', {}),
    await req('no-secret: event stream', 'GET', '/event', {}),
    await req('wrong secret', 'POST', '/session', { ...j, authorization: wrong }, create),
    await req('wrong Host (DNS rebinding), no secret', 'POST', '/session', { ...j, host: 'evil.example:4400' }, create),
    await req('Origin http://evil.example, no secret', 'POST', '/session', { ...j, origin: 'http://evil.example' }, create),
    await req('Origin http://evil.example + wrong Host, no secret', 'GET', '/config', { origin: 'http://evil.example', host: 'evil.example:4400' }),
    await req('Studio credential: health (control)', 'GET', '/global/health', { authorization: good }),
  ];
  // Studio (4321): what an agent's shell can send (no Origin, right Host, no key) is refused on writes and on /mcp
  const SEC = process.env.STUDIO_SECRETS_DIR || path.join(require('os').homedir(), '.studio', 'secrets');
  const skey = fs.readFileSync(path.join(SEC, 'studio-key-4321'), 'utf8').trim(), mtok = fs.readFileSync(path.join(SEC, 'studio-mcp-token'), 'utf8').trim();
  const sreq = (name, method, p, headers, body) => new Promise((res) => {
    const red = { ...headers }; if (red['x-studio-key'] === skey) red['x-studio-key'] = '<redacted: real key>'; if (red.authorization === 'Bearer ' + mtok) red.authorization = 'Bearer <redacted: real MCP token>';
    const r = http.request({ host: '127.0.0.1', port: 4321, method, path: p, headers }, (rs) => { let b = ''; rs.on('data', c => b += c); rs.on('end', () => res({ name, request: { method, path: p, headers: red, body: body || null }, response: { status: rs.statusCode, body: b.slice(0, 200) } })); });
    r.on('error', e => res({ name, error: String(e) })); r.end(body);
  });
  const rpc = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' });
  probes.push(
    await sreq('studio: approve with no key (agent shell)', 'POST', '/api/approvals/abc', { ...j }, '{"decision":"once"}'),
    await sreq('studio: change settings with no key', 'PUT', '/api/settings', { ...j }, '{"alwaysAllow":["builder:bash"]}'),
    await sreq('studio: wrong key', 'POST', '/api/approvals/abc', { ...j, 'x-studio-key': 'deadbeef' }, '{"decision":"once"}'),
    await sreq('studio: /mcp with no token', 'POST', '/mcp/builder', { ...j }, rpc),
    await sreq('studio: /mcp with the Studio key instead of the MCP token', 'POST', '/mcp/builder', { ...j, authorization: 'Bearer ' + skey }, rpc),
    await sreq('studio: page with no cookie', 'GET', '/', {}),
    await sreq('studio: login with wrong key', 'GET', '/login?k=deadbeef', {}),
    await sreq('studio control: approve with the real key (passes auth; 404 = no such approval)', 'POST', '/api/approvals/abc', { ...j, 'x-studio-key': skey }, '{"decision":"once"}'),
    await sreq('studio control: /mcp with the real MCP token', 'POST', '/mcp/builder', { ...j, authorization: 'Bearer ' + mtok }, rpc),
  );
  // final guard: no secret value or its Basic-auth form may reach the evidence file
  let outJson = JSON.stringify(probes, null, 2);
  for (const [v, label] of [[pw, 'opencode password'], [good.slice(6), 'opencode basic auth'], [skey, 'studio key'], [mtok, 'mcp token']]) outJson = outJson.split(v).join(`<redacted: ${label}>`);
  fs.writeFileSync(path.join(OUT, 'probes.json'), outJson);
  for (const p of probes) console.log(`${p.response ? p.response.status : 'ERR'}  ${p.name}`);
  console.log('-> ' + path.join(OUT, 'probes.json'));
})();
