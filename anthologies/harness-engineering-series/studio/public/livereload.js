// Dev live-reload. Polls /version.json every 2 s; when "v" changes the page reloads.
// The current view lives in location.hash (app.js reads and writes it), so a reload lands where you were.
// Rewrite version.json after every change: node design-passes/bump.js
(() => {
  let seen = null;
  const tick = async () => {
    try {
      const r = await fetch('/version.json', { cache: 'no-store' });
      if (r.ok) { const v = (await r.json()).v; if (seen === null) seen = v; else if (v !== seen) location.reload(); }
    } catch { /* server restarting: try again next tick */ }
  };
  setInterval(tick, 2000); tick();
})();
