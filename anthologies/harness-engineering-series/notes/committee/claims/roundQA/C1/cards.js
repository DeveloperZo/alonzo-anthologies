const fs = require('fs'), os = require('os'), path = require('path');
const key = fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', 'studio-key-4321'), 'utf8').trim();
const runs = 'F:\\Programming\\williams-home-library\\Factory\\runs';
const ids = fs.readdirSync(runs, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
const PAT = [/[A-Za-z]:[\\/]/, /\\\\[^\s]/, /\\Users\\|\/Users\/|\/home\//i, /(^|[\s"'(=:])\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.\/-]+/, /Programming/i];
(async () => {
  const res = { total: ids.length, ok: 0, s404: 0, other: [], hits: [], shapes: {}, withDiff: 0, rawPathsInSources: 0, time: new Date().toISOString() };
  for (const id of ids) {
    const r = await fetch('http://127.0.0.1:4321/api/factory/card?id=' + encodeURIComponent(id), { headers: { 'x-studio-key': key } }); const t = await r.text();
    if (r.status === 404) { res.s404++; continue; } if (r.status !== 200) { res.other.push({ id, s: r.status, t: t.slice(0, 80) }); continue; }
    res.ok++; const j = JSON.parse(t); const sh = Object.keys(j).join(','); res.shapes[sh] = (res.shapes[sh] || 0) + 1; if (j.diff) res.withDiff++;
    const jj = { ...j, diff: undefined }; const s = JSON.stringify(jj);
    for (const p of PAT) if (p.test(s)) res.hits.push({ id, re: String(p), snip: s.slice(Math.max(0, s.search(p) - 40), s.search(p) + 100) });
    if (j.judge) { const jk = Object.keys(j.judge).join(','); res.shapes['judge:' + jk] = (res.shapes['judge:' + jk] || 0) + 1; }
    // does the raw source have a path (so redaction was exercised)?
    try { const raw = fs.readFileSync(path.join(runs, id, 'result.json'), 'utf8'); if (/[A-Za-z]:\\\\|[A-Za-z]:\//.test(raw)) res.rawPathsInSources++; } catch {}
  }
  fs.writeFileSync(process.argv[2], JSON.stringify(res, null, 1)); console.log(JSON.stringify({ ...res, hits: res.hits.slice(0, 5) }));
})();
