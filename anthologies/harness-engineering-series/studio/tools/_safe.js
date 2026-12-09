const fs = require('fs'), path = require('path');
// A path under a work root is allowed only when its REAL location (junctions and symlinks followed, also in the middle of the path)
// is inside the real work root AND not inside a forbidden folder (Studio, harness, memory, secrets), whatever the root is.
// For a file that does not exist yet (a write), the nearest existing parent is resolved instead.
// Returns the real path, and callers use that path, so a link swapped in later cannot redirect the operation.
const inside = (a, b) => { const r = path.relative(b, a); return r === '' || (!r.startsWith('..') && !path.isAbsolute(r)); };
const real = (x) => fs.realpathSync.native(x);
const realOrParent = (f) => { let cur = f; const rest = []; for (;;) { try { return path.join(real(cur), ...rest.reverse()); } catch (e) { const up = path.dirname(cur); if (up === cur) throw e; rest.push(path.basename(cur)); cur = up; } } };
// The forbidden folders are set once by server.js (setFloors). Until then every path is refused (fail closed).
// Kept on globalThis because server.js deletes the tools' require cache on every reload, which would otherwise reset it.
const KEY = Symbol.for('studio.forbiddenFolders');
const getFloors = () => globalThis[KEY] || null;
module.exports.setFloors = (dirs) => { globalThis[KEY] = dirs.map((d) => path.resolve(d)); };
module.exports.safe = (root, p) => {
  const FLOORS = getFloors();
  if (!FLOORS) throw new Error('forbidden folders are not configured; refusing every path');
  const R0 = path.resolve(root), f = path.resolve(R0, String(p || '.'));
  if (!inside(f, R0)) throw new Error('path escapes work root: ' + p);
  const R = real(R0), rf = realOrParent(f);
  if (!inside(rf, R)) throw new Error('path escapes work root through a link: ' + p);
  // a .git folder (or worktree .git file) at any depth, in the path as written or after following links: it holds config, remotes and history
  for (const x of [f, rf]) if (x.split(/[\\/]/).some((seg) => seg.toLowerCase() === '.git')) throw new Error('path is inside a .git folder: ' + p);
  for (const d of FLOORS) if (inside(rf, d) || inside(rf, realOrParent(d)) || inside(f, d)) throw new Error('path is inside a forbidden folder (Studio, harness, memory or secrets): ' + p);
  return rf;
};
module.exports.floors = () => getFloors() || [];
module.exports.inside = inside;
