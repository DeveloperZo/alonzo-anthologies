import json,sys,os
sys.path.insert(0,'.')
import recorder as R
p=os.path.expanduser('~/.studio/history/requests-2026-12-08.jsonl')
rec=[json.loads(l) for l in open(p,encoding='utf-8') if l.strip()]
out=R.dedupe(list(rec))
print('raw',len(rec),'after dedupe',len(out),'pairs removed',len(rec)-len(out))
tok=lambda r:(r.get('prompt') or 0)+(r.get('gen') or 0)
print('tokens raw',sum(map(tok,rec)),'after',sum(map(tok,out)),'extra',sum(map(tok,rec))-sum(map(tok,out)),'pct %.2f'%((sum(map(tok,rec))-sum(map(tok,out)))/sum(map(tok,rec))*100), 'of deduped %.2f'%((sum(map(tok,rec))-sum(map(tok,out)))/sum(map(tok,out))*100))
import collections
# classify removed pairs by how-combination
ids=collections.Counter(r.get('id') for r in rec); print('same-id dup pairs',sum(1 for k,v in ids.items() if v>1))
keep={id(r) for r in out}
# classify: for each removed record find partner
rem=[r for r in rec if id(r) not in {id(x) for x in out}]
print('removed records',len(rem))
c=collections.Counter()
for r in rem:
    best=None
    for o in out:
        if R.same_request(r,o) or R.same_request(o,r): best=o;break
    c[(r.get('how'),r.get('src'),'<->',best.get('how') if best else None,best.get('src') if best else None, 'sameid' if best and best.get('id')==r.get('id') else ('sameslottask' if best and r.get('slot') is not None and r.get('slot')==best.get('slot') and r.get('task')==best.get('task') else 'other'))]+=1
for k,v in c.most_common(): print(v,k)
