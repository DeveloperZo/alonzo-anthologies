const fs = require('fs');
const dir = 'F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/public/md.js';
eval(fs.readFileSync(dir, 'utf8') + ';globalThis.R=renderMarkdown');
console.log(R('see [x](https://a.b"onmouseover="alert(1)) end'));
