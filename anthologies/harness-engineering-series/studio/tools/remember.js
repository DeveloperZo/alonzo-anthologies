// Saves to the Cognee memory service (add now, cognify in the background). Falls back to the local flat list
// when the service is down, and says which store it used.
module.exports = { name: 'remember', description: 'Save one short fact to your own long-term memory. It is recalled in future threads.',
  parameters: { type: 'object', properties: { fact: { type: 'string' } }, required: ['fact'] },
  run: async ({ fact }, c) => {
    try { const r = await c.cognee.add(c.bot, String(fact), 'studio-remember'); return { ok: true, store: 'cognee', id: r.id, saved: String(fact), indexing: 'queued (cognify runs in the background)' }; }
    catch (e) {
      const m = c.memory.get(c.bot); const e2 = { id: c.rid(3), fact: String(fact), ts: new Date().toISOString() }; m.push(e2); c.writeJson(c.memory.file(c.bot), m);
      return { ok: true, store: 'flat', fallback: 'memory service down: ' + e.message, saved: e2.fact, total: m.length };
    }
  } };
