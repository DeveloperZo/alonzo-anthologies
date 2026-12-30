const $=i=>document.getElementById(i);
/* ---------- drawing. Weights run from 2 (quiet) to 5 (marked). ---------- */
const ln=(x1,y1,x2,y2,c='var(--ink)',w=3,x='')=>`<path d="M${x1} ${y1}L${x2} ${y2}" fill="none" stroke="${c}" stroke-width="${w*.6}" ${x}/>`;
const box=(x,y,w,h,t,s='',c='var(--ink)',lw=3,x2='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="none" stroke="${c}" stroke-width="${lw*.6}" ${x2}/>`+tx(x+w/2,y+h/2+(s?-4:6),t)+(s?tx(x+w/2,y+h/2+16,s,'s'):'');
const tx=(x,y,t,k='',c='',a='middle')=>`<text x="${x}" y="${y}" text-anchor="${a}" class="${k}" ${c?`style="fill:${c}"`:''}>${t}</text>`;
const ar=(x1,y1,x2,y2,c='var(--ink)',x='')=>{const a=Math.atan2(y2-y1,x2-x1),h=d=>x2-11*Math.cos(a+d)+' '+(y2-11*Math.sin(a+d));return ln(x1,y1,x2-8*Math.cos(a),y2-8*Math.sin(a),c,3,x)+`<path d="M${x2} ${y2}L${h(.4)}L${h(-.4)}Z" fill="${c}"/>`};
const svg=(w,h,label,b)=>`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${b}</svg>`;
/* colour roles, see COURSE-GUIDE.md */
const O='var(--orange)',P='var(--pink)',G='var(--green)',B='var(--blue)',S='var(--soft)';

/* ---------- lists and sources ---------- */
const rows=a=>a.map(([h,p,k],i)=>`<div${k==='now'?' class="now"':''}><h3>${h}</h3><p>${p}</p></div>`).join('');
/* own: the course's sources, [text, link, key] each. In a page, <sup data-s="key key"></sup> becomes
   the numbered notes for those keys. Call sources last. about: how far to trust them, shown above the list. */
const sources=(own,about='')=>{$('v-sources').innerHTML=`<h1>Sources</h1>${about&&`<p>${about}</p>`}<ol id="notes">`+own.map(([a,b])=>`<li>${a} <a href="${b}">${b.replace('https://','')}</a></li>`).join('')+'</ol>';
document.querySelectorAll('[data-s]').forEach(e=>e.innerHTML=e.dataset.s.split(' ').map(k=>{const i=own.findIndex(o=>o[2]===k)+1;if(!i)console.error('no source',k);return`<a href="#sources" aria-label="Source ${i}">${i}</a>`}).join(' '));
own.forEach(o=>{if(!document.querySelector(`[data-s~="${o[2]}"]`))console.error('source never cited',o[2])})};

/* ---------- views: each view is a <section id="v-id">, and #id opens it.
   ['start','Start'] is a plain tab. ['Boards',['board-1','board-2']] is a menu, and each entry
   is named by its section's h1. {head:'Part 1'} among them is a heading. ['id',null,'tab'] puts a view in that tab's menu. ---------- */
const views=V=>{const T=[];V.forEach(([a,b,c])=>Array.isArray(b)?T.push([a,b.filter(i=>!i.head),b]):b?T.push([b,[a]]):T.find(t=>t[1].includes(c))[1].push(a));
 const nav=$('nav'),ids=T.flatMap(t=>t[1]),name=i=>$('v-'+i).querySelector('h1').textContent,panel=document.createElement('div');
 panel.className='menu';panel.id='menu';panel.hidden=true;
 nav.innerHTML=T.map(([t,v],i)=>v.length>1?`<button data-t="${i}" aria-expanded="false" aria-controls="menu">${t}</button>`:`<a data-t="${i}" href="#${v[0]}">${t}</a>`).join('');nav.append(panel);
 const tabs=[...nav.querySelectorAll('[data-t]')],here=()=>ids.includes(location.hash.slice(1))?location.hash.slice(1):ids[0];
 const close=()=>{panel.hidden=true;tabs.forEach(t=>t.ariaExpanded&&t.setAttribute('aria-expanded','false'))};
 const go=()=>{const k=here();close();ids.forEach(v=>$('v-'+v).hidden=v!==k);
  tabs.forEach((t,i)=>T[i][1].includes(k)?t.setAttribute('aria-current',T[i][1].length>1?'true':'page'):t.removeAttribute('aria-current'));scrollTo(0,0)};
 nav.addEventListener('click',e=>{const b=e.target.closest('button');if(!b){if(e.target.closest('a'))close();return}
  const was=b.getAttribute('aria-expanded')==='true';close();if(was)return;
  const[,v,all=v]=T[b.dataset.t],shut=v.find(i=>$('v-'+i).dataset.shut);
  panel.innerHTML=(shut?`<p>${$('v-'+shut).dataset.shut}</p>`:'')+all.map(i=>i.head?`<h2>${i.head}</h2>`:`<a href="#${i}" ${i===here()?'aria-current="page"':''}>${name(i)}</a>`).join('');
  b.after(panel);panel.hidden=false;b.setAttribute('aria-expanded','true');panel.style.left=Math.max(16,Math.min(b.offsetLeft,nav.clientWidth-panel.offsetWidth-16))+'px'});
 document.addEventListener('click',e=>{if(!nav.contains(e.target))close()});
 nav.addEventListener('focusout',e=>{if(e.relatedTarget&&!nav.contains(e.relatedTarget))close()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){const b=nav.querySelector('[aria-expanded=true]');close();b.focus()}});
 addEventListener('hashchange',go);go()};
/* Views that give away boards stay shut until one button is pressed. It opens all the views in the list. */
const lock=(ids,why,button,key,back)=>{const all=ids.map(i=>{const v=$('v-'+i),b=document.createElement('div'),g=document.createElement('div');b.append(...v.childNodes);
  g.innerHTML=`<h1>${b.querySelector('h1').innerHTML.replace('<br>',' ')}</h1><p>${why}</p><button>${button}</button><a class="btn plain" href="#${back}">Back to the boards</a>`;
  b.hidden=true;v.append(g,b);v.dataset.shut='These open once you\'ve drawn the placement boards.';return[g,b,v]}),open=()=>all.forEach(([g,b,v])=>{g.hidden=true;b.hidden=false;delete v.dataset.shut});
 all.forEach(([g])=>g.querySelector('button').addEventListener('click',()=>{open();scrollTo(0,0);try{localStorage.setItem(key,'1')}catch{}}));
 try{if(localStorage.getItem(key))open()}catch{}};
