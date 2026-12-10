const fs = require('fs'); const lab = 'C:\\Users\\awill\\.kiro\\crew\\scratch\\5987e6df\\labC2TB';
let t = fs.readFileSync(lab + '\\settings.json', 'utf8').replace(/^\uFEFF/, ''); const s = JSON.parse(t);
s.port = 4538; s.whlDir = 'C:\\sl'; s.baseFolders = [lab + '\\base'];
fs.writeFileSync(lab + '\\settings.json', JSON.stringify(s, null, 2)); console.log(JSON.stringify(s));
