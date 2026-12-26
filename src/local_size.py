"""Small discrete sweep after the roof, A pillars and radiator positions change."""
from optim import *
rows=[]
for mask in range(32):
 els=list(bars);local_size(els,mask)
 K,m=assembler(nodes,els)
 k,b=runs(K,nodes)
 rows.append([mask,m,k,b])
dump('local_size','mask kg K_Nm_deg B_N_mm',rows)
feasible=[r for r in rows if r[1]<=140 and r[2]>=17267.87 and r[3]>=rows[0][3]]
assert feasible
r=min(feasible,key=lambda r:r[1])
o=dict(mask=r[0],mass=r[1],torsion=r[2],bend=r[3],base=rows[0],count=len(feasible))
(out/'local_size.json').write_text(json.dumps(o,indent=2))
print(o)
