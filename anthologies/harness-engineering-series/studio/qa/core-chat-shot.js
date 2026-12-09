// Core-chat helper: signs in with the key file (never printed), runs a prompt on the live Studio, screenshots.
// Usage: node qa/core-chat-shot.js <out.png> [prompt] [botId] [waitSeconds] [hash]
const fs = require('fs'), path = require('path'), os = require('os');
process.env.PLAYWRIGHT_BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(__dirname, '..', '.browsers');
const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
const [out, prompt, bot, wait, hash] = process.argv.slice(2);
(async () => {
  const key = fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', 'studio-key-4321'), 'utf8').trim();
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: +process.env.VW || 1280, height: +process.env.VH || 800 } });
  await ctx.addCookies([{ name: 'studio_k', value: key, url: 'http://127.0.0.1:4321' }]);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto('http://127.0.0.1:4321/#' + (hash || 'runs')); await p.waitForTimeout(2500);
  if (prompt) {
    await p.getByRole('button', { name: /New chat/ }).first().click().catch(() => {}); await p.waitForTimeout(800);
    const ta = p.locator('textarea').first(); await ta.fill((bot ? '@' + bot + ' ' : '') + prompt); await ta.press('Enter');
    if (process.env.ACT) { // ACT=approve|reject: wait for the approval card, click it, wait for the run to end
      const btn = p.getByRole('button', { name: process.env.ACT === 'reject' ? /^Reject$/ : /^Approve once$/ }).first();
      await btn.waitFor({ timeout: (+wait || 120) * 1000 }); await p.screenshot({ path: out.replace('.png', '-card.png') }); await btn.click();
      await p.waitForFunction(() => !document.querySelector('#flow[aria-busy="true"]'), null, { timeout: 240000 }).catch(() => {});
      await p.waitForTimeout(1500);
    } else await p.waitForTimeout((+wait || 30) * 1000);
  }
  await p.screenshot({ path: out }); console.log('errors:', JSON.stringify(errs.slice(0, 5))); await b.close();
})().catch((e) => { console.error('FAILED', e.message); process.exit(1); });

