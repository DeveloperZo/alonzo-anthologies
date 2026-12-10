const path = require('path');
const cmd = "Get-CimInstance Win32_Process -Filter \"Name='powershell.exe' or Name='python.exe' or Name='py.exe' or Name='pythonw.exe'\" | Where-Object { $_.CommandLine -match 'supervisor\\.ps1|pipeline\\.py' } | ForEach-Object { [pscustomobject]@{ pid=$_.ProcessId; started=$_.CreationDate.ToString('o'); cmd=$_.CommandLine } } | ConvertTo-Json -Compress";
require('child_process').execFile('powershell', ['-NoProfile', '-NonInteractive', '-Command', cmd], { timeout: 8000, windowsHide: true }, (e, out) => {
  if (e) return console.log('ERR', String(e.message).slice(0, 300));
  const list = [].concat(out.trim() ? JSON.parse(out) : []).map((p) => ({ pid: p.pid, cmd: String(p.cmd).replace(/\s+/g, ' ').slice(0, 160) }));
  const PIPE = path.join('C:\\sl', 'Factory', 'pipelines');
  const probe = (c) => /Get-CimInstance|Get-Process|Select-String|Where-Object|findstr|-match\b/i.test(c);
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), SUP = new RegExp('-File\\s+"?' + esc(path.join(PIPE, 'supervisor.ps1')) + '"?(\\s|$)', 'i');
  for (const p of list) console.log(p.pid, 'probe=' + probe(p.cmd), 'SUP=' + SUP.test(p.cmd), p.cmd);
});
