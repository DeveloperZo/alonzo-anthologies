// Proves live-reload: open #schedule, bump version.json, expect a reload that keeps #schedule.
const path = require('path'); process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(__dirname, '..', '.browsers');
const { chromium } = require('playwright'); const { execSync } = require('child_process');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  let loads = 0; p.on('load', () => loads++);
  await p.goto('http://127.0.0.1:4321/#schedule'); await p.waitForTimeout(3000);
  const before = loads; execSync('node ' + JSON.stringify(path.join(__dirname, 'bump.js')));
  await p.waitForTimeout(5000);
  const onSchedule = await p.evaluate(() => !!document.querySelector('.nav.on[data-view="schedule"]'));
  console.log(JSON.stringify({ reloaded: loads > before, hash: new URL(p.url()).hash, onSchedule }));
  await b.close();
})();
