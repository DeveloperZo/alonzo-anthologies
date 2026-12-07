// Tiny API client: node scripts/chatcli.js <port> <bot> "<message>" [approve|reject|always]
// Sends one chat turn through Studio's HTTP API, prints events, answers approval prompts. Used for smoke tests.
const [port, bot, msg, mode = 'once'] = process.argv.slice(2);
const B = `http://127.0.0.1:${port}`;
const studioKey = (port) => { try { return require('fs').readFileSync(require('path').join(process.env.STUDIO_SECRETS_DIR || require('path').join(require('os').homedir(), '.studio', 'secrets'), 'studio-key-' + port), 'utf8').trim(); } catch { return ''; } };
const H = { 'content-type': 'application/json', 'x-studio-key': studioKey(port) };
(async () => {
  const t = await (await fetch(B + '/api/threads', { method: 'POST', headers: H, body: JSON.stringify({ bot }) })).json();
  const r = await fetch(`${B}/api/threads/${t.id}/chat`, { method: 'POST', headers: H, body: JSON.stringify({ message: msg }) });
  const dec = new TextDecoder(); let buf = '', text = '';
  for await (const ch of r.body) {
    buf += dec.decode(ch, { stream: true }); let i;
    while ((i = buf.indexOf('\n\n')) >= 0) {
      const c = buf.slice(0, i); buf = buf.slice(i + 2);
      const ev = (c.match(/^event: (.*)$/m) || [])[1], d = JSON.parse((c.match(/^data: (.*)$/m) || [, '{}'])[1]);
      if (ev === 'delta') text += d.text;
      else if (ev === 'approval_request') { console.log('APPROVAL', d.name, JSON.stringify(d.arguments).slice(0, 120), '->', mode); await fetch(`${B}/api/approvals/${d.id}`, { method: 'POST', headers: H, body: JSON.stringify({ decision: mode }) }); }
      else console.log(ev, JSON.stringify(d).slice(0, 240));
    }
  }
  console.log('REPLY:', text.slice(0, 300)); console.log('thread', t.id);
})();
