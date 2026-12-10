// Builds the OpenCode config Studio runs with, and prints it as JSON (scripts\opencode-serve.ps1 passes it in
// OPENCODE_CONFIG_CONTENT, so no file is written). Usage: node scripts/opencode-config.js [settings.json] [bots dir]
// Per Studio bot it registers two MCP servers:
//   studio_<bot>  remote, Studio's own /mcp/<bot> (remember -> Cognee add + background cognify, save_artifact)
//   cognee_<bot>  local, memory\mcp_server.py with MEMORY_BOT=<bot> (memory_search, memory_list, ...), per memory\API.md
// engines\opencode.js turns off the other bots' tools on every prompt, so a bot only reaches its own memory.
'use strict';
const fs = require('fs'), path = require('path');
const STUDIO = path.join(__dirname, '..');
const settingsFile = path.resolve(process.argv[2] || path.join(STUDIO, 'settings.json'));
const botsDir = path.resolve(process.argv[3] || process.env.STUDIO_BOTS || path.join(STUDIO, 'bots'));
const s = (() => { try { return JSON.parse(fs.readFileSync(settingsFile, 'utf8')); } catch { return {}; } })();
const baseUrl = (s.baseUrl || 'http://127.0.0.1:11434').replace(/\/$/, '');
const model = s.opencodeModel || 'habaneropowder-64k', ctx = s.opencodeCtx || 65536;
const port = s.port || 4321;
const MEM = path.resolve(process.env.STUDIO_MEMORY_DIR || path.join(STUDIO, '..', 'memory'));
const envVal = (file, key) => { try { const m = fs.readFileSync(file, 'utf8').match(new RegExp('^\\s*' + key + '\\s*=\\s*(.+)$', 'm')); return m ? m[1].trim() : ''; } catch { return ''; } };
// the memory key lives only in %USERPROFILE%\.studio\secrets\memory-api-key (memory\start.ps1 creates it)
const key = (() => { try { return fs.readFileSync(path.join(process.env.STUDIO_SECRETS_DIR || path.join(require('os').homedir(), '.studio', 'secrets'), 'memory-api-key'), 'utf8').trim(); } catch { return ''; } })();
const memUrl = (s.memoryUrl || 'http://127.0.0.1:4477').replace(/\/$/, '');
const memBot = (b) => String(b).toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 48);
// ---------- the security floor: paths no bot may change (and the secrets no bot may read) ----------
// OpenCode 1.19.6 permission rules are { pattern: allow|ask|deny }; a matching "deny" refuses the tool call outright,
// with no approval card. edit/write patterns are matched relative to the worktree (the repo) and as absolute paths;
// read/external_directory take absolute paths. Studio refuses to start (server.js) if any of these rules is missing.
const SERIES = path.resolve(STUDIO, '..');
const fwd = (p) => p.replace(/\\/g, '/');
const REPO = (() => { let d = STUDIO; for (;;) { if (fs.existsSync(path.join(d, '.git'))) return d; const u = path.dirname(d); if (u === d) return STUDIO; d = u; } })();
const PROTECTED = [STUDIO, path.join(SERIES, 'harness'), path.join(SERIES, 'memory')];
function floorPermission() {
  const SECRETS_DIR = path.resolve(process.env.STUDIO_SECRETS_DIR || path.join(require('os').homedir(), '.studio', 'secrets'));
  const pats = (dir) => { const rel = fwd(path.relative(REPO, dir)); return [...new Set([rel + '/*', fwd(dir) + '/*', dir + '\\*', dir + path.sep + '*'])]; };
  const edit = { '*': 'ask' }; for (const d of [...PROTECTED, SECRETS_DIR]) for (const p of pats(d)) edit[p] = 'deny';
  // every .env* file (including .env.example, which once held the memory key) and the secrets folder: deny
  const read = { '*': 'allow', '*.env': 'deny', '*.env.*': 'deny', '*.env*': 'deny' };
  for (const d of [...PROTECTED, SECRETS_DIR]) for (const p of pats(d)) read[p] = 'deny'; // OpenCode may not read Studio, the harness, memory or secrets either (a bot root may contain them)
  // all of ~/.studio (history, the secrets parent) and every .git folder at any depth: no read, no edit
  const STUDIO_HOME = path.join(require('os').homedir(), '.studio');
  for (const p of [...pats(STUDIO_HOME), '*/.git/*', '*/.git', '.git/*', '.git']) { edit[p] = 'deny'; read[p] = 'deny'; }
  const external_directory = { '*': 'ask' }; for (const p of [...pats(SECRETS_DIR), ...pats(STUDIO_HOME)]) external_directory[p] = 'deny';
  // bash: best effort, by command text. Any command naming the secrets folder, or the protected folders, is refused.
  const bash = { '*': 'ask' };
  for (const n of ['.studio\\secrets', '.studio/secrets', 'harness-engineering-series\\studio', 'harness-engineering-series/studio', 'harness-engineering-series\\harness', 'harness-engineering-series/harness', 'harness-engineering-series\\memory', 'harness-engineering-series/memory', 'opencode-scrub-plugin', 'opencode-config.js', 'opencode-serve.ps1'])
    bash['*' + n + '*'] = 'deny';
  return { edit, read, external_directory, bash };
}
module.exports = { floorPermission, PROTECTED, REPO };
if (require.main !== module) return;
const bots = fs.readdirSync(botsDir).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5));
// Studio's MCP token: only this config holds it (OpenCode's own process); scrubbed from agent shells by the plugin
const SECRETS = path.resolve(process.env.STUDIO_SECRETS_DIR || path.join(require('os').homedir(), '.studio', 'secrets'));
fs.mkdirSync(SECRETS, { recursive: true });
const tokFile = path.join(SECRETS, 'studio-mcp-token');
let mcpToken = ''; try { mcpToken = fs.readFileSync(tokFile, 'utf8').trim(); } catch {}
if (!mcpToken) { mcpToken = require('crypto').randomBytes(32).toString('hex'); fs.writeFileSync(tokFile, mcpToken); }
const secretVal = (name) => { try { return fs.readFileSync(path.join(SECRETS, name), 'utf8').trim(); } catch { return ''; } };
const mcp = {};
for (const b of bots) {
  mcp['studio_' + b] = { type: 'remote', url: `http://127.0.0.1:${port}/mcp/${b}`, headers: { Authorization: 'Bearer ' + mcpToken }, enabled: true };
  mcp['cognee_' + b] = { type: 'local', command: [path.join(MEM, '.venv', 'Scripts', 'python.exe'), path.join(MEM, 'mcp_server.py')],
    environment: { MEMORY_URL: memUrl, MEMORY_API_KEY: key, MEMORY_BOT: memBot(b) }, enabled: true };
}
const cfg = {
  $schema: 'https://opencode.ai/config.json', model: (s.habaneroUrl && s.opencodeProvider === 'habanero') ? 'habanero/habaneropowder' : 'ollama/' + model, autoupdate: false, share: 'disabled',
  provider: { ollama: { npm: '@ai-sdk/openai-compatible', name: 'Ollama (Studio)', options: { baseURL: baseUrl + '/v1' },
    models: { [model]: { name: model, tool_call: true, limit: { context: ctx, output: 4096 } }, habaneropowder: { name: 'habaneropowder', tool_call: true, limit: { context: 32768, output: 4096 } } } },
    // habanero: llama-server on the Mac Studio over Tailscale (settings.habaneroUrl, ends in /v1). One model is loaded,
    // so both names reach it; each of its 4 slots holds 65536 tokens. The key lives only in
    // %USERPROFILE%\.studio\secrets\habanero-api-key (the security floor denies agents that folder).
    ...(s.habaneroUrl ? { habanero: { npm: '@ai-sdk/openai-compatible', name: 'habanero (Mac Studio)', options: { baseURL: s.habaneroUrl.replace(/\/$/, ''), apiKey: secretVal(s.habaneroKeyFile || 'habanero-api-key') },
      models: Object.fromEntries(['habaneropowder', 'habaneropowder-64k'].map(m => [m, { name: m, tool_call: true, limit: { context: 65536, output: 4096 } }])) } } : {}) },
  permission: floorPermission(),
  plugin: ['file:///' + path.join(STUDIO, 'scripts', 'opencode-scrub-plugin.mjs').replace(/\\/g, '/')],
  mcp,
};
process.stdout.write(JSON.stringify(cfg));
