const $=i=>document.getElementById(i);
/* ---------- drawing. Weights run from 2 (quiet) to 5 (marked). ---------- */
const ln=(x1,y1,x2,y2,c='var(--ink)',w=3,x='')=>`<path d="M${x1} ${y1}L${x2} ${y2}" fill="none" stroke="${c}" stroke-width="${w*.6}" ${x}/>`;
const box=(x,y,w,h,t,s='',c='var(--ink)',lw=3,x2='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="none" stroke="${c}" stroke-width="${lw*.6}" ${x2}/>`+tx(x+w/2,y+h/2+(s?-4:6),t)+(s?tx(x+w/2,y+h/2+16,s,'s'):'');
const tx=(x,y,t,k='',c='',a='middle')=>`<text x="${x}" y="${y}" text-anchor="${a}" class="${k}" ${c?`style="fill:${c}"`:''}>${t}</text>`;
const ar=(x1,y1,x2,y2,c='var(--ink)',x='')=>{const a=Math.atan2(y2-y1,x2-x1),h=d=>x2-11*Math.cos(a+d)+' '+(y2-11*Math.sin(a+d));return ln(x1,y1,x2-8*Math.cos(a),y2-8*Math.sin(a),c,3,x)+`<path d="M${x2} ${y2}L${h(.4)}L${h(-.4)}Z" fill="${c}"/>`};
const svg=(w,h,label,b)=>`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${b}</svg>`;
/* colour roles, see COURSE-GUIDE.md */
const O='var(--orange)',P='var(--pink)',G='var(--green)',B='var(--blue)',S='var(--soft)';

/* ---------- text every course shares ---------- */
const rows=a=>a.map(([h,p,k],i)=>`<div${k==='now'?' class="now"':''}><h3>${h}</h3><p>${p}</p></div>`).join('');
const sitting=()=>rows([
['Draw first','Work without references. Allow roughly eight minutes a board, or longer if it needs it, and mark the point where you got stuck.'],
['Record your confidence','Put a number from 0 to 100 beside each answer. A confident error needs different treatment from a lucky guess.'],
['Post the photos','Use this course\'s thread. Leave your corrections visible, because they show the reasoning.'],
['Get your route','The reply covers what each board shows, where the design would fail first, and which parts of the course are worth your time.']]);
const routes=()=>rows([
['Everything clear','Go straight to the check. Read the lesson only if the check finds a gap.'],
['One gap','Start at the section your marks name, then do the problems for it.'],
['More than one gap','The whole lesson and all its problems.'],
['Confident, and wrong','Start with a case where the belief fails, then read the lesson.']])
+'<p style="margin-top:14px">A passed check returns after a week, then three to five weeks later, confident mistakes first.</p>';
/* own: the course's sources, [text, link, key] each. They come first in the numbering.
   In a page, <sup data-s="key key"></sup> becomes the numbered notes for those keys. Call evidence last.
   about: one or two sentences on how far to trust them, shown above the list. */
const evidence=(own=[],about='')=>{const n=i=>`<sup><a href="#evidence">${i+own.length}</a></sup>`;
$('v-evidence').innerHTML=`<h1>Why it works this way</h1><p>Most steps come from methods tested on learners. Each result has a limit.</p><div class="steps">`+rows([
['See the whole first',`Students shown 112 words in labeled groups recalled 73 on the first try. Shown the same words scrambled, others recalled about 21.${n(10)} Lessons that open with an overview show a general benefit, though studies differ in what counts as one.${n(11)}`],
['One idea at a time',`Material split into meaningful segments was remembered and applied better, across 56 investigations.${n(12)}`],
['Try before the lesson',`Problem first, teaching second, beat the reverse in a review of 53 studies (g = 0.36).${n(1)} It didn't help second to fifth graders.`],
['Draw from memory',`Practice tests beat rereading (g = 0.51).${n(2)} The gain can carry over to new questions (d = 0.40), though not always.${n(3)}`],
['Say why',`Explaining it to yourself helped across 64 studies (g = 0.55).${n(4)} Some of that may be extra time spent.`],
['Draw, then compare',`Drawing beats reading alone. Against a good picture you're handed, results are mixed.${n(5)}`],
['Marks you can use',`Feedback about the task and your approach helps more than praise. Results vary widely.${n(6)}`],
['Fit the next lesson',`In a few small studies, choosing the next step from a quick test beat a fixed order (0.46 to 0.58).${n(7)}`],
['Come back to it',`Family doctors and residents, retested on questions they'd missed, got 62% right after two repeats, 52% after one and 43% after none.${n(9)} For facts kept a year, a gap of three to five weeks worked best.${n(8)}`]])
+`</div><h2>What hasn't been shown</h2><p>Nobody has tested this whole loop. The doctors come closest to experienced engineers, and that trial tested medical knowledge, not design. The one-week return is a judgment. The numbers can't be ranked, because each compares against something different. Writing how sure you are is this course's own choice.</p><h2>Sources</h2>${about&&`<p>${about}</p>`}<ol id="notes">`
+own.concat([
['Sinha and Kapur, "When Problem Solving Followed by Instruction Works", 2021. Abstract read.','https://ouci.dntb.gov.ua/works/4KnMgZq7'],
['Adesope, Trevisan and Sundararajan, "Rethinking the Use of Tests", 2017.','https://education.wsu.edu/documents/2018/01/rethinking-use-tests.pdf/'],
['Pan and Rickard, "Transfer of Test-Enhanced Learning", 2018.','https://sc-pan.github.io/pdf/PR_2018.pdf'],
['Bisra and others, "Inducing Self-Explanation: a Meta-Analysis", 2018. Read in the British Psychological Society\'s summary.','https://www.bps.org.uk/research-digest/self-explanation-powerful-learning-technique-according-meta-analysis-64-studies'],
['Fiorella and Zhang, "Drawing Boundary Conditions for Learning by Drawing", 2018. Abstract read.','https://ecrhub.org/publications/drawing-boundary-conditions-learning-drawing'],
['Wisniewski, Zierer and Hattie, "The Power of Feedback Revisited", 2020.','https://pmc.ncbi.nlm.nih.gov/articles/PMC6987456'],
['Kalyuga, "Expertise Reversal Effect and Its Implications for Learner-Tailored Instruction", 2007.','https://www.uky.edu/~gmswan3/EDC608/Kalyuga2007_Article_ExpertiseReversalEffectAndItsI.pdf'],
['Cepeda and others, "Spacing Effects in Learning: A Temporal Ridgeline of Optimal Retention", 2008. Abstract read.','https://pubmed.ncbi.nlm.nih.gov/19076480/'],
['"The Effect of Spaced Repetition on Learning and Knowledge Transfer in a Large Cohort of Practicing Physicians", Academic Medicine, 2025. Abstract read.','https://pubmed.ncbi.nlm.nih.gov/39250798/'],
['Bower, Clark, Lesgold and Winzenz, "Hierarchical Retrieval Schemes in Recall of Categorized Word Lists", 1969. Experiment 1, two groups of eight students.','https://peda.net/p/Markus%20Lajunen/pmp3/internal-assessment/fofia/hrsirocwl2:file/download/00109652ad8078fc66e2ed29f4a97803f8cf5242/Bower1969.pdf'],
['Mahar, "Thirty Years After Ausubel: An Updated Meta-Analysis of Advance Organizer Research", 1992. A dissertation. Abstract read.','https://www.ideals.illinois.edu/items/20405'],
['Rey and others, "A Meta-Analysis of the Segmenting Effect", 2019. Abstract read.','https://is.mpg.de/publications/rey2018segmenting']
]).map(([a,b])=>`<li>${a} <a href="${b}">${b.replace('https://','')}</a></li>`).join('')+'</ol>';
document.querySelectorAll('[data-s]').forEach(e=>e.innerHTML=e.dataset.s.split(' ').map(k=>{const i=own.findIndex(o=>o[2]===k)+1;if(!i)console.error('no source',k);return`<a href="#evidence">${i}</a>`}).join(' '))};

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
/* A lesson that answers a board stays shut until its button is pressed. */
const gate=(shut,body,button,key)=>{const open=()=>{$(shut).hidden=true;$(body).hidden=false};
 $(button).addEventListener('click',()=>{open();scrollTo(0,0);try{localStorage.setItem(key,'1')}catch{}});
 try{if(localStorage.getItem(key))open()}catch{}};
/* Views that give away boards stay shut until one button is pressed. It opens all the views in the list. */
const lock=(ids,why,button,key,back)=>{const all=ids.map(i=>{const v=$('v-'+i),b=document.createElement('div'),g=document.createElement('div');b.append(...v.childNodes);
  g.innerHTML=`<h1>${b.querySelector('h1').innerHTML.replace('<br>',' ')}</h1><p>${why}</p><button>${button}</button><a class="btn plain" href="#${back}">Back to the boards</a>`;
  b.hidden=true;v.append(g,b);v.dataset.shut='These open once the placement boards are photographed.';return[g,b,v]}),open=()=>all.forEach(([g,b,v])=>{g.hidden=true;b.hidden=false;delete v.dataset.shut});
 all.forEach(([g])=>g.querySelector('button').addEventListener('click',()=>{open();scrollTo(0,0);try{localStorage.setItem(key,'1')}catch{}}));
 try{if(localStorage.getItem(key))open()}catch{}};
