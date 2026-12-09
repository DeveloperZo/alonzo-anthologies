// Keep/Undo proof on the live Studio, with real prompts to the habanero bot.
// A: edit an existing file, approve, Undo -> the old text is back on disk. B: create a file, approve, Keep -> file stays, card says Kept.
// C: Undo is refused (409) when the file changed after the edit. Usage: node qa/core-chat-undo.js <outdir>
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http');
process.env.PLAYWRIGHT_BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(__dirname, '..', '.browsers');
const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
const out = process.argv[2] || 'evidence/core-chat', key = fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', 'studio-key-4321'), 'utf8').trim();
const ROOT = 'F:\\Programming\\alonzo-anthologies\\', FA = ROOT + 'core-chat-undo-a.txt', FB = ROOT + 'core-chat-undo-b.txt';
const post = (u, body) => new Promise((ok) => { const r = http.request('http://127.0.0.1:4321' + u, { method: 'POST', headers: { Cookie: 'studio_k=' + key, 'content-type': 'application/json', origin: 'http://127.0.0.1:4321' } }, (x) => { let d = ''; x.on('data', (c) => d += c); x.on('end', () => ok({ status: x.statusCode, body: d.slice(0, 200) })); }); r.end(JSON.stringify(body)); });
(async () => {
  const res = {}; for (const f of [FA, FB]) try { fs.unlinkSync(f); } catch {}
  fs.writeFileSync(FA, 'original\n');
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1280, height: 800 } }); await c.addCookies([{ name: 'studio_k', value: key, url: 'http://127.0.0.1:4321' }]);
  const p = await c.newPage(); await p.goto('http://127.0.0.1:4321/#runs'); await p.waitForTimeout(2500);
  const run = async (prompt, shot) => {
    await p.getByRole('button', { name: /New chat/ }).first().click(); await p.waitForTimeout(800);
    await p.locator('textarea').first().fill('@habanero [test] ' + prompt); await p.locator('textarea').first().press('Enter');
    await p.getByRole('button', { name: /^Approve once$/ }).waitFor({ timeout: 240000 }); await p.getByRole('button', { name: /^Approve once$/ }).click();
    await p.locator('.chg').first().waitFor({ timeout: 120000 });
    await p.waitForFunction(() => !document.querySelector('#flow[aria-busy="true"]'), null, { timeout: 240000 }).catch(() => {}); await p.waitForTimeout(1500);
    await p.locator('.chg summary').first().click().catch(() => {}); await p.screenshot({ path: path.join(out, shot) });
  };
  await run('Replace the entire contents of the file core-chat-undo-a.txt in the current folder with the single word changed.', '10-diff-card-edit.png');
  res.aAfterEdit = fs.readFileSync(FA, 'utf8');
  const tid = (await p.evaluate(() => S.run && S.run.id)) || null; res.threadA = tid;
  await p.getByRole('button', { name: /^Undo$/ }).first().click(); await p.waitForTimeout(1500); await p.screenshot({ path: path.join(out, '11-after-undo.png') });
  res.aAfterUndo = fs.readFileSync(FA, 'utf8');
  await run('Create a file named core-chat-undo-b.txt in the current folder containing the word hello.', '12-diff-card-create.png');
  await p.getByRole('button', { name: /^Keep$/ }).first().click(); await p.waitForTimeout(1500); await p.screenshot({ path: path.join(out, '13-after-keep.png') });
  res.bExists = fs.existsSync(FB); res.bCardState = await p.evaluate(() => (document.querySelector('.chg') || {}).className);
  // C: change the file behind Studio's back, then Undo must refuse
  const tidB = await p.evaluate(() => S.run.id), cidB = await p.evaluate(() => S.run.changes[0].id);
  await post(`/api/threads/${tidB}/changes/${cidB}`, { action: 'keep' }); fs.writeFileSync(FB, 'edited by someone else\n');
  res.undoAfterOtherEdit = await post(`/api/threads/${tidB}/changes/${cidB}`, { action: 'undo' }); res.bStillThere = fs.readFileSync(FB, 'utf8');
  console.log(JSON.stringify(res, null, 1)); fs.writeFileSync(path.join(out, 'undo-check.json'), JSON.stringify(res, null, 1));
  for (const f of [FA, FB]) try { fs.unlinkSync(f); } catch {}
  await b.close();
})().catch((e) => { console.error('FAILED', e.message); process.exit(1); });
