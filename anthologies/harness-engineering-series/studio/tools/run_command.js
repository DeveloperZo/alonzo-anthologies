const { spawn } = require('child_process');
// Deny list: matched against the whole command string. Extend by adding a regex.
const DENY = [/\bgit\s+push\b/i, /\brm\s+(-[a-z]*r|-[a-z]*f|--recursive|--force)/i, /\bremove-item\b.*-recurse/i, /\b(rmdir|rd)\b.*\/s/i, /\bdel\b.*\/[sq]/i,
  /\bgit\s+(reset\s+--hard|clean\s+-[a-z]*f)/i, /\b(format|shutdown|restart-computer|diskpart)\b/i, /\b(curl|wget|iwr|invoke-webrequest)\b.*\|\s*(sh|bash|iex|invoke-expression)/i,
  /\bnpm\s+publish\b/i, /\bsudo\b/i, /\breg\s+(add|delete)\b/i];
const check = (cmd) => DENY.find(r => r.test(cmd));
module.exports = { name: 'run_command', approval: 'ask', description: 'Run a shell command (PowerShell on Windows) with the work root as cwd. Dangerous commands (git push, rm -rf, etc.) are blocked. 30s timeout.',
  parameters: { type: 'object', properties: { command: { type: 'string' } }, required: ['command'] }, check,
  run: ({ command }, c) => new Promise(res => {
    const d = check(String(command)); if (d) return res({ ok: false, denied: true, error: 'blocked by deny list: ' + d });
    const win = process.platform === 'win32';
    const p = spawn(win ? 'powershell' : 'sh', win ? ['-NoProfile', '-Command', command] : ['-c', command], { cwd: c.root });
    let out = ''; const add = (b) => { if (out.length < 20000) out += b; }; p.stdout.on('data', add); p.stderr.on('data', add);
    const t = setTimeout(() => { p.kill(); }, 30000);
    p.on('close', code => { clearTimeout(t); res({ ok: code === 0, exit: code, output: out }); });
    p.on('error', e => res({ ok: false, error: e.message })); }) };
