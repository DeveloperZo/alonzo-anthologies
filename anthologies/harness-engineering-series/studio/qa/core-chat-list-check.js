const fs = require('fs'), path = require('path'), os = require('os');
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(__dirname, '..', '.browsers');
const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
const key = fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', 'studio-key-4321'), 'utf8').trim();
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1280, height: 800 } }); await c.addCookies([{ name: 'studio_k', value: key, url: 'http://127.0.0.1:4321' }]);
  const p = await c.newPage(); await p.goto('http://127.0.0.1:4321/#runs'); await p.waitForTimeout(2500);
  const before = await p.locator('#lbody .li .mk').count(), testBefore = await p.locator('#lbody .li', { hasText: '[test]' }).count();
  await p.getByRole('button', { name: /Include \[test\]/ }).click(); await p.waitForTimeout(800);
  const after = await p.locator('#lbody .li .mk').count(), testAfter = await p.locator('#lbody .li', { hasText: '[test]' }).count();
  const first = p.locator('#lbody .li .mk').first(); if (await first.count()) await first.scrollIntoViewIfNeeded();
  await p.screenshot({ path: process.argv[2] });
  const hiddenBots = await p.evaluate(() => S.threads.filter((t) => /^(test|qa)-/i.test(t.bot)).length);
  console.log(JSON.stringify({ markersDefault: before, testRowsDefault: testBefore, markersWithTest: after, testRowsWithTest: testAfter, testBotThreadsInStore: hiddenBots }));
  await b.close();
})();
