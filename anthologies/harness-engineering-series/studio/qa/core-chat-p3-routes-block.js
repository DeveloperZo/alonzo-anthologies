    if (p === '/api/main' && req.method === 'GET') { // the Main conversation: newest last, with live state and Inkling's logged suggestion
      const m = getMain(); const out = m.entries.slice(-60).map((e) => {
        const live = LIVE.has(e.thread) ? ((RUNS.get(e.thread) || {}).state || 'running') : e.state;
        return { ...e, state: live, inkling: inklingFor(e.thread) };
      });
      return J(res, 200, { entries: out });
    }
    if (p === '/api/main/send' && req.method === 'POST') {
      const b = await body(req); const text = String(b.message || '').trim(); if (!text || text.length > 8000) return J(res, 400, { error: 'message required (up to 8000 characters)' });
      const r = routeMessage(text), bot = getBot(r.bot); if (!bot) return J(res, 404, { error: 'no bot to route to' });
      const t = { id: rid(5), bot: bot.id, title: 'New thread', created: new Date().toISOString(), updated: new Date().toISOString(), messages: [] }; saveThread(t);
      const e = { id: rid(4), ts: new Date().toISOString(), text, bot: bot.id, botName: bot.name, why: r.why, rule: r.rule, thread: t.id, state: 'running', result: '' };
      const m = getMain(); m.entries.push(e); saveMain(m);
      startRun(t, bot, r.text, null); // the same run machinery as a normal chat; no page needs to stay open
      return J(res, 202, e);
    }
