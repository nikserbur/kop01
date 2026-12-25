"""Final sizing using complete roof and triangulated front bay."""
from optim import *
base_result=result(*assembler(nodes,bars))
groups=defaultdict(list)
for a,b,t in bars:groups[rear_set(a,b)].append((a,b,t))
keys=['arch','junction','tail_top','tail_cross','web']
opts=[['brace','thin','med','main'],['main','big'],['brace','thin','med','main'],['light','brace','thin','med'],['brace','thin','med','main']]
matrices={(k,t):assembler(nodes,[(a,b,t) for a,b,_ in groups[k]]) for k,options in zip(keys,opts) for t in options}
base,m0=assembler(nodes,groups['base']);rows=[]
for vals in product(*opts):
 K=base.copy();m=m0
 for pair in zip(keys,vals):
  plus,dm=matrices[pair];K+=plus;m+=dm
 k,b=runs(K,nodes)
 rows.append([*vals,m,k,b])
dump('tail_final',' '.join(keys)+' kg Nm_deg N_mm',rows)
ok=[r for r in rows if r[-2]>=base_result['torsion']-.001 and r[-1]>=base_result['bend']-.001 and r[-3]<=base_result['kg']+.001]
w=max(ok,key=lambda r:r[-2]/r[-3])
stats=dict(start=base_result,profiles=dict(zip(keys,w)),kg=w[-3],K=w[-2],bend=w[-1],feasible=len(ok),tested=len(rows))
(out/'tail_final.json').write_text(json.dumps(stats,indent=2))
print(stats)
