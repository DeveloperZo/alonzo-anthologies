import json,statistics as st
d=json.load(open('samples-step1.json',encoding='utf-8'))
print({k:v for k,v in d.items() if k!='samples'})
s=d['samples'];t=[x[0] for x in s];g=[b-a for a,b in zip(t,t[1:])]
g.sort();n=len(g)
print('rows',len(s),'first',t[0],'last',t[-1],'median gap',st.median(g),'p95',g[int(n*.95)],'max',g[-1],'gaps>5s',sum(1 for x in g if x>5),'dup ts',sum(1 for x in g if x==0))
big=[(a,b) for a,b in zip(t,t[1:]) if b-a>5]; print('big gaps',big[:5])
