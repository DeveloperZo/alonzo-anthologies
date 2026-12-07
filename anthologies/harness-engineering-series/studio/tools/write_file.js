const fs = require('fs'), pa = require('path'); const { safe } = require('./_safe');
module.exports = { name: 'write_file', description: 'Create or overwrite a text file under the work root. Asks the user for approval first.', approval: 'ask',
  parameters: { type: 'object', properties: { path: { type: 'string' }, content: { type: 'string' } }, required: ['path', 'content'] },
  run: ({ path, content }, c) => {
    const f = safe(c.root, path); const text = String(content);
    const old = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null;
    fs.mkdirSync(pa.dirname(f), { recursive: true }); fs.writeFileSync(f, text);
    return { ok: true, path, bytes: Buffer.byteLength(text), sha256: c.sha(Buffer.from(text)), created: old === null, diff: c.diff(old, text, path) };
  } };
