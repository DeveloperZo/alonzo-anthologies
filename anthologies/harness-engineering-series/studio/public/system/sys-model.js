// Systems model for the R9 mockups. Static facts (layers, purposes, links, history). Live status comes from snapshot.js (real probes.js output).
window.SYS_MODEL = (function () {
  const layers = [
    { id: 'people', name: 'People & devices', color: '#efe3c8' },
    { id: 'iface', name: 'Interfaces', color: '#e0a84e' },
    { id: 'harness', name: 'Harnesses & agents', color: '#6fb3a8' },
    { id: 'route', name: 'Routing', color: '#c9a227' },
    { id: 'model', name: 'Models', color: '#d98a5b' },
    { id: 'memory', name: 'Memory & data', color: '#a98ad9' },
    { id: 'jobs', name: 'Jobs', color: '#8fb36f' },
    { id: 'net', name: 'Network', color: '#7f9bb5' },
  ];
  // step = history step in which the node joins. x = 0..1 position hint inside its layer. room = machine (for the Rooms direction).
  const nodes = [
    { id: 'owner', layer: 'people', room: 'you', x: .08, step: 0, name: 'You', tag: 'asks, approves, decides', purpose: 'The owner. Every request, approval and decision starts here.', probe: null },
    { id: 'lemonpepper', layer: 'people', room: 'lemonpepper', x: .3, step: 0, name: 'lemonpepper', tag: 'main Windows PC', purpose: 'The main PC. Runs Studio, the relay, OpenCode, Cognee, Hermes and the jobs.', probe: ['ts-lemonpepper'], settings: { label: 'Tailscale admin', href: 'https://login.tailscale.com/admin/machines' } },
    { id: 'macstudio', layer: 'people', room: 'macstudio', x: .55, step: 3, name: 'Mac Studio', tag: 'home model machine', purpose: 'The Mac that serves the big home models (habanero). It is on the tailnet as zos-mac-studio. A host named "habanero" is not on the tailnet yet.', probe: ['ts-zos-mac-studio'], settings: { label: 'Tailscale admin', href: 'https://login.tailscale.com/admin/machines' } },
    { id: 'phone', layer: 'people', room: 'pocket', x: .76, step: 3, name: 'S24 Ultra', tag: 'phone, Discord on the go', purpose: 'Your phone. Reaches Discord and the tailnet when you are away.', probe: ['ts-alonzos-s24-ultra'], settings: { label: 'Tailscale admin', href: 'https://login.tailscale.com/admin/machines' } },
    { id: 'limesalt', layer: 'people', room: 'limesalt', x: .93, step: 3, name: 'limesalt', tag: 'second PC, offline', purpose: 'A second Windows PC. Offline since 2026-12-08 20:26 UTC.', probe: ['ts-limesalt'], settings: { label: 'Tailscale admin', href: 'https://login.tailscale.com/admin/machines' } },

    { id: 'studio', layer: 'iface', room: 'lemonpepper', x: .18, step: 5, name: 'Studio :4321', tag: 'one pane for everything', purpose: 'Your command center. Chat, threads, bots, Viewport, Factory. Other tools run behind it.', probe: ['studio'], priv: true, settings: { label: 'Open Studio settings', href: 'http://127.0.0.1:4321/' } },
    { id: 'discord', layer: 'iface', room: 'cloud', x: .5, step: 7, name: 'Discord #shared', tag: 'chat with the bots', purpose: 'The one allowed outside app. Phone-friendly chat with the Hermes bot.', probe: ['discord-agents-hub'], settings: { label: 'Discord developer portal', href: 'https://discord.com/developers/applications' } },
    { id: 'board', layer: 'iface', room: 'lemonpepper', x: .84, step: 1, name: 'Board :8089', tag: 'home status board', purpose: 'The older status board. Collector and Gatekeeper tasks feed it status.json.', probe: ['board', 'logs'], settings: { label: 'Board folder', href: 'file:///F:/Programming/williams-home-library/board/' } },

    { id: 'opencode', layer: 'harness', room: 'lemonpepper', x: .18, step: 5, name: 'OpenCode :4400', tag: 'coding agent engine', purpose: 'The engine that runs coding agents for Studio: plans, tool calls, diffs.', probe: ['opencode'], priv: true, settings: { label: 'OpenCode config', href: 'http://127.0.0.1:4400/' } },
    { id: 'hermes', layer: 'harness', room: 'lemonpepper', x: .5, step: 7, name: 'Hermes gateway', tag: 'agents and chat', purpose: 'Runs the agents and chat (moved here from Studio). Answers in its app and on Discord. A Windows task starts it. When it is down, nobody gets answers.', probe: ['hermes'], info: ['hermes-web'], priv: true, settings: { label: 'Hermes folder', href: 'file:///F:/Programming/williams-home-library/hermes/' }, agents: { label: 'Agents: open Hermes', href: 'http://127.0.0.1:9120/' } },
    { id: 'kirocrew', layer: 'harness', room: 'lemonpepper', x: .84, step: 0, name: 'Kiro Crew :5476', tag: 'bots that do the work', purpose: 'The Kiro Crew gateway. Runs the bots that build and report, like this one.', probe: ['kirocrew'], settings: { label: 'Kiro Crew dashboard', href: 'http://127.0.0.1:5476/' } },

    { id: 'relay', layer: 'route', room: 'lemonpepper', x: .4, step: 2, name: 'Relay :4000', tag: 'one door for model calls', purpose: 'LiteLLM relay. Every model call goes through it, so you can swap what is behind a name.', probe: ['relay'], settings: { label: 'Relay admin UI', href: 'http://127.0.0.1:4000/ui' } },
    { id: 'inkling', layer: 'route', room: 'macstudio', x: .75, step: 4, name: 'Inkling :8084', tag: 'optional router', purpose: 'Optional small routing model on the Mac. Not answering now.', probe: ['inkling'], info: ['inkling-shadow'], offWhenRefused: true, optional: true, settings: { label: 'Mac Studio folder', href: 'file:///F:/Programming/williams-home-library/mac-studio/' } },

    { id: 'ollama', layer: 'model', room: 'lemonpepper', x: .1, step: 2, name: 'Ollama :11434', tag: 'small local models', purpose: 'Small local models and embeddings on the PC.', probe: ['ollama'], settings: { label: 'Ollama (no web UI)', href: 'http://127.0.0.1:11434/' } },
    { id: 'lmstudio', layer: 'model', room: 'lemonpepper', x: .3, step: 2, name: 'LM Studio :1234', tag: 'local model app', purpose: 'Second local model server on the PC.', probe: ['lmstudio'], settings: { label: 'Open LM Studio app', href: 'http://127.0.0.1:1234/v1/models' } },
    { id: 'habanero', layer: 'model', room: 'macstudio', x: .5, step: 4, name: 'habanero 3.6', tag: 'big free home model', purpose: 'habaneropowder, the big home model. Does bulk work for free instead of paid tokens.', probe: ['habanero-llama', 'habanero-meter'], settings: { label: 'Mac Studio folder', href: 'file:///F:/Programming/williams-home-library/mac-studio/' } },
    { id: 'splash', layer: 'model', room: 'macstudio', x: .7, step: 6, name: 'Splash 3.8', tag: 'newer test model', purpose: 'The 3.8 model under test for replays.', probe: ['splash'], settings: { label: 'Mac Studio folder', href: 'file:///F:/Programming/williams-home-library/mac-studio/' } },
    { id: 'claude', layer: 'model', room: 'cloud', x: .9, step: 2, name: 'Claude (paid)', tag: 'premium thinking', purpose: 'Paid Claude models through the relay. For planning, judging and hard reasoning only.', probe: null, settings: { label: 'Relay config', href: 'file:///F:/Programming/williams-home-library/Factory/relay/config.yaml' } },

    { id: 'cognee', layer: 'memory', room: 'lemonpepper', x: .3, step: 8, name: 'Cognee :4477', tag: 'shared memory graph', purpose: 'One shared memory for every bot. It turns notes and logs into a knowledge graph. The home model does the extraction.', probe: ['cognee'], settings: { label: 'Cognee health', href: 'http://127.0.0.1:4477/health' } },
    { id: 'logs', layer: 'memory', room: 'lemonpepper', x: .6, step: 1, name: 'Logs & events', tag: 'events.jsonl, status.json', purpose: 'Plain files: board status.json, Factory events, run logs. The raw record.', probe: ['logs'], settings: { label: 'Board folder', href: 'file:///F:/Programming/williams-home-library/board/' } },
    { id: 'langfuse', layer: 'memory', room: 'langfuse', x: .88, step: 2, name: 'Langfuse :3000', tag: 'model call traces', purpose: 'Traces of model calls. Known down: its tailnet host has been offline since 2026-12-05.', probe: ['langfuse'], settings: { label: 'Langfuse host (tailnet)', href: 'http://100.107.245.88:3000/' } },

    { id: 'factory', layer: 'jobs', room: 'lemonpepper', x: .3, step: 6, name: 'Factory', tag: 'nightly build line (stopped)', purpose: 'The job line that builds stories in bulk. Stopped on purpose: STOP file is present and the nightly task is disabled.', probe: ['factory'], settings: { label: 'Factory folder', href: 'file:///F:/Programming/williams-home-library/Factory/' } },
    { id: 'replay', layer: 'jobs', room: 'lemonpepper', x: .65, step: 6, name: 'Serennovas replay', tag: 'replays old tickets', purpose: 'Runs old Serennovas tickets through models with aider, to compare them.', probe: ['replay'], settings: { label: 'Replay folder', href: 'file:///F:/Programming/williams-home-library/Factory/replay/' } },

    { id: 'tailscale', layer: 'net', room: 'tailnet', x: .5, step: 3, name: 'Tailscale', tag: 'private network', purpose: 'Joins the PCs, the Mac and the phone on one private network.', probe: ['ts-lemonpepper', 'ts-zos-mac-studio', 'ts-alonzos-s24-ultra', 'ts-limesalt'], settings: { label: 'Tailscale admin', href: 'https://login.tailscale.com/admin/machines' } },
  ];
  // edges: a -> b. step defaults to max(step of ends). flow = what travels. dash = optional link.
  const edges = [
    ['owner', 'studio', 'chat, approvals, picks'], ['owner', 'discord', 'short messages'], ['owner', 'kirocrew', 'tasks'], ['owner', 'board', 'glance at status'],
    ['phone', 'discord', 'messages away from home'], ['phone', 'tailscale', 'private link', null, 1],
    ['lemonpepper', 'tailscale', 'private link', null, 1], ['macstudio', 'tailscale', 'private link', null, 1], ['limesalt', 'tailscale', 'private link', null, 1],
    ['studio', 'opencode', 'runs, tool calls, diffs'], ['studio', 'relay', 'chat model calls'], ['studio', 'logs', 'events, history'],
    ['discord', 'hermes', 'messages in, replies out'], ['hermes', 'relay', 'model calls'], ['opencode', 'relay', 'model calls'],
    ['relay', 'ollama', 'local-* models'], ['relay', 'lmstudio', 'local models'], ['relay', 'habanero', 'habanero-worker via :8081'], ['relay', 'claude', 'paid models'],
    ['relay', 'splash', 'test calls', 1, 1], ['relay', 'inkling', 'routing hints', 1, 1], ['relay', 'langfuse', 'traces (host down)', null, 1],
    ['macstudio', 'habanero', 'runs the model', null, 1], ['macstudio', 'splash', 'runs the model', null, 1],
    ['factory', 'relay', 'bulk model calls'], ['replay', 'relay', 'replay model calls'], ['factory', 'logs', 'events.jsonl'], ['board', 'logs', 'reads status.json'],
    // Cognee joins: every one of these draws in at step 8
    ['studio', 'cognee', 'bots read and write memory'], ['hermes', 'cognee', 'agent memory'], ['opencode', 'cognee', 'agent memory'], ['cognee', 'habanero', 'extraction (home model, free)'], ['logs', 'cognee', 'logs and notes become graph'],
  ].map(e => ({ a: e[0], b: e[1], flow: e[2], optional: !!e[3] || !!e[4], faint: !!e[4] }));

  const events = [
    { step: 0, label: 'Home base', date: 'date not recorded', adds: 'You, one PC and the Kiro Crew bots. Everything asks the cloud.' },
    { step: 1, label: 'Board and logs', date: 'board repo: 2026-11-18', adds: 'A status board and plain logs. You can see the home, but only by reading files.' },
    { step: 2, label: 'Relay and home models', date: 'relay repo: 2026-12-08', adds: 'One door for model calls. Free local models sit beside paid Claude.' },
    { step: 3, label: 'Tailnet', date: 'date not recorded', adds: 'PC, Mac and phone reach each other on a private network.' },
    { step: 4, label: 'Habanero', date: 'date not recorded', adds: 'A big free home model. Bulk work can leave paid tokens.' },
    { step: 5, label: 'Studio and OpenCode', date: 'Studio repo: 2026-12-09', adds: 'One pane to chat, run agents and see state. Each bot keeps only its own notes.' },
    { step: 6, label: 'Factory and replays', date: 'date not recorded', adds: 'Bulk jobs and replays run on the home models. Splash 3.8 comes in for tests.' },
    { step: 7, label: 'Hermes and Discord', date: 'today, per owner (2026-12-09)', adds: 'Chat with an agent from your phone. It also keeps its own private notes.' },
    { step: 8, label: 'Cognee', date: 'today, per owner (2026-12-09)', adds: 'One shared memory. Studio, Hermes and OpenCode read and write the same graph, and the home model builds it for free. Before: each bot knew only its own notes, and knowledge learned in one place stayed there.' },
  ];
  return { layers, nodes, edges, events };
})();
