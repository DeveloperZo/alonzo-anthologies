// Builds self-contained POC pages (no CDN, no build step for the reader) into studio/public/poc/.
const fs = require('fs'), path = require('path');
const SRC = path.join(__dirname, 'src'), OUT = path.join(__dirname, '..', 'public', 'poc');
fs.mkdirSync(OUT, { recursive: true });
const rd = f => fs.readFileSync(path.join(SRC, f), 'utf8');
const LIGHT = { bar: '#ffffff', btn: '#eef3f9', on: '#2f6fd6', onInk: '#ffffff', ink: '#1d3557', b: '#d5deea' };
const THEMES = {
  C1: { file: 'C1-map.html', title: 'POC C1 - Map', ...LIGHT },
  C2: { file: 'C2-floor.html', title: 'POC C2 - Floor plan', ...LIGHT },
  C3: { file: 'C3-river.html', title: 'POC C3 - River', ...LIGHT }
};
for (const [k, th] of Object.entries(THEMES)) {
  const css = `html,body{margin:0;height:100%;overflow:hidden;background:${th.bar}}canvas{display:block}
#ctl{position:fixed;left:0;right:0;bottom:0;height:56px;box-sizing:border-box;justify-content:center;display:flex;gap:6px;align-items:center;padding:0 10px;background:${th.bar}e6;border-top:1px solid ${th.b};font:600 14px "Segoe UI",system-ui,sans-serif;color:${th.ink};z-index:5}
#ctl button{font:inherit;color:${th.ink};background:${th.btn};border:1px solid ${th.b};border-radius:8px;padding:7px 12px;cursor:pointer;min-height:32px}
#ctl button:hover{filter:brightness(1.15)}#ctl button.on{background:${th.on};color:${th.onInk};border-color:${th.on}}
#ctl .sep{width:1px;height:24px;background:${th.b};margin:0 4px}#ctl .lbl{opacity:.7;font-size:12px;margin-right:2px}
#sim{background:#e5484d;color:#fff;border-radius:6px;padding:6px 9px;font-weight:800;letter-spacing:.06em;margin-right:6px}`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><link rel="icon" href="data:,"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${th.title} (SIMULATED)</title><style>${css}</style></head>
<body><canvas id="c" aria-label="${th.title}, simulated token traffic"></canvas>
<script>${rd('sim.js')}\n${rd('ui.js')}\n${rd(k + '.js')}\n
/* optional: #s=<scenario>&w=<seconds to pre-run>&sp=<speed> for screenshots */
(()=>{const q=new URLSearchParams(location.hash.slice(1));const S=window.__poc.sim;if(q.get('s')){S.set(q.get('s'));}const w=+q.get('w')||0;for(let i=0;i<w*10;i++)S.step(.1);if(q.get('sp'))S.speed=+q.get('sp');document.querySelectorAll('#ctl [data-sc]').forEach(b=>b.classList.toggle('on',b.dataset.sc===S.scenario));})();
</script></body></html>`;
  fs.writeFileSync(path.join(OUT, th.file), html);
}
fs.writeFileSync(path.join(OUT, 'index.html'), fs.readFileSync(path.join(SRC, 'index.html'), 'utf8'));
console.log('built', fs.readdirSync(OUT).join(', '));
