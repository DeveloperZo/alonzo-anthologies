const net = require('net');
const fs = require('fs');
const PORT = Number(process.argv[2]);
const KEY = process.argv[3] || ''; // lab key only
const raw = (req) => new Promise((res) => {
  const s = net.connect(PORT, '127.0.0.1'); let d = '';
  s.on('connect', () => s.write(req)); s.on('data', (c) => d += c); s.on('error', (e) => res('ERR ' + e.code)); s.on('close', () => res(d.split('\r\n')[0] || 'EMPTY'));
  setTimeout(() => { s.destroy(); }, 3000);
});
const paths = ['/api/bots/%E0%A4%A', '/api/bots/%', '/api/bots/%E0', '/api/bots/%ZZ', '/api/bots/%C0%AF', '/api/bots/%FF', '/api/bots/' + '%E0%A4%A'.repeat(2000),
  '/api/bots?x=%E0%A4%A', '/api/bots?x=%', '/api/file?path=%E0%A4%A', '/api/file/%E0%A4%A', '/api/threads/%E0%A4%A', '/api/threads?q=%ZZ', '/api/factory/status%E0%A4%A', '/api/factory/card?id=%E0%A4%A',
  '/api/viewport/factory/status%', '/api/viewport/%E0%A4%A', '/%E0%A4%A', '/static/%E0%A4%A', '/public/%FF', '/%'];
(async () => {
  const out = [];
  for (const withKey of [false, true]) {
    if (withKey && !KEY) continue;
    for (const p of paths) {
      const h = `GET ${p} HTTP/1.1\r\nHost: 127.0.0.1:${PORT}\r\n${withKey ? 'Cookie: studio_k=' + KEY + '\r\n' : ''}Connection: close\r\n\r\n`;
      const r = await raw(h);
      const h2 = await raw(`GET /api/health HTTP/1.1\r\nHost: 127.0.0.1:${PORT}\r\nConnection: close\r\n\r\n`);
      out.push(`${withKey ? 'KEY ' : 'NOKEY'} ${p.length > 60 ? p.slice(0, 30) + '...(len ' + p.length + ')' : p} -> ${r} | health after: ${h2}`);
    }
  }
  console.log(out.join('\n'));
})();
