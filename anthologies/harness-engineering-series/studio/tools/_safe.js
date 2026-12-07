const path = require('path');
module.exports.safe = (root, p) => {
  const f = path.resolve(root, String(p || '.'));
  const r = path.relative(root, f);
  if (r.startsWith('..') || path.isAbsolute(r)) throw new Error('path escapes work root: ' + p);
  return f;
};
