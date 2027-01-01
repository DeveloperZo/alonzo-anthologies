// Opens course pages in a browser and lists what breaks the course guide. Needs Playwright with Chromium.
// Usage: node check.mjs ARCH-101 [more courses]     with no name, every course
//        --shots <dir>   also save each view as an image
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2), s = args.indexOf('--shots'), shots = s < 0 ? null : args.splice(s, 2)[1];
const names = args.length ? args : fs.readdirSync(root).filter(d => fs.existsSync(path.join(root, d, 'index.html')));
const browser = await chromium.launch(); let bad = 0;
await Promise.all(names.map(async name => {
  const file = path.join(root, name, 'index.html'), found = new Set(), say = m => found.add(m), page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
  page.on('console', m => m.type() === 'error' && !/ERR_|Failed to load/.test(m.text()) && say('console: ' + m.text())); page.on('pageerror', e => say('script error: ' + e.message));
  await page.goto(pathToFileURL(file).href);
  (await page.evaluate(() => {
    const out = [], views = [...document.querySelectorAll('main>section')], id = v => v.id.slice(2);
    for (const v of views) {
      const t = v.textContent, k = id(v), m = t.match(/.{0,30}(\u2014|\u00a7|whiteboard|placement board|on your board).{0,30}/i); if (m) out.push(`${k}: not allowed: "${m[0].trim()}"`);
      const n = c => v.querySelectorAll(`.problems.${c}>li`).length;
      if (/^(lesson|review)/.test(k)) { if (n('tactical') < 2) out.push(`${k}: ${n('tactical')} tactical exercises, needs 2`); if (!n('strategic')) out.push(`${k}: no strategic exercise`); }
      v.querySelectorAll('.problems>li').forEach((li, i) => li.querySelector('details>div')?.textContent.trim() || out.push(`${k}: exercise ${i + 1} has no answer`));
    }
    if (!views.some(v => /^lesson/.test(id(v)))) out.push('no lessons');
    document.querySelectorAll('a[href^="#"]').forEach(a => document.getElementById('v-' + a.hash.slice(1)) || out.push('dead link ' + a.hash));
    document.querySelectorAll('[id]').forEach(e => document.querySelectorAll('#' + CSS.escape(e.id)).length > 1 && out.push('id used twice: ' + e.id));
    return out;
  })).forEach(say);
  const ids = await page.evaluate(() => [...document.querySelectorAll('main>section')].map(v => v.id.slice(2)));
  for (const width of [1100, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const id of ids) {
      await page.evaluate(i => { location.hash = i; }, id); await page.waitForFunction(i => !document.getElementById('v-' + i).hidden, id, { timeout: 3000 }).catch(() => say(`${id}: not in the menu`));
      (await page.evaluate(([id, width]) => {
        const out = [], v = document.getElementById('v-' + id), over = document.documentElement.scrollWidth - innerWidth; v.querySelectorAll('details').forEach(d => { d.open = true; });
        if (over > 1) out.push(`${id}: ${over}px too wide at ${width}`);
        if (width > 1000) v.querySelectorAll('svg').forEach(g => {
          const W = g.viewBox.baseVal, all = [...g.querySelectorAll('text')].filter(t => t.textContent.trim()).map(t => [t.textContent, t.getBBox()]);
          all.forEach(([t, b], i) => { if (b.x < W.x - 1 || b.y < W.y - 1 || b.x + b.width > W.x + W.width + 1 || b.y + b.height > W.y + W.height + 2) out.push(`${id}: label runs off the drawing: "${t}"`);
            all.slice(i + 1).forEach(([u, c]) => Math.min(b.x + b.width, c.x + c.width) - Math.max(b.x, c.x) > 2 && Math.min(b.y + b.height, c.y + c.height) - Math.max(b.y, c.y) > 5 && out.push(`${id}: labels overlap: "${t}" and "${u}"`)); });
          g.querySelectorAll('rect').forEach(r => { const q = r.getBBox(); all.forEach(([t, b]) => { const cx = b.x + b.width / 2, cy = b.y + b.height / 2; cx > q.x && cx < q.x + q.width && cy > q.y && cy < q.y + q.height && b.width > q.width && b.height < q.height && out.push(`${id}: label wider than its box: "${t}"`); }); });
        });
        return out;
      }, [id, width])).forEach(say);
      if (shots) { fs.mkdirSync(shots, { recursive: true }); await page.screenshot({ path: path.join(shots, `${name}-${id}-${width}.png`), fullPage: true }); }
    }
  }
  bad += found.size; console.log(found.size ? `${name}: ${found.size} to fix\n  ${[...found].join('\n  ')}` : `${name}: ok`);
}));
await browser.close(); process.exitCode = bad ? 1 : 0;
