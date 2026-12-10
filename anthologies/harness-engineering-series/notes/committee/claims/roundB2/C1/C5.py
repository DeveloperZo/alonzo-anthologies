import json,sys
o=sys.argv[1]; E=int(sys.argv[2]); M=1796709600
rd=lambda f:json.load(open(o+'/'+f,encoding='utf-8'))
def sm(r,a,b,filt=lambda x:True):
    q=[x for x in r if a<=x['t1']<b and filt(x)]; return len(q),sum(x['prompt'] or 0 for x in q),sum(x['gen'] or 0 for x in q)
r=rd('C5-rec2.json')['requests']; r1=rd('C5-rec.json')['requests']
for nm,(a,b) in {'day':(M,E),'10m':(E-600,E)}.items():
    t=rd('C5-studio-totals-'+('day' if nm=='day' else '10m')+'.json')
    print(nm,'STUDIO',t['requests'],t['prompt'],t['gen'],' RAW',sm(r,a,b))
mt=rd('C5-meter.json'); rec=mt['recent']; print('meter recent',len(rec),rec[0]['ts'],rec[-1]['ts'])
import datetime
def ep(ts): return datetime.datetime.fromisoformat(ts).timestamp()
a=ep(rec[0]['ts'])-0.5; b=ep(rec[-1]['ts'])+0.5
mf=[x for x in rec if x['caller']=='factory']
print('METER factory rows in recent window',len(mf),sum(x['prompt'] for x in mf),sum(x['completion'] for x in mf),' window',rec[0]['ts'],rec[-1]['ts'])
print('METER all callers rows',len(rec),sum(x['prompt'] for x in rec),sum(x['completion'] for x in rec))
print('REC caller factory',sm(r,a,b,lambda x:x['caller']=='factory'),' REC all',sm(r,a,b))
f=[json.loads(l) for l in open(o+'/C5-factory.jsonl') if l.strip()]
ff=[x for x in f if a<=x['t1']<b and 'prompt' in x]; print('FACTORY file',len(ff),sum(x['prompt'] for x in ff),sum(x['completion'] for x in ff))
# per-request match
recs=[x for x in r if a-5<=x['t1']<b+5 and x['caller']=='factory']
used=set(); miss=0
for x in mf:
    c=[y for y in recs if y['prompt']==x['prompt'] and y['gen']==x['completion'] and id(y) not in used]
    if c: used.add(id(c[0]))
    else: miss+=1; print('meter row without recorder match',x)
print('meter rows unmatched in recorder:',miss)
