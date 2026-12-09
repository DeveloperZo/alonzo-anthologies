// Run before and after every edit of the Viewport page or server: a syntax error here blanks the live Viewport (or stops node --watch).
const fs=require('fs'),vm=require('vm'),path=require('path');let bad=0;
const h=fs.readFileSync(path.join(__dirname,'..','public','poc','layers.html'),'utf8');
for(const m of h.matchAll(/<script>([\s\S]*?)<\/script>/g)){try{new vm.Script(m[1],{filename:'layers.html'});}catch(e){bad++;console.error('layers.html:',e.message);}}
for(const f of ['viewport.js','server.js','public/resilient.js','public/sw.js']){try{new vm.Script(fs.readFileSync(path.join(__dirname,'..',f),'utf8').replace(/^#!.*/,''),{filename:f});}catch(e){bad++;console.error(f+':',e.message);}}
console.log(bad?'SYNTAX ERRORS':'syntax ok');process.exit(bad?1:0);
