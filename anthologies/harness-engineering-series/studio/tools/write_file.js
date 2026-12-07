const fs = require('fs'), pa = require('path'); const { safe } = require('./_safe');
module.exports = { name: 'write_file', description: 'Create or overwrite a text file under the work root.',
  parameters: { type: 'object', properties: { path: { type: 'string' }, content: { type: 'string' } }, required: ['path', 'content'] },
  run: ({ path, content }, c) => { const f = safe(c.root, path); fs.mkdirSync(pa.dirname(f), { recursive: true }); fs.writeFileSync(f, String(content)); return { ok: true, path, bytes: Buffer.byteLength(String(content)), sha256: c.sha(Buffer.from(String(content))) }; } };
