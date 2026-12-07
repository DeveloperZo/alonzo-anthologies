module.exports = { name: 'remember', description: 'Save one short fact to your own long-term memory. It is shown to you in every future thread.',
  parameters: { type: 'object', properties: { fact: { type: 'string' } }, required: ['fact'] },
  run: ({ fact }, c) => { const m = c.memory.get(c.bot); const e = { id: c.rid(3), fact: String(fact), ts: new Date().toISOString() }; m.push(e); c.writeJson(c.memory.file(c.bot), m); return { ok: true, saved: e.fact, total: m.length }; } };
