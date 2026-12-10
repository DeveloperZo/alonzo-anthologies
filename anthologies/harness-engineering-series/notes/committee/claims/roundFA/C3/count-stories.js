const fs=require('fs'),F='F:/Programming/williams-home-library/Factory/';
const rd=p=>fs.readFileSync(p,'utf8').split('\n').filter(x=>x.trim()).map(x=>JSON.parse(x));
let T={};
for(const s of ['entitlements-relational','M-MONO-016-s1']){const ev=rd(F+'packets/'+s+'/events.jsonl');const c={};let tin=0,tout=0,exTok=0;
 for(const e of ev){const k=e.step+'/'+e.result;c[k]=(c[k]||0)+1;if(e.step==='execute'){tin+=e.tokens_in||0;tout+=e.tokens_out||0}}
 console.log(s,'lines',ev.length);console.log(JSON.stringify(c));console.log('execute tokens in/out',tin,tout,tin+tout);
 const nt=ev.filter(e=>e.tokens_in!=null).map(e=>e.step);console.log('lines with tokens_in non-null by step',JSON.stringify(nt.reduce((a,k)=>(a[k]=(a[k]||0)+1,a),{})));
 const vf=ev.filter(e=>e.step==='verify');console.log('verify rows',JSON.stringify(vf.map(e=>[e.item,e.attempt,e.result,e.passed,e.failed,e.total])));
 console.log('last2',JSON.stringify(ev.slice(-2)));}
