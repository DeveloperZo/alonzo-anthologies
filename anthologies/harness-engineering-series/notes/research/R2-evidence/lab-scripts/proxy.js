// fault proxy 4492 -> OpenCode 4491 (private lab). Control: GET /__ctl?mode=pass|end-events|silent-events|reset-events
const http = require('http');
let mode = 'pass'; const evRes = new Set();
http.createServer((req, res) => {
  if (req.url.startsWith('/__ctl')) {
    const m = new URL(req.url, 'http://x').searchParams.get('mode');
    if (m === 'pass') mode = 'pass';
    if (m === 'end-events') { for (const r of evRes) r.end(); evRes.clear(); }            // graceful close (proper chunk terminator)
    if (m === 'reset-events') { for (const r of evRes) r.destroy(); evRes.clear(); }       // TCP reset
    if (m === 'silent-events') mode = 'silent';                                            // stop forwarding event bytes, keep socket open
    res.end(JSON.stringify({ mode, open: evRes.size })); return;
  }
  const up = http.request({ host: '127.0.0.1', port: 4491, path: req.url, method: req.method, headers: req.headers }, (ur) => {
    res.writeHead(ur.statusCode, ur.headers);
    const isEv = req.url.startsWith('/event');
    if (isEv) evRes.add(res);
    ur.on('data', (c) => { if (isEv && mode === 'silent') return; res.write(c); });
    ur.on('end', () => { evRes.delete(res); res.end(); });
  });
  up.on('error', () => { try { res.destroy(); } catch {} });
  res.on('close', () => up.destroy());
  req.pipe(up);
}).listen(4492, '127.0.0.1');

