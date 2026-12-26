// Writes shared/course.css and shared/course.js into every course page, so each page
// stays one file that opens from disk or as an artifact.
// Usage: node sync.mjs           write
//        node sync.mjs --check   list what is out of date, change nothing
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url)), check = process.argv.includes('--check');
let bad = 0;
for (const d of fs.readdirSync(root)) {
  const page = path.join(root, d, 'index.html');
  if (!fs.existsSync(page)) continue;
  const old = fs.readFileSync(page, 'utf8'); let now = old;
  for (const f of ['course.css', 'course.js']) {
    const a = `/* shared/${f}: start */\n`, z = `/* shared/${f}: end */`, i = now.indexOf(a), j = now.indexOf(z);
    if (i < 0 || j < i) { console.log(`${d}: no markers for ${f}`); bad++; continue; }
    now = now.slice(0, i + a.length) + fs.readFileSync(path.join(root, 'shared', f), 'utf8').trimEnd() + '\n' + now.slice(j);
  }
  if (now === old) console.log(`${d}: up to date`);
  else if (check) { console.log(`${d}: out of date, run node sync.mjs`); bad++; }
  else { fs.writeFileSync(page, now); console.log(`${d}: written`); }
}
process.exitCode = bad ? 1 : 0;
