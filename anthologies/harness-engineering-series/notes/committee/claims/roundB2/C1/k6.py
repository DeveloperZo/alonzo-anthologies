import json,collections,sys,time
o=sys.argv[1]
d=json.load(open(o+'/rec-requests.json',encoding='utf-8-sig'))['requests']
M=1796709600
by=collections.defaultdict(lambda:[0,0,0])
for r in d:
    k=(r['how'],r['caller']); b=by[k]; b[0]+=1; b[1]+=r.get('prompt') or 0; b[2]+=r.get('gen') or 0
for k,v in sorted(by.items()): print(k,v)
tot=[sum(v[i] for v in by.values()) for i in range(3)]; print('REC ALL',tot, 'maxt1',max(r['t1'] for r in d), 'min t0', min(r['t0'] for r in d))
print('rec non-backfill', [sum(v[i] for k,v in by.items() if k[0]!='backfill') for i in range(3)])
u=[json.loads(l) for l in open(o+'/factory-usage-copy.jsonl') if l.strip()]
tu=[x for x in u if x['t1']>=M]
print('FACTORY today', len(tu), sum(x['prompt'] for x in tu), sum(x['completion'] for x in tu), 'reasoning', sum(x.get('reasoning',0) for x in tu), 'checkpass', sum(1 for x in tu if x.get('check')))
print('slots src count', sum(1 for r in d if r['src']=='slots'))
s=json.load(open(o+'/hab-slots.json',encoding='utf-8-sig')); print('nslots',len(s), [ (x['id'],x.get('is_processing'),x.get('next_token',[{}])[0].get('n_decoded')) for x in s])
