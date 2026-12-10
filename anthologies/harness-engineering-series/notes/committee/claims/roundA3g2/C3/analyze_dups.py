import json,statistics as S,collections,sys,time
o=sys.argv[1]
R=json.load(open(o+r'\rec__h_requests_day_2026_12_08.json'))
reqs=R['requests']; print('served',len(reqs),'dropped_duplicates reported',R['dropped_duplicates'])
print('how counts',collections.Counter(r.get('how') for r in reqs))
# rule 1 / rule 2 from recorder.py applied to all pairs of served records
def same(a,b):
    if a.get('task') is not None and a.get('task')==b.get('task') and a.get('slot')==b.get('slot') and abs(a['t1']-b['t1'])<600: return 1
    if a.get('slot') is not None and b.get('slot') is not None: return 0
    if a['prompt']==b['prompt'] and a['gen']==b['gen'] and abs((a.get('mts') or a['t1'])-(b.get('mts') or b['t1']))<=3: return 2
    return 0
rs=sorted(reqs,key=lambda r:r['t1']); pairs=[]
for i,a in enumerate(rs):
    for b in rs[i+1:]:
        if b['t1']-a['t1']>600: break
        w=same(a,b)
        if w: pairs.append((w,a['id'],b['id']))
print('rule pairs remaining in served view:',len(pairs),pairs[:5])
# looser: identical prompt+gen within 5 s even with both slots
loose=[]
for i,a in enumerate(rs):
    for b in rs[i+1:]:
        if b['t1']-a['t1']>5: break
        if a['prompt']==b['prompt'] and a['gen']==b['gen'] and a['gen']>0: loose.append((a['id'],b['id'],a.get('how'),b.get('how'),a.get('slot'),b.get('slot')))
print('loose same prompt+gen within 5s:',len(loose),loose[:6])
print('dup ids',len(reqs)-len({r['id'] for r in reqs}))
S1=json.load(open(o+r'\rec__h_samples_day_2026_12_08_step_1.json'))['samples']
ts=[s[0] for s in S1]; d=[b-a for a,b in zip(ts,ts[1:])]
d2=sorted(d)
print('samples',len(ts),'median dt',round(S.median(d),3),'p95',round(d2[int(.95*len(d2))],3),'max',round(max(d),1),'gaps>5s',sum(1 for x in d if x>5),'gaps>20s',sum(1 for x in d if x>20))
print('first',time.strftime('%H:%M:%S',time.localtime(ts[0])),'last',time.strftime('%H:%M:%S',time.localtime(ts[-1])))
big=[(time.strftime('%H:%M:%S',time.localtime(a)),round(b-a,1)) for a,b in zip(ts,ts[1:]) if b-a>5]; print('gaps',big[:10])
