// Private test of viewport.js hfetch/_stale logic (HEAD code, not the live server). Fake recorder on 127.0.0.1:49555, temp secrets dir.
const http=require('http'),fs=require('fs'),os=require('os'),path=require('path');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'vpt-'));fs.writeFileSync(path.join(tmp,'viewport-history-key'),'k');fs.writeFileSync(path.join(tmp,'habanero-api-key'),'k');
process.env.STUDIO_SECRETS_DIR=tmp;
let mode='ok',hits=0;
const srv=http.createServer((q,r)=>{hits++;const u=q.url;if(mode==='502'){r.statusCode=502;return r.end('x');}
  if(mode==='flaky'&&hits%2===1){r.statusCode=502;return r.end('x');}
  r.setHeader('content-type','application/json');
  if(u.startsWith('/h/days'))return r.end(JSON.stringify({days:['2026-12-09'],keepDays:30}));
  if(u.startsWith('/h/health'))return r.end(JSON.stringify({ok:true}));
  if(u.startsWith('/h/requests'))return r.end(JSON.stringify({requests:[]}));
  if(u.startsWith('/h/samples'))return r.end(JSON.stringify({samples:[]}));
  r.end('{}');}).listen(49555,async()=>{
  const S='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/';
  const vp=require(S+'viewport.js')({DATA:tmp,loadSettings:()=>({historyUrl:'http://127.0.0.1:49555'}),activeRuns:()=>[]});
  const call=async(p)=>{let out;const t=Date.now();await vp.history?.(p,new URL('http://x'+p),{},(res,code,body)=>{out={code,stale:body&&body._stale||null,ms:Date.now()-t,err:body&&body.error};});return out;};
  const R={};
  R.a_ok=await call('/api/viewport/history/days');
  mode='502';R.b_down_after_good=await call('/api/viewport/history/days');
  R.c_down_never_fetched_path=await call('/api/viewport/history/day?day=2026-12-07');
  mode='flaky';hits=0;R.d_flaky_first_fails_retry_ok=await call('/api/viewport/history/days');
  mode='ok';R.e_recovered=await call('/api/viewport/history/days');
  console.log(JSON.stringify(R,null,1));srv.close();process.exit(0);});
