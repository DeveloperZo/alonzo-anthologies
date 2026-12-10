import json,glob,os,sys,datetime
o=sys.argv[1]; E=int(open(o+'/C6-E.txt').read()); M=1796709600
fl=json.load(open(o+'/C6-flows.json',encoding='utf-8'))
print('keys of rows:',[sorted(r) for r in fl['rows']][0])
print('live_tok_s present in rows?',any('live_tok_s' in r for r in fl['rows']), '| in routes?',[ (r['route'],r.get('live_tok_s')) for r in fl['routes']])
R=json.load(open(o+'/C6-rec.json',encoding='utf-8'))['requests']
def agg(f):
    q=[x for x in R if M<=x['t1']<E and f(x)]; return len(q),sum(x['prompt'] or 0 for x in q),sum(x['gen'] or 0 for x in q)
print('RAW lemonpepper',agg(lambda x:x['caller'] in('factory','studio')),' RAW null',agg(lambda x:x['caller'] not in('factory','studio')))
for r in fl['rows']: print('API',r['origin'],r['route'],r['requests'],r['tokens_in'],r['tokens_out'],r.get('items_done'),r.get('items_per_million_tokens'))
f=[json.loads(l) for l in open(o+'/C6-factory.jsonl') if l.strip()]
it=sum(1 for x in f if M<=x['t1']<E and x.get('check'))
print('RAW factory items passed',it)
# claude transcripts
best={}
root=os.path.expanduser('~/.claude/projects')
for p in glob.glob(root+'/**/*.jsonl',recursive=True):
    for l in open(p,encoding='utf-8',errors='ignore'):
        if '"usage"' not in l: continue
        try:d=json.loads(l)
        except: continue
        m=d.get('message') or {}; u=m.get('usage'); ts=d.get('timestamp')
        if not u or not ts: continue
        t=datetime.datetime.fromisoformat(ts.replace('Z','+00:00')).timestamp()
        if not(M<=t<E): continue
        mid=m.get('id') or d.get('uuid'); i=(u.get('input_tokens',0) or 0)+(u.get('cache_read_input_tokens',0) or 0)+(u.get('cache_creation_input_tokens',0) or 0); out=u.get('output_tokens',0) or 0
        k=(mid,m.get('model'))
        if k not in best or out>best[k][1]: best[k]=(i,out,t)
from collections import defaultdict
agg2=defaultdict(lambda:[0,0,0])
for (mid,mod),(i,out,t) in best.items(): a=agg2[mod]; a[0]+=1;a[1]+=i;a[2]+=out
print('RAW transcripts by model (n,in,out):',dict(agg2))
