const fs = require('fs'); const { safe } = require('./_safe');
module.exports = { name: 'list_dir', description: 'List a directory under the work root.',
  parameters: { type: 'object', properties: { path: { type: 'string' } } },
  run: ({ path }, c) => { const f = safe(c.root, path || '.'); return { ok: true, entries: fs.readdirSync(f, { withFileTypes: true }).map(d => d.name + (d.isDirectory() ? '/' : '')) }; } };
