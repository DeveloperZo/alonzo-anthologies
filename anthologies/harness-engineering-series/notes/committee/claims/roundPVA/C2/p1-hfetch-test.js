// Runs the REAL hfetch source (lines 245-259 of vp_HEAD.js = HEAD viewport.js) against a local mock recorder. No live service touched.
const fs=require('fs'),path=require('path'),http=require('http'),os=require('os');
const L=fs.readFileSync(path.join(__dirname,'vp_HEAD.js'),'utf8').split('\n');
const src=L.slice(244,260).join('\n').replace(/\\}  const dayRange.*$/,'}');
const kd=fs.mkdtempSync(path.join(os.tmpdir(),'hk-'));fs.writeFileSync(path.join(kd,'viewport-history-key'),'testkey');
let mode='ok',hits=[];const srv=http.createServer((q,r)=>{hits.push(Date.now());
  if(mode==='ok'){r.setHeader('content-type','application/json');r.end(q.url.includes('arr')?'[1,2]':'{"a":1}');}else if(mode==='500'){r.statusCode=500;r.end('x');}else if(mode==='blink'){if(hits.length%2===1){r.statusCode=502;r.end('x');}else{r.setHeader('content-type','application/json');r.end('{"b":2}');}}});
srv.listen(0,async()=>{const port=srv.address().port;
  const keyFile=path.join(kd,'k');const hURL=()=>'http://127.0.0.1:'+port;
  const hfetch=new Function('fs','path','keyFile','hURL','fetch',src+'\nreturn hfetch;')(fs,path,keyFile,hURL,fetch);
  const out={};
  mode='500';hits=[];try{await hfetch('/never');out.neverAnswered='NO ERROR (unexpected)';}catch(e){out.neverAnswered='throws: '+e.message;out.neverHits=hits.length;}
  mode='ok';out.good=await hfetch('/h/x');out.goodArray=await hfetch('/h/arr');
  mode='500';hits=[];const t=Date.now();const s=await hfetch('/h/x');out.afterOutage={v:s,hits:hits.length,gapMs:hits[1]-hits[0]};
  try{await hfetch('/h/arr');out.arrayAfterOutage='served';}catch(e){out.arrayAfterOutage='THROWS (no stale fallback for array bodies): '+e.message;}
  try{await hfetch('/h/x?day=other');out.otherPath='served';}catch(e){out.otherPath='throws (stale is per exact path incl. query): '+e.message;}
  mode='blink';hits=[];out.blink=await hfetch('/h/blink');out.blinkHits=hits.length;
  console.log(JSON.stringify(out,null,1));srv.close();});

