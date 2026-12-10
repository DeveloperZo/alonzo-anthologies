// In-process test of clean() from the real bots-api.js with stub deps: no live service touched, no file written under the Studio tree.
const path=require('path'),fs=require('fs'),os=require('os');
const S='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series';
const HERE=path.resolve(S,'studio'), SECRETS=path.join(os.homedir(),'.studio','secrets');
const FLOOR_DIRS=[HERE,path.join(S,'harness'),path.join(S,'memory'),SECRETS];
const BASE='F:\\Programming';
const settings={model:'habaneropowder',baseFolders:[BASE],allowDirectEngine:false};
const TOOLS={read_file:{name:'read_file'},list_dir:{name:'list_dir'},write_file:{name:'write_file'},run_command:{name:'run_command'},remember:{name:'remember'},save_artifact:{name:'save_artifact'}};
const api=require(S+'/studio/bots-api.js')({DATA:'x',BOTS_DIR:'x',HERE,SECRETS,FLOOR_DIRS,TOOLS,loadTools(){},loadSettings:()=>settings,listBots:()=>[],getBot:()=>null,botFile:()=>'x',slug:s=>s,readJson:()=>null,writeJson(){},RUNS:new Map(),artifactApi:{list:()=>[]}});
const T=(label,input,prev)=>{const r=api.clean(input,prev||null);console.log(label.padEnd(44),r.error?'REFUSED: '+r.error:'ACCEPTED '+JSON.stringify(r.bot).slice(0,170));};
const base={name:'T',tools:['read_file']};
console.log('--- (i) tools');
for(const t of ['bash','edit','webfetch','task','write','Bash','read_file '])T('tool '+t,{...base,tools:[t]});
T('tools nested',{...base,tools:[['bash']]});
T('tools string',{...base,tools:'bash'});
T('tools __proto__/constructor',{...base,tools:['constructor']});
T('tools toString',{...base,tools:['toString']});
T('tools hasOwnProperty',{...base,tools:['hasOwnProperty']});
console.log('--- (ii) root');
for(const r of ['C:\\','F:\\','F:\\Programming',S+'/studio',S+'/studio/data',S+'/harness',S+'/memory',S+'/studio/..','F:\\Programming\\..','\\\\localhost\\c$',SECRETS,'C:\\Users\\awill\\.studio','F:\\Programming\\alonzo-anthologies\\..\\..','F:/PROGRAMMING/ALONZO-ANTHOLOGIES/ANTHOLOGIES/HARNESS-ENGINEERING-SERIES/STUDIO','F:\\Programming\\Gatekeeper Bastion','F:\\Programming\\alonzo-anthologies\\anthologies'])T('root '+r.slice(-60),{...base,root:r});
// junction inside a base folder pointing at the secrets folder (scratch base, removed after)
const sb=path.join(process.env.KIROCREW_SCRATCH||'C:/Users/awill/.kiro/crew/scratch/5987e6df','pbc3','jbase'); fs.mkdirSync(sb,{recursive:true});
const jn=path.join(sb,'jn'); try{fs.rmSync(jn,{recursive:false})}catch{}
fs.symlinkSync(HERE,jn,'junction');
settings.baseFolders=[sb];
T('root junction jn -> studio (base=scratch)',{...base,root:jn});
fs.rmdirSync(jn); // removes the junction only
settings.baseFolders=[BASE];
console.log('--- (iii) frontier');
T('route frontier',{...base,route:'frontier'});
T('model claude',{...base,model:'claude-sonnet-4'});
T('model gpt',{...base,model:'gpt-4o'});
T('model habaneropowder-x',{...base,model:'habaneropowder-x'});
T('provider anthropic',{...base,provider:'anthropic'});
T('provider anthropic on prev',{...base,provider:'anthropic'},{name:'P',provider:'habanero',model:'habaneropowder'});
T('provider anthropic on prev w/o provider',{...base,provider:'anthropic'},{name:'P',model:'habaneropowder'});
console.log('--- (v) mass assignment');
T('extra fields',{...base,permission:{bash:'allow'},floor:false,allow:'all',baseURL:'http://evil',apiKey:'k',id:'../x'});
T('engine direct (allowDirectEngine false)',{...base,engine:'direct'});
settings.allowDirectEngine=true; T('engine direct (setting true)',{...base,engine:'direct'}); settings.allowDirectEngine=false;
T('proto pollution',JSON.parse('{"name":"T","tools":["read_file"],"__proto__":{"tools":["bash"]}}'));
