"""Refine rear-only groups, keeping all passenger cell members unchanged."""
from optim import *
def refine():
 c=json.loads((out/'choice.json').read_text())
 nodes['arch']=(2740,0,935)
 apply(c['sections'])
 prev=result(*assembler(nodes,bars))
 groups=defaultdict(list)
 for a,b,t in bars:
  key='base'
  if rear(a) and rear(b):
   if 'arch' in (a,b):key='arch'
   elif 'tail' in (a,b):key='tail_cross' if '6' in a else 'tail_top'
   elif group(a,b,t)=='rear_web':key='bay_brace'
  groups[key].append((a,b,t))
 keys=sorted(set(groups)-{'base'})
 base,m0=assembler(nodes,groups['base'])
 options=['light','brace','med','main']
 matrices={(key,sec):assembler(nodes,[(a,b,sec) for a,b,t in groups[key]]) for key in keys for sec in options}
 rows=[]
 for vals in product(options,repeat=len(keys)):
  K=base.copy();m=m0
  for kv in zip(keys,vals):
   a,v=matrices[kv];K+=a;m+=v
  k,b=runs(K,nodes)
  rows.append([*vals,m,k,b])
 dump('rear_variants',' '.join(keys)+' kg Nm_deg N_mm',rows)
 passed=[v for v in rows if v[-3]<=prev['kg']+1e-6 and v[-2]>=prev['torsion']-.001 and v[-1]>=prev['bend']-.001]
 best=max(passed,key=lambda r:r[-2]/r[-3])
 c.update(first=prev,best=dict(kg=best[-3],torsion=best[-2],bend=best[-1]),refinement=dict(zip(keys,best)),refined_count=len(rows),refined_pass=len(passed))
 trials=[]
 for x in range(2700,2900,10):
  for z in range(900,1001,5):
   # Reserve 14 mm normal distance above a 30 mm tube at apex.
   if (845+(3130-x)*.43125-z)/1.09 < 33: continue
   nodes['arch']=(x,0,z)
   r=result(*assembler(nodes,bars))
   trials.append([x,z,r['kg'],r['torsion'],r['bend']])
 dump('arch_search','X Z kg Nm_deg N_mm',trials)
 ok=[t for t in trials if t[2]<=prev['kg'] and t[3]>=prev['torsion'] and t[4]>=prev['bend']]
 x,z,m,k,b=max(ok,key=lambda t:t[3]/t[2])
 c.update(arch=[x,0,z],geometries=len(trials),geometries_pass=len(ok),best=dict(kg=m,torsion=k,bend=b))
 print(c)
 (out/'choice.json').write_text(json.dumps(c,indent=2))
if __name__=='__main__':refine()
