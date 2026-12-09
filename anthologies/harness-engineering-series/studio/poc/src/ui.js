'use strict';
/* Shared shell: scenario buttons, speed control, SIMULATED badge, stage loop with 1600x900 logical canvas. */
const UI = (() => {
  const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(2) + ' M' : n >= 1e4 ? Math.round(n / 1e3) + ' k' : n >= 1e3 ? (n / 1e3).toFixed(1) + ' k' : Math.round(n) + '';
  const fmtN = n => Math.round(n).toLocaleString('en-US');
  function controls(s, theme) {
    const bar = document.createElement('div'); bar.id = 'ctl';
    bar.innerHTML = '<span id="sim">SIMULATED</span>' +
      Object.entries(s.SCENARIOS).filter(([k]) => !s.visible || s.visible.includes(k)).map(([k, v], i) => `<button data-sc="${k}" title="key ${i + 1}">${v.label}</button>`).join('') +
      '<span class="sep"></span><span class="lbl">speed</span>' + [.5, 1, 2, 4, 8].map(x => `<button data-sp="${x}">${x}x</button>`).join('') +
      '<button id="pz" title="space">pause</button>';
    document.body.appendChild(bar);
    const sync = () => {
      bar.querySelectorAll('[data-sc]').forEach(b => b.classList.toggle('on', b.dataset.sc === s.scenario));
      bar.querySelectorAll('[data-sp]').forEach(b => b.classList.toggle('on', +b.dataset.sp === s.speed));
      bar.querySelector('#pz').textContent = s.paused ? 'resume' : 'pause';
    };
    bar.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.sc) s.set(b.dataset.sc); else if (b.dataset.sp) s.speed = +b.dataset.sp; else if (b.id === 'pz') s.paused = !s.paused; sync();
    });
    addEventListener('keydown', e => {
      const k = Object.keys(s.SCENARIOS)[+e.key - 1]; if (k) s.set(k); else if (e.key === ' ') { s.paused = !s.paused; e.preventDefault(); }
      else if (e.key === '+') s.speed = Math.min(8, s.speed * 2); else if (e.key === '-') s.speed = Math.max(.5, s.speed / 2); sync();
    });
    sync(); return sync;
  }
  function run(canvas, s, draw) {
    const ctx = canvas.getContext('2d'); let W = 1600, H = 900, k = 1, ox = 0, oy = 0, frames = 0, last = performance.now();
    function fit() {
      const dpr = window.devicePixelRatio || 1, w = innerWidth, h = innerHeight - 56; canvas.width = w * dpr; canvas.height = h * dpr; canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      k = Math.min(w / W, h / H); ox = (w - W * k) / 2; oy = (h - H * k) / 2; ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * ox, dpr * oy);
    }
    addEventListener('resize', fit); fit();
    function frame(now) {
      const dt = Math.min(.05, (now - last) / 1000); last = now; frames++;
      s.step(dt); const dpr = window.devicePixelRatio || 1;
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = draw.pageBg || '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); draw(ctx, W, H, s.t, dt); ctx.restore();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    window.__poc = { sim: s, frames: () => frames, pt: (cx, cy) => [(cx - ox) / k, (cy - oy) / k] };
  }
  const T = (c, str, x, y, size, col, al, wt, font) => { c.font = `${wt || 400} ${size}px ${font || '"Segoe UI",system-ui,Arial,sans-serif'}`; c.fillStyle = col; c.textAlign = al || 'left'; c.textBaseline = 'alphabetic'; c.fillText(str, x, y); };
  const RR = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
  /* point at fraction f (0..1) along polyline */
  function along(pts, f) {
    f = Math.max(0, Math.min(1, f)); let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
    let d = f * L; for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const u = seg[i] ? d / seg[i] : 0; return [lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u)]; } d -= seg[i]; }
    return pts[pts.length - 1];
  }
  /* smooth a request's drawn position toward its target; returns [x,y] */
  function glide(r, tx, ty, dt, speed) {
    if (r.vx == null) { r.vx = tx; r.vy = ty; } const a = 1 - Math.exp(-(speed || 9) * dt); r.vx += (tx - r.vx) * a; r.vy += (ty - r.vy) * a; return [r.vx, r.vy];
  }
  return { fmt, fmtN, controls, run, T, RR, lerp, ease, along, glide };
})();
