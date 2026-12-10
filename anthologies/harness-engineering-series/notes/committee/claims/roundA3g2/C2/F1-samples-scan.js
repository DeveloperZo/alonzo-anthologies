const fs = require('fs'), os = require('os'), path = require('path');
const k = fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', 'viewport-history-key'), 'utf8').trim();
(async () => {
  const r = await fetch('http://100.99.221.23:4390/h/samples?day=2026-12-08&step=1', { headers: { authorization: 'Bearer ' + k } });
  const j = await r.json(); const s = j.samples; console.log('now', new Date().toISOString(), 'rows', s.length, 'cols', j.cols.join(','));
  let dupT = 0, dupRow = 0, back = [], gaps5 = 0; const seen = new Set();
  for (let i = 0; i < s.length; i++) {
    const key = s[i].join('|'); if (seen.has(key)) dupRow++; seen.add(key);
    if (i) { if (s[i][0] === s[i - 1][0]) dupT++; if (s[i][0] - s[i - 1][0] > 5) gaps5++;
      if (s[i][1] < s[i - 1][1] || s[i][2] < s[i - 1][2]) back.push([new Date(s[i][0] * 1000).toISOString(), s[i - 1][1], s[i][1], s[i - 1][2], s[i][2]]); }
  }
  console.log('duplicate timestamps', dupT, 'identical rows (incl. idle repeats)', dupRow, 'gaps>5s', gaps5, 'counter decreases', back.length);
  console.log(JSON.stringify(back.slice(0, 5)));
  console.log('first', new Date(s[0][0] * 1000).toISOString(), 'last', new Date(s[s.length - 1][0] * 1000).toISOString());
})();
