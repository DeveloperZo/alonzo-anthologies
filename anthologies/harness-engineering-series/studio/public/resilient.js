/* Studio restart resilience (loaded first by index.html). Studio restarts itself whenever its code changes (node --watch), and the
   server is unreachable for a second or two. This file makes that invisible:
   1. fetch(): a GET that fails (network error or 5xx) is retried with a short backoff for about 10 s. While it is failing a calm
      bar says Studio is restarting; the bar goes away by itself on the first good answer. Writes (POST, PUT, DELETE) are never retried.
   2. A service worker answers a page load that fails during a restart with a small "restarting" page that reloads itself.
   3. A watchdog reloads a Viewport frame that came up blank (a failed load shows a browser error page, not our page).
   shortcut: retries cover GET only; a long-lived stream (EventSource) reconnects by the browser's own rules. */
(function () {
  const BACKOFF = [250, 500, 1000, 1500, 2000, 2000, 3000], sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let bar = null, fails = 0;
  function show(on) {
    if (window.top !== window) return;   // inside a frame the page around it shows the bar
    if (on && !bar) { bar = document.createElement('div'); bar.id = 'restartbar'; bar.setAttribute('role', 'status'); bar.setAttribute('aria-live', 'polite');
      bar.style.cssText = 'position:fixed;top:0;left:50%;transform:translateX(-50%);z-index:99999;background:#241b16;color:#efe3c8;border:1px solid #c9a227;border-top:0;border-radius:0 0 8px 8px;padding:6px 16px;font:500 13px "Segoe UI",sans-serif;box-shadow:0 6px 24px #000a';
      bar.textContent = 'Studio is restarting\u2026 back in a moment.'; (document.body || document.documentElement).appendChild(bar); }
    else if (!on && bar) { bar.remove(); bar = null; }
  }
  const realFetch = window.fetch.bind(window);
  window.fetch = async function (input, init) {
    const method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
    if (method !== 'GET') { try { return await realFetch(input, init); } catch (e) { show(true); setTimeout(() => show(false), 6000); throw e; } }
    let last;
    for (let i = 0; i <= BACKOFF.length; i++) {
      try { const r = await realFetch(input, init); if (r.status < 500 || i === BACKOFF.length) { if (r.status < 500) { fails = 0; show(false); } return r; } last = r; }
      catch (e) { if (init && init.signal && init.signal.aborted) throw e; last = e; }
      fails++; show(true);
      if (i < BACKOFF.length) await sleep(BACKOFF[i]);
    }
    if (last instanceof Error) throw last; return last;
  };
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  // blank-frame watchdog: only our own frames (/poc/, /factory.html)
  const tries = new WeakMap();
  setInterval(() => {
    for (const f of document.querySelectorAll('iframe')) {
      const src = f.getAttribute('src') || ''; if (!/^\/(poc\/|factory\.html)/.test(src)) continue;
      let blank = false; try { const d = f.contentDocument; blank = !d || !d.body || !d.body.children.length; } catch { blank = true; }
      const n = tries.get(f) || 0;
      if (blank && n < 12) { tries.set(f, n + 1); show(true); f.src = src.split('#')[0].replace(/[?&]_r=\d+/, '') + (src.includes('?') ? '&' : '?') + '_r=' + Date.now() + (src.includes('#') ? '#' + src.split('#')[1] : ''); }
      else if (!blank && n) { tries.set(f, 0); show(false); }
    }
  }, 2000);
})();
