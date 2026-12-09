// GET a Studio API path with the key file as cookie (key never printed). Usage: node qa/core-chat-get.js /api/threads [maxChars]
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http');
const key = fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', 'studio-key-4321'), 'utf8').trim();
http.get('http://127.0.0.1:4321' + process.argv[2], { headers: { Cookie: 'studio_k=' + key } }, (r) => {
  let d = ''; r.on('data', (c) => d += c); r.on('end', () => console.log(r.statusCode, d.slice(0, +process.argv[3] || 3000)));
});
