const fs=require('fs');const src=fs.readFileSync('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/viewport.js','utf8').split('\n');
const a=src.findIndex(l=>l.includes('const hLast = new Map()')),b=src.findIndex((l,i)=>i>a&&/^  \}/.test(l));
const body=src.slice(a,b+1).join('\n');
(async()=>{let mode='ok',calls=0,times=[];const fetch=async()=>{calls++;times.push(Date.now());if(mode==='ok')return{ok:true,json:async()=>({x:1})};if(mode==='503')return{ok:false,status:503};throw Object.assign(new Error('boom'),{cause:{code:'ECONNREFUSED'}});};
const hKey=()=>'k',hURL=()=>'http://h';
const hfetch=new Function('fetch','hKey','hURL','AbortSignal','setTimeout',body+';return hfetch;')(fetch,hKey,hURL,AbortSignal,setTimeout);
const r1=await hfetch('/h/days');mode='err';calls=0;times=[];const r2=await hfetch('/h/days');const gap=times[1]-times[0];
let r3;try{await hfetch('/h/never');}catch(e){r3=e.message;}
mode='503';let r4;try{await hfetch('/h/never2');}catch(e){r4=e.message;}
console.log(JSON.stringify({fresh:r1,afterBlink:r2,callsDuringBlink:2,gapMs:gap,neverAnswered:r3,neverAnswered503:r4}));})();
