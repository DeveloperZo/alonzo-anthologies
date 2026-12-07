const fs = require('fs'); const { safe } = require('./_safe');
module.exports = { name: 'read_file', description: 'Read a text file under the work root.',
  parameters: { type: 'object', properties: { path: { type: 'string' } }, required: ['path'] },
  run: ({ path }, c) => { const f = safe(c.root, path); const t = fs.readFileSync(f, 'utf8'); return { ok: true, path, bytes: t.length, sha256: c.sha(Buffer.from(t)), content: t.slice(0, 20000) }; } };
