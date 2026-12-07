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
const key = envVal(path.join(MEM, '.env'), 'MEMORY_API_KEY') || process.env.MEMORY_API_KEY || envVal(path.join(MEM, '.env.example'), 'MEMORY_API_KEY');
const memUrl = (s.memoryUrl || 'http://127.0.0.1:4477').replace(/\/$/, '');
const memBot = (b) => String(b).toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 48);
const bots = fs.readdirSync(botsDir).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5));
// Studio's MCP token: only this config holds it (OpenCode's own process); scrubbed from agent shells by the plugin
const SECRETS = path.resolve(process.env.STUDIO_SECRETS_DIR || path.join(require('os').homedir(), '.studio', 'secrets'));
fs.mkdirSync(SECRETS, { recursive: true });
const tokFile = path.join(SECRETS, 'studio-mcp-token');
let mcpToken = ''; try { mcpToken = fs.readFileSync(tokFile, 'utf8').trim(); } catch {}
if (!mcpToken) { mcpToken = require('crypto').randomBytes(32).toString('hex'); fs.writeFileSync(tokFile, mcpToken); }
const mcp = {};
for (const b of bots) {
  mcp['studio_' + b] = { type: 'remote', url: `http://127.0.0.1:${port}/mcp/${b}`, headers: { Authorization: 'Bearer ' + mcpToken }, enabled: true };
  mcp['cognee_' + b] = { type: 'local', command: [path.join(MEM, '.venv', 'Scripts', 'python.exe'), path.join(MEM, 'mcp_server.py')],
    environment: { MEMORY_URL: memUrl, MEMORY_API_KEY: key, MEMORY_BOT: memBot(b) }, enabled: true };
}
const cfg = {
  $schema: 'https://opencode.ai/config.json', model: 'ollama/' + model, autoupdate: false, share: 'disabled',
  provider: { ollama: { npm: '@ai-sdk/openai-compatible', name: 'Ollama (Studio)', options: { baseURL: baseUrl + '/v1' },
    models: { [model]: { name: model, tool_call: true, limit: { context: ctx, output: 4096 } }, habaneropowder: { name: 'habaneropowder', tool_call: true, limit: { context: 32768, output: 4096 } } } } },
  permission: { edit: 'ask', bash: 'ask' },
  plugin: ['file:///' + path.join(STUDIO, 'scripts', 'opencode-scrub-plugin.mjs').replace(/\\/g, '/')],
  mcp,
};
process.stdout.write(JSON.stringify(cfg));
