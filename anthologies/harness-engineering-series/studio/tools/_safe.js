const fs = require('fs'), path = require('path');
// A path under a work root is allowed only when its REAL location (junctions and symlinks followed, also in the middle of the path)
// is inside the real work root. For a file that does not exist yet (a write), the nearest existing parent is resolved instead.
// Returns the real path, and callers use that path, so a link swapped in later cannot redirect the operation.
const inside = (a, b) => { const r = path.relative(b, a); return r === '' || (!r.startsWith('..') && !path.isAbsolute(r)); };
const real = (x) => fs.realpathSync.native(x);
const realOrParent = (f) => { let cur = f; const rest = []; for (;;) { try { return path.join(real(cur), ...rest.reverse()); } catch (e) { const up = path.dirname(cur); if (up === cur) throw e; rest.push(path.basename(cur)); cur = up; } } };
module.exports.safe = (root, p) => {
  const R0 = path.resolve(root), f = path.resolve(R0, String(p || '.'));
  if (!inside(f, R0)) throw new Error('path escapes work root: ' + p);
  const R = real(R0), rf = realOrParent(f);
  if (!inside(rf, R)) throw new Error('path escapes work root through a link: ' + p);
  return rf;
};
module.exports.inside = inside;
