/* Service worker: only pages (navigations). If Studio is down or answers 5xx while it restarts, show a calm page that polls
   and reloads itself. Everything else passes through untouched. */
const PAGE = `<!doctype html><meta charset="utf-8"><title>Studio is restarting</title><meta name="viewport" content="width=device-width,initial-scale=1">
<body style="margin:0;height:100vh;display:grid;place-items:center;background:#1a1310;color:#efe3c8;font:16px Georgia,serif">
<div style="text-align:center"><div style="font-size:28px;font-style:italic">Studio is restarting\u2026</div><p style="font:14px 'Segoe UI',sans-serif;color:#a8957a">Back in a moment. This page reloads by itself.</p></div>
<script>(async()=>{for(;;){await new Promise(r=>setTimeout(r,800));try{const r=await fetch('/version.json',{cache:'no-store'});if(r.ok){location.reload();return;}}catch(e){}}})();</script>`;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith((async () => {
    try { const r = await fetch(e.request); if (r.status < 500) return r; } catch (err) {}
    return new Response(PAGE, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
  })());
});
