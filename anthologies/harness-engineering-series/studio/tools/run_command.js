const { spawn } = require('child_process'); const path = require('path');
// BEST-EFFORT guardrail, not a sandbox. Patterns are matched against the whole command string. The real gate is the
// approval prompt (approval: 'ask'). Known gaps: obfuscated commands (variables, encoded strings, downloaded scripts).
const FLAG = String.raw`\s+-{1,2}(r|rf|fr|rec\w*|recurse|force|f|s|q)\b`;
const DENY = [
  /\bgit\b[^;|&\n]*\bpush\b/i,                                         // git push in any spelling (git -C . push, git -c a=b push)
  new RegExp(String.raw`\b(rm|ri|rmdir|rd|del|erase|remove-item)\b[^;|&\n]*` + FLAG, 'i'),
  /\b(rmdir|rd|del|erase)\b[^;|&\n]*\/[sq]\b/i,                        // cmd style
  /\bgit\b[^;|&\n]*\b(reset\s+--hard|clean\s+-\w*f|checkout\s+--\s+\.)/i,
  /\[\s*(system\.)?io\.(directory|file)\s*\]\s*::\s*delete/i, /\bshutil\.rmtree\b|\brimraf\b|\bfs\.rmSync\b|\bDirectory\.Delete\b/i,
  /\b(format(-volume)?|shutdown|restart-computer|stop-computer|diskpart|clear-disk|mkfs)\b/i,
  /\b(curl|wget|iwr|invoke-webrequest|irm|invoke-restmethod)\b[^;\n]*\|\s*(sh|bash|iex|invoke-expression|powershell|pwsh)/i,
  /\b(iex|invoke-expression)\b/i, /-encodedcommand|\s-enc\s/i,
  /\bnpm\s+publish\b/i, /\bsudo\b/i, /\breg(\.exe)?\s+(add|delete)\b/i, /\bset-executionpolicy\b/i,
];
const inside = (root, p) => { const r = path.relative(root, path.resolve(root, p)); return !r.startsWith('..') && !path.isAbsolute(r); };
// returns a reason string when the command is denied, else undefined
function check(cmd, root) {
  const d = DENY.find(r => r.test(cmd)); if (d) return String(d);
  if (root) {
    if (/(^|[\s"'`=\\\/])\.\.([\\\/]|$|\s|["'])/.test(cmd)) return 'path with .. leaves the work root (best effort)';
    for (const m of cmd.matchAll(/[A-Za-z]:[\\\/][^\s"'|;&<>`]*/g)) if (!inside(root, m[0])) return 'absolute path outside work root: ' + m[0];
    // forbidden folders (Studio, harness, memory, secrets) may sit inside a root that contains them: refuse a command that names one
    // shortcut: text match only (a command can build the path in pieces); the approval prompt and OpenCode's read/edit deny rules are the real gates.
    const norm = (x) => String(x).replace(/\\/g, '/').toLowerCase(), nc = norm(cmd);
    for (const f of require('./_safe').floors()) { const rel = path.relative(root, f); if (rel && !rel.startsWith('..') && !path.isAbsolute(rel) && nc.includes(norm(rel))) return 'names a forbidden folder (Studio, harness, memory or secrets): ' + norm(rel); }
    if (/(^|[\s"'`=\\\/])\.git([\\\/]|$|\s|["'])/i.test(cmd)) return 'names a .git folder (best effort)';
    if (/\\\\[\w.$-]+\\/.test(cmd)) return 'UNC path outside work root';
    if (/(^|[\s"'])(~|\$home|\$env:userprofile|%userprofile%)([\\\/\s"']|$)/i.test(cmd)) return 'home directory is outside work root';
  }
  return undefined;
}
module.exports = { name: 'run_command', approval: 'ask', check,
  description: 'Run a shell command (PowerShell on Windows) with the work root as cwd. 30s timeout. Best-effort deny list blocks git push, recursive deletes and paths outside the work root; the user also approves each call.',
  parameters: { type: 'object', properties: { command: { type: 'string' } }, required: ['command'] },
  run: ({ command }, c) => new Promise(res => {
    const d = check(String(command), c.root); if (d) return res({ ok: false, denied: true, error: 'blocked by deny list: ' + d });
    const win = process.platform === 'win32';
    const p = spawn(win ? 'powershell' : 'sh', win ? ['-NoProfile', '-Command', command] : ['-c', command], { cwd: c.root });
    let out = ''; const add = (b) => { if (out.length < 20000) out += b; }; p.stdout.on('data', add); p.stderr.on('data', add);
    const t = setTimeout(() => { p.kill(); }, 30000);
    p.on('close', code => { clearTimeout(t); res({ ok: code === 0, exit: code, output: out }); });
    p.on('error', e => res({ ok: false, error: e.message })); }) };
