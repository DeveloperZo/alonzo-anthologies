// Dumps the live DOM (controls) and screenshots. Usage: node qa/probe.js
const path = require('path');
process.env.PLAYWRIGHT_BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(__dirname, '..', '.browsers');
const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
(async () => {
  const b = await chromium.launch();
  for (const [w, h, name] of [[1440, 900, 'desk'], [390, 844, 'mob']]) {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage();
    const errs = []; p.on('console', m => m.type() === 'error' && errs.push(m.text())); p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
    await p.goto('http://127.0.0.1:4321/'); await p.waitForTimeout(1500);
    await p.screenshot({ path: path.join(__dirname, 'probe-' + name + '.png') });
    const ctl = await p.evaluate(() => [...document.querySelectorAll('button,a,input,select,textarea,summary,[role=tab],[tabindex]')].map(e => `${e.tagName.toLowerCase()}#${e.id}.${e.className} [${e.getAttribute('aria-label') || e.textContent.trim().slice(0, 30)}] vis=${!!(e.offsetWidth || e.offsetHeight)}`));
    console.log(name, 'errors', errs, '\n' + ctl.join('\n'));
  }
  await b.close();
})();
