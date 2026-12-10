const L = require('./lab'); const fs = require('fs');
(async () => {
  const th = await L.newThread(), ta = await L.newThread(), tb = await L.newThread();
  const h = L.chat(th.id, 'HANG please'); const a = L.chat(ta.id, 'SLOW A'); const b = L.chat(tb.id, 'SLOW B');
  const tl = [];
  for (let i = 0; i < 9; i++) { await L.sleep(7000);
    tl.push({ s: (i + 1) * 7, hang: (await L.snap(th.id)).thread_state, hangEv: L.brief(h.events), A: (await L.snap(ta.id)).thread_state, aDeltas: a.events.filter(e => e.ev === 'delta').length, B: (await L.snap(tb.id)).thread_state, bDeltas: b.events.filter(e => e.ev === 'delta').length, oc: Object.values(await L.ocStatus()).length }); console.log(JSON.stringify(tl[tl.length - 1])); }
  const A = await L.th(ta.id), B = await L.th(tb.id);
  const txt = (t) => t.messages.filter(m => m.role === 'assistant').map(m => m.content).join('');
  console.log('A text ends', JSON.stringify(txt(A).slice(-40)), 'B text ends', JSON.stringify(txt(B).slice(-40)), 'A has B words?', /word/.test(txt(A)), 'A runs', A.runs, 'B runs', B.runs);
  console.log('hang events', JSON.stringify(h.events.map(e => e.ev)));
  h.abort(); await L.sleep(2500); console.log('after client abort of hung run', JSON.stringify(await L.snap(th.id)), JSON.stringify(await L.ocStatus()));
  fs.writeFileSync('ev/p5-timeline.json', JSON.stringify(tl, null, 1)); process.exit(0);
})();
