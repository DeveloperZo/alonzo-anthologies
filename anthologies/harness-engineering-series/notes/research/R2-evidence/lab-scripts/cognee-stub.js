// fake Cognee for the lab, port 4498: /health ok; /v1/search waits SEARCH_MS (env) or forever when SEARCH_MS=hang
const http = require('http'); const ms = process.env.SEARCH_MS || '0';
http.createServer((req, res) => {
  let b = ''; req.on('data', c => b += c); req.on('end', () => {
    if (req.url === '/health') return res.end(JSON.stringify({ ok: true, cognee_version: 'stub' }));
    if (req.url === '/v1/search') { if (ms === 'hang') return; return setTimeout(() => res.end(JSON.stringify({ results: [] })), Number(ms)); }
    res.end('{}');
  });
}).listen(4498, '127.0.0.1');
