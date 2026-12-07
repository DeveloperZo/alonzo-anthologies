// Before/after image: baseline.png left, a pass screenshot right. Usage: node design-passes/sidebyside.js <after.png> <out.png>
const path = require('path'), fs = require('fs');
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(__dirname, '..', '.browsers');
const { chromium } = require('playwright');
const [after, out] = process.argv.slice(2);
const uri = (f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1900, height: 640 } });
  await p.setContent(`<body style="margin:0;background:#222;color:#eee;font:14px system-ui;display:flex;gap:12px;padding:12px">
    <figure style="margin:0;flex:1"><figcaption>Before: baseline (user's screenshot)</figcaption><img src="${uri(path.join(__dirname, 'baseline.png'))}" style="width:100%"></figure>
    <figure style="margin:0;flex:1"><figcaption>After: ${path.basename(after)}</figcaption><img src="${uri(after)}" style="width:100%"></figure></body>`);
  await p.waitForTimeout(300); const h = await p.evaluate(() => document.body.scrollHeight); await p.setViewportSize({ width: 1900, height: Math.min(1900, h) });
  await p.screenshot({ path: out }); await b.close();
})();
