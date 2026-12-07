// Rewrite public/version.json so every open Studio tab reloads within 2 s (see public/livereload.js).
const fs = require('fs'), path = require('path');
fs.writeFileSync(path.join(__dirname, '..', 'public', 'version.json'), JSON.stringify({ v: new Date().toISOString() }) + '\n');
console.log('bumped');
