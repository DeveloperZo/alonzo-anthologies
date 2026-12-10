import json,re,sys,datetime
o=sys.argv[1]; M=1796709600
m=json.load(open(o+'/k6-meter.json',encoding='utf-8-sig'))
print('METER today',m['today'],'sum',m['today']['prompt']+m['today']['completion'],'attributed',m['attributed_today'],'att sum',m['attributed_today']['prompt']+m['attributed_today']['completion'],'direct',m['direct']['today'],'since',m['counting_server_since'])
t=open(o+'/k6-metrics.txt',encoding='utf-8-sig').read()
p=float(re.search(r'^llamacpp:prompt_tokens_total (\S+)',t,re.M).group(1)); g=float(re.search(r'^llamacpp:tokens_predicted_total (\S+)',t,re.M).group(1)); print('COUNTERS',p,g,p+g)
r=json.load(open(o+'/k6-rec.json',encoding='utf-8-sig'))['requests']
rp=sum(x['prompt'] or 0 for x in r); rg=sum(x['gen'] or 0 for x in r); print('RECORDER all',len(r),rp,rg,rp+rg)
nb=[x for x in r if x['how']!='backfill']; print('REC non-backfill',len(nb),sum(x['prompt'] or 0 for x in nb),sum(x['gen'] or 0 for x in nb))
# window since 18:20:40 
W=M+18*3600+20*60+40
w=[x for x in r if x['t1']>=W]; print('REC since 18:20:40',len(w),sum(x['prompt'] or 0 for x in w),sum(x['gen'] or 0 for x in w), 'min t1', datetime.datetime.fromtimestamp(min(x['t1'] for x in r)))
f=[json.loads(l) for l in open(o+'/k6-factory.jsonl') if l.strip()]
ft=[x for x in f if x['t1']>=M and 'prompt' in x]; print('FACTORY today',len(ft),sum(x['prompt'] for x in ft),sum(x['completion'] for x in ft))
fw=[x for x in ft if x['t1']>=W]; print('FACTORY since 18:20:40',len(fw),sum(x['prompt'] for x in fw),sum(x['completion'] for x in fw))
L=[json.loads(l) for l in open(o+'/k6-ledger.jsonl') if l.strip()]
lt=[x for x in L if x.get('day')=='2026-12-08' and not x.get('fix')]; print('LEDGER today',len(lt),sum(x.get('prompt',0) for x in lt),sum(x.get('gen',0) for x in lt),'fix gen',sum(x['gen'] for x in L if x.get('fix') and x.get('day')=='2026-12-08' ))
v=json.load(open(o+'/k6-viewport.json',encoding='utf-8-sig')); print('VIEWPORT observed', v['observed'], 'slots', len(v.get('slots',[])), 'keys', list(v)[:20])
fl=json.load(open(o+'/k6-flows.json',encoding='utf-8-sig')); print('FLOWS habanero route', [x for x in fl['routes'] if x['route']=='habaneropowder'])
