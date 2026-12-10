import json,os,sys,collections,time
sys.argv=['x','--serve-key-file','NUL']
sys.path.insert(0,sys.argv[0] and os.environ['WT'])
import recorder as R
p=os.path.expanduser('~/.studio/history/requests-2026-12-08.jsonl')
raw=[json.loads(l) for l in open(p,encoding='utf-8') if l.strip()]
print('stale PC copy raw lines',len(raw),'mtime',time.ctime(os.path.getmtime(p)))
one=R.dedupe(raw); print('deduped',len(one),'dropped',len(raw)-len(one))
tok=lambda r:r['prompt']+r['gen']
# dropped records = raw not kept: pair identification by same_request among raw
pairs=[]
rs=sorted(raw,key=lambda r:r['t1'])
for i,a in enumerate(rs):
    for b in rs[i+1:]:
        if b['t1']-a['t1']>600: break
        if R.same_request(a,b): pairs.append((a,b))
print('same_request pairs in raw PC copy',len(pairs))
def cause(a,b):
    if a.get('id')==b.get('id'): return 'a:same-id restart rewrite'
    if a.get('task') is not None and a.get('task')==b.get('task') and a.get('slot')==b.get('slot'): return 'c:split by failed poll (same slot+task)'
    hows={a.get('how'),b.get('how')}
    if 'backfill' in hows: return 'b:backfill vs meter row'
    return 'a:meter vs meter-only'
c=collections.Counter(cause(a,b) for a,b in pairs); print(c)
# tokens counted once (the lower-ranked record dropped)
dropped=sum(tok(R.better(a,b) is a and b or a) for a,b in pairs)
total=sum(tok(r) for r in raw)
print('tokens in dropped records',dropped,'share of file tokens %.1f%%'%(100*dropped/total),'file tokens',total)
print('how in raw',collections.Counter(r.get('how') for r in raw))
