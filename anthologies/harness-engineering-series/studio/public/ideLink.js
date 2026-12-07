// Build an "open in IDE" URL. VS Code documents vscode://file/{full path}:line:column
// (code.visualstudio.com/docs/editor/command-line). Kiro registers kiro:// on this machine; kiro://file is
// not documented, so Kiro is offered behind the IDE setting, default VS Code (GRILL-IHE-design.md T2).
// F:\a b\c.js + line 12 -> vscode://file/F:/a%20b/c.js:12
function ideLink(absPath, line, ide) {
  const scheme = ide === 'kiro' ? 'kiro' : 'vscode';
  let p = String(absPath || '').replace(/\\/g, '/');
  if (!p) return '';
  if (!p.startsWith('/')) p = '/' + p; // F:/x -> /F:/x so the URL reads vscode://file/F:/x
  const enc = p.split('/').map((s, i) => (i === 1 && /^[A-Za-z]:$/.test(s)) ? s : encodeURIComponent(s)).join('/');
  return `${scheme}://file${enc}${line ? ':' + Number(line) : ''}`;
}
// Join a relative tool path onto the run's root. Absolute paths (C:\..., /...) pass through.
function absPath(root, p) {
  p = String(p || '');
  if (/^[A-Za-z]:[\\/]/.test(p) || p.startsWith('/') || p.startsWith('\\\\')) return p;
  if (!root) return p;
  const sep = root.includes('\\') ? '\\' : '/';
  return root.replace(/[\\/]+$/, '') + sep + p.replace(/^\.?[\\/]/, '').replace(/[\\/]/g, sep);
}
if (typeof module !== 'undefined') module.exports = { ideLink, absPath };
