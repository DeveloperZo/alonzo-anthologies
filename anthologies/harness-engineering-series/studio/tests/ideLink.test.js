// node tests/ideLink.test.js  -> prints "ideLink: 6 passed" or throws.
const assert = require('assert');
const { ideLink, absPath } = require('../public/ideLink.js');
let n = 0; const t = (a, b) => { assert.strictEqual(a, b); n++; };
t(ideLink('F:\\a b\\c.js', 12), 'vscode://file/F:/a%20b/c.js:12');
t(ideLink('F:\\a b\\c.js', 12, 'kiro'), 'kiro://file/F:/a%20b/c.js:12');
t(ideLink('/home/u/x#1.md'), 'vscode://file/home/u/x%231.md');
t(ideLink(''), '');
t(absPath('F:\\repo', 'src/a.js'), 'F:\\repo\\src\\a.js');
t(absPath('F:\\repo', 'C:\\other\\b.js'), 'C:\\other\\b.js');
console.log(`ideLink: ${n} passed`);
