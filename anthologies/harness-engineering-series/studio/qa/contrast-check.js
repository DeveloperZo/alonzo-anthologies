// Contrast estimate for every visible text element in the Viewport frame: text colour (with ancestor opacity) against #1f1713, the darkest card tone.
// Estimate, not axe: gradients and glows are not sampled. WCAG AA wants 4.5:1 below 18 px.
const fs=require('fs'),os=require('os'),path=require('path');process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(__dirname,'..','.browsers');
const {chromium}=require(path.join(__dirname,'..','node_modules','playwright'));const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
(async()=>{const b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
const p=await (await b.newContext({storageState:st,viewport:{width:1600,height:1000}})).newPage();await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(5000);const f=p.frames().find(x=>/layers\.html/.test(x.url()));
const out=await f.evaluate(()=>{const BG=[0x1f,0x17,0x13],lum=c=>{const a=c.map(v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)});return .2126*a[0]+.7152*a[1]+.0722*a[2];};
const res=[];for(const e of document.querySelectorAll('body *')){if(!e.childNodes.length||![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;if(!e.getClientRects().length)continue;const cs=getComputedStyle(e);if(cs.visibility==='hidden'||e.closest('button'))continue;
 const m=cs.color.match(/[\d.]+/g).map(Number);let a=m[3]===undefined?1:m[3];for(let n=e;n&&n!==document.body;n=n.parentElement)a*=parseFloat(getComputedStyle(n).opacity);
 const fg=[0,1,2].map(i=>m[i]*a+BG[i]*(1-a)),L1=lum(fg),L2=lum(BG),r=(Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05);
 res.push({r:Math.round(r*100)/100,px:parseFloat(cs.fontSize),t:e.textContent.trim().slice(0,28),sel:e.tagName.toLowerCase()+(e.className&&typeof e.className==='string'?'.'+e.className.split(' ')[0]:'')+(e.id?'#'+e.id:'')});}
return res;});
const bad=out.filter(x=>x.r<(x.px>=18?3:4.5));const by={};for(const x of bad){const k=x.sel;(by[k]=by[k]||{n:0,min:99,px:x.px,ex:x.t});by[k].n++;by[k].min=Math.min(by[k].min,x.r);}
console.log(JSON.stringify({checked:out.length,below:bad.length,worst:Object.entries(by).sort((a,b)=>a[1].min-b[1].min).slice(0,18)},null,0).replace(/\],\[/g,'],\n['));await b.close();})();
