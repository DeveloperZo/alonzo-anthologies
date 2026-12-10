const O='http://127.0.0.1:4492', D=encodeURIComponent('C:\\Users\\awill\\.kiro\\crew\\scratch\\34c6c5ff\\lab\\work');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const j=async(p,m='GET',b)=>{const r=await fetch(O+p+'?directory='+D,{method:m,headers:{'content-type':'application/json'},body:b?JSON.stringify(b):undefined});const t=await r.text();return {s:r.status,b:t}};
(async()=>{
 const sid=JSON.parse((await j('/session','POST',{title:'p2d'})).b).id;
 await j(`/session/${sid}/prompt_async`,'POST',{model:{providerID:'ollama',modelID:'habaneropowder-64k'},parts:[{type:'text',text:'RUN: echo pend4'}]});
 await sleep(3000); const pm=JSON.parse((await j('/permission')).b); console.log('pending',pm.map(p=>p.id));
 console.log('abort',JSON.stringify(await j(`/session/${sid}/abort`,'POST')));
 for(const w of [500,3000]){await sleep(w);console.log('after abort +'+w,JSON.stringify(await j('/permission')),JSON.stringify(await j('/session/status')));}
 console.log('reply to aborted',JSON.stringify(await j(`/permission/${pm[0].id}/reply`,'POST',{reply:'once'})));
 console.log('reply to nonexistent',JSON.stringify(await j(`/permission/per_doesnotexist/reply`,'POST',{reply:'once'})));
 const m=JSON.parse((await j(`/session/${sid}/message`)).b); console.log('tool states',JSON.stringify(m.flatMap(x=>x.parts).filter(p=>p.type==='tool').map(p=>({st:p.state.status,err:String(p.state.error||p.state.output||'').slice(0,60)}))));
 // second: reply twice
 const sid2=JSON.parse((await j('/session','POST',{title:'p2e'})).b).id;
 await j(`/session/${sid2}/prompt_async`,'POST',{model:{providerID:'ollama',modelID:'habaneropowder-64k'},parts:[{type:'text',text:'RUN: echo pend5'}]});
 await sleep(3000); const p2=JSON.parse((await j('/permission')).b);
 console.log('first reply',JSON.stringify(await j(`/permission/${p2[0].id}/reply`,'POST',{reply:'reject'})));
 console.log('second reply',JSON.stringify(await j(`/permission/${p2[0].id}/reply`,'POST',{reply:'once'})));
 await sleep(2000); console.log('final',JSON.stringify(await j('/permission')),JSON.stringify(await j('/session/status')));
})();

