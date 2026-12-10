import json,sys
S=json.load(open(sys.argv[1]+r'\rec__h_samples_day_2026_12_08_step_1.json'))['samples']
dupt=sum(1 for a,b in zip(S,S[1:]) if b[0]==a[0]); rows=sum(1 for a,b in zip(S,S[1:]) if b[1:]==a[1:])
dec=[(a[0],a[2],b[2]) for a,b in zip(S,S[1:]) if b[2]<a[2]]
print('rows',len(S),'same-timestamp pairs',dupt,'identical-values consecutive rows',rows,'gen_total decreases',len(dec),dec[:3])
print('cols len', {len(r) for r in S})
