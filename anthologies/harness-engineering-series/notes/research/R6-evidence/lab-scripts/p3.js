const path = require('path'); const fs = require('fs');
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(__dirname, '.browsers');
const { chromium } = require(path.join(__dirname, 'node_modules', 'playwright'));
const EV = 'F:\\Programming\\alonzo-anthologies\\anthologies\\harness-engineering-series\\notes\\research\\R6-evidence\\';
const U = 'http://127.0.0.1:4392/', S = 'http://127.0.0.1:4392';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const J = async (u) => (await fetch(S + u)).json();
const log = []; const P = (o) => { console.log(JSON.stringify(o)); log.push(o); };
const view = (p) => p.evaluate(() => { const t = document.body.innerText; const w = (t.match(/word\d+/g) || []); return { len: t.length, lastWord: w[w.length - 1] || null, words: w.length, buttons: [...document.querySelectorAll('button')].filter(b => b.offsetWidth).map(b => b.textContent.trim()).filter(Boolean).slice(0, 30), tail: t.slice(-260).replace(/\s+/g, ' ') }; });
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
  let p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto(U); await sleep(1500);
  await p.fill('#input', 'SLOW stream test'); await p.click('#send'); await sleep(6000);
  P({ step: '1 streaming, before reload', ...(await view(p)) }); await p.screenshot({ path: EV + 'p3-1-streaming.png' });
  const tid = (await J('/api/threads'))[0]; P({ server_before_reload: { id: tid.id, state: tid.state } });
  await p.reload(); await sleep(3000);
  P({ step: '2 right after reload', ...(await view(p)) }); await p.screenshot({ path: EV + 'p3-2-after-reload.png' });
  for (const w of [4000, 8000]) { await sleep(w); const th = await J('/api/threads/' + tid.id); P({ step: '2b +' + w + 'ms', server_state: th.state, msgs: th.messages.map(m => m.role + ':' + String(m.content || '').length), page: await view(p) }); }
  await p.screenshot({ path: EV + 'p3-2b-later.png' });
  // 3: close tab mid-reply, reopen
  await p.fill('#input', 'SLOW second reply').catch(() => {}); await p.click('#send').catch(() => {}); await sleep(5000);
  const mid = await J('/api/threads'); P({ step: '3 before closing tab', states: mid.map(t => t.id + ':' + t.state) });
  await p.close(); await sleep(2000);
  P({ step: '3 server 2s after tab closed', states: (await J('/api/threads')).map(t => t.id + ':' + t.state), oc: await (await fetch('http://127.0.0.1:4492/session/status')).json() });
  p = await ctx.newPage(); await p.goto(U); await sleep(3000);
  P({ step: '3b reopened tab', ...(await view(p)) }); await p.screenshot({ path: EV + 'p3-3-reopened.png' });
  // 4: approval card then reload
  await p.fill('#input', 'RUN: echo uicard'); await p.click('#send'); await sleep(5000);
  P({ step: '4 approval shown', ...(await view(p)), serverApprovals: await J('/api/approvals') }); await p.screenshot({ path: EV + 'p3-4-approval.png' });
  await p.reload(); await sleep(4500);
  P({ step: '4b after reload with approval pending', ...(await view(p)), serverApprovals: (await J('/api/approvals')).length, ocPerm: await (await fetch('http://127.0.0.1:4492/permission?directory=' + encodeURIComponent('C:\\Users\\awill\\.kiro\\crew\\scratch\\34c6c5ff\\lab\\work'))).json().then(a => a.length) }); await p.screenshot({ path: EV + 'p3-4b-after-reload-approval.png' });
  P({ pageErrors: errs.slice(0, 5) });
  fs.writeFileSync(EV + 'p3-log.json', JSON.stringify(log, null, 1)); await b.close(); process.exit(0);
})();
