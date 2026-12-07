// Recording pass-through proxy in front of Ollama. It is a separate process that Studio does not write to:
// it stores the raw bytes Ollama returned, so token counts can be checked against a source Studio did not produce.
// Usage: TAP_FILE=out.jsonl node scripts/ollama-tap.js <listenPort> [upstream=http://127.0.0.1:11434]
const http = require('http'), fs = require('fs');
const port = Number(process.argv[2] || 11500); const up = new URL(process.argv[3] || 'http://127.0.0.1:11434');
const file = process.env.TAP_FILE || 'ollama-tap.jsonl';
http.createServer((req, res) => {
  const reqChunks = []; req.on('data', c => reqChunks.push(c));
  req.on('end', () => {
    const body = Buffer.concat(reqChunks);
    const h = { ...req.headers, host: up.host };
    const u = http.request({ hostname: up.hostname, port: up.port, path: req.url, method: req.method, headers: h }, (r) => {
      res.writeHead(r.statusCode, r.headers); const out = [];
      r.on('data', c => { out.push(c); res.write(c); });
      r.on('end', () => { res.end(); fs.appendFileSync(file, JSON.stringify({ ts: new Date().toISOString(), method: req.method, url: req.url, status: r.statusCode, request: body.toString('utf8').slice(0, 200000), response: Buffer.concat(out).toString('utf8') }) + '\n'); });
    });
    u.on('error', e => { res.writeHead(502); res.end(String(e)); });
    u.end(body);
  });
}).listen(port, '127.0.0.1', () => console.log('ollama-tap on ' + port + ' -> ' + up.href));
