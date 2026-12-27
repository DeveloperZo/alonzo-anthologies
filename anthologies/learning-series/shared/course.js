const $=i=>document.getElementById(i);
/* ---------- marker drawing ---------- */
let seed=7;const j=n=>{seed=(seed*16807)%2147483647;return(seed/2147483647-.5)*2*n};
const ln=(x1,y1,x2,y2,c='var(--ink)',w=3,x='')=>`<path d="M${x1+j(1.5)} ${y1+j(1.5)}Q${(x1+x2)/2+j(3)} ${(y1+y2)/2+j(3)} ${x2+j(1.5)} ${y2+j(1.5)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${x}/>`;
const box=(x,y,w,h,t,s='',c='var(--ink)',lw=3,x2='')=>ln(x,y,x+w,y,c,lw,x2)+ln(x+w,y-2,x+w,y+h,c,lw,x2)+ln(x+w+2,y+h,x,y+h,c,lw,x2)+ln(x,y+h+2,x,y-1,c,lw,x2)+tx(x+w/2,y+h/2+(s?-3:7),t)+(s?tx(x+w/2,y+h/2+19,s,'s'):'');
const tx=(x,y,t,k='',c='',a='middle')=>`<text x="${x}" y="${y}" text-anchor="${a}" class="${k}" ${c?`style="fill:${c}"`:''}>${t}</text>`;
const ar=(x1,y1,x2,y2,c='var(--ink)',x='')=>{const a=Math.atan2(y2-y1,x2-x1),h=d=>[x2-13*Math.cos(a+d),y2-13*Math.sin(a+d)];const[p,q]=[h(.5),h(-.5)];return ln(x1,y1,x2,y2,c,3,x)+ln(x2,y2,...p,c)+ln(x2,y2,...q,c)};
const svg=(w,h,label,b)=>`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${b}</svg>`;
/* colour roles, see COURSE-GUIDE.md */
const O='var(--orange)',P='var(--pink)',G='var(--green)',B='var(--blue)',S='var(--soft)';

/* ---------- text every course shares ---------- */
const rows=a=>a.map(([h,p,k],i)=>`<div${k==='now'?' class="now"':''}><h3>${h}</h3><p>${p}</p></div>`).join('');
const sitting=()=>rows([
['Draw first','Nothing looked up. Eight minutes a board is a rough guide, so take longer if you need it. Mark where you got stuck.'],
['Say how sure you are','A number from 0 to 100 beside each answer. Sure and wrong needs a different lesson from right but guessing.'],
['Post the photos','In this course\'s thread. Leave the crossings-out in.'],
['Get your route','You hear what each board shows and where it would break first, and which parts of the course to read.']]);
const routes=()=>rows([
['Everything clear','Go straight to the lesson\'s check. Read the lesson only if the check finds a gap.'],
['One gap','Start at the section your marks name, then do the problems for it.'],
['More than one gap','The whole lesson and all its problems.'],
['Sure, and wrong','You first get a case where that belief fails. Then the lesson.']])
+'<p style="margin-top:14px">A passed check returns after a week, then three to five weeks later, confident mistakes first.</p>';
/* own: the course's sources, [text, link, key] each. They come first in the numbering.
   In a page, <sup data-s="key key"></sup> becomes the numbered notes for those keys. Call evidence last.
   about: one or two sentences on how far to trust them, shown above the list. */
const evidence=(own=[],about='')=>{const n=i=>`<sup><a href="#evidence">${i+own.length}</a></sup>`;
$('v-evidence').innerHTML=`<h1>Why it works this way</h1><p>Most steps come from methods tested on learners. Each result has a limit.</p><div class="steps">`+rows([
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
['"The Effect of Spaced Repetition on Learning and Knowledge Transfer in a Large Cohort of Practicing Physicians", Academic Medicine, 2025. Abstract read.','https://pubmed.ncbi.nlm.nih.gov/39250798/']
]).map(([a,b])=>`<li>${a} <a href="${b}">${b.replace('https://','')}</a></li>`).join('')+'</ol>';
document.querySelectorAll('[data-s]').forEach(e=>e.innerHTML=e.dataset.s.split(' ').map(k=>{const i=own.findIndex(o=>o[2]===k)+1;if(!i)console.error('no source',k);return`<a href="#evidence">${i}</a>`}).join(' '))};

/* ---------- views: [[id, tab name, parent], ...], each a <section id="v-id">.
   A null name means no tab: the view opens from a link and marks its parent's tab. ---------- */
const views=V=>{$('nav').innerHTML=V.filter(v=>v[1]).map(([k,t])=>`<a href="#${k}">${t}</a>`).join('');
 const go=()=>{const v=V.find(v=>v[0]===location.hash.slice(1))||V[0],k=v[0],tab=v[1]?k:v[2];
  V.forEach(([v])=>$('v-'+v).hidden=v!==k);
  document.querySelectorAll('#nav a').forEach(a=>{const c=a.hash==='#'+tab;c?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');if(c)$('nav').scrollLeft=a.offsetLeft-$('nav').clientWidth/2+a.offsetWidth/2});
  scrollTo(0,0)};
 addEventListener('hashchange',go);go()};
/* A lesson that answers a board stays shut until its button is pressed. */
const gate=(shut,body,button,key)=>{const open=()=>{$(shut).hidden=true;$(body).hidden=false};
 $(button).addEventListener('click',()=>{open();scrollTo(0,0);try{localStorage.setItem(key,'1')}catch{}});
 try{if(localStorage.getItem(key))open()}catch{}};
/* Views that give away boards stay shut until one button is pressed. It opens all the views in the list. */
const lock=(ids,why,button,key,back)=>{const all=ids.map(i=>{const v=$('v-'+i),b=document.createElement('div'),g=document.createElement('div');b.append(...v.childNodes);
  g.innerHTML=`<h1>${b.querySelector('h1').innerHTML.replace('<br>',' ')}</h1><p>${why}</p><button>${button}</button><a class="btn plain" href="#${back}">Back to the boards</a>`;
  b.hidden=true;v.append(g,b);return[g,b]}),open=()=>all.forEach(([g,b])=>{g.hidden=true;b.hidden=false});
 all.forEach(([g])=>g.querySelector('button').addEventListener('click',()=>{open();scrollTo(0,0);try{localStorage.setItem(key,'1')}catch{}}));
 try{if(localStorage.getItem(key))open()}catch{}};
