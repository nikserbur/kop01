"""Finite discrete search, equal topology, protected passenger cell, torsion plus vertical flexure."""
from solve import *
from itertools import product
from collections import defaultdict
def indices(coords):
 return {a:np.arange(i*6,6*i+6) for i,a in enumerate(coords)}
def assembler(coords,elist):
 ids=indices(coords);n=len(ids)*6;M=np.zeros((n,n))
 for a,b,t in elist:
  ke,T=elem(coords[a],coords[b],t);q=np.r_[ids[a],ids[b]]
  M[np.ix_(q,q)]+=T.T@ke@T
 return M,sum(math.dist(coords[a],coords[b])*sec(t)[0]*p['density']*1e-9 for a,b,t in elist)
def runs(M,coords):
 ids=indices(coords);R=np.zeros((len(M),2))
 span=coords['Ru1'][1]-coords['Lu1'][1]
 for side,d in [('L',-1),('R',1)]:
  R[ids[side+'u1'][2],0]=d*1e6/span
  R[ids[side+'b3'][2],1]=-1000
 def sub(j,fix):
  ii=np.setdiff1d(np.arange(len(M)),fix)
  u=np.linalg.solve(M[np.ix_(ii,ii)],R[ii,j])
  return u@R[ii,j]
 twist=sub(0,np.r_[ids['Lu6'],ids['Ru6']])
 bend=sub(1,np.r_[ids['Lu6'],ids['Ru6'],ids['Lu1'],ids['Ru1']])
 return 1000/math.degrees(twist/1e6),2000**2/bend
def result(M,m,extra=0):
 k,b=runs(M,nodes);return dict(kg=m+extra,torsion=k,bend=b)
def main():
 K,m=assembler(before,original)
 k,b=runs(K,before);old=dict(kg=m,torsion=k,bend=b)
 extra=0
 groups=defaultdict(list)
 for a,b,t in standard:groups[group(a,b,t)].append((a,b,t))
 nominal=result(*assembler(nodes,standard),extra)
 g=sorted(set(groups)-{'fixed'})
 choices=[['main','big','med','thin'] if key.endswith('rail') else ['light','brace','thin','med','main'] for key in g]
 presets={(key,t):assembler(nodes,[(a,b,t) for a,b,_ in groups[key]]) for key,ts in zip(g,choices) for t in ts}
 base,m0=assembler(nodes,groups['fixed'])
 cases=[]
 for selection in product(*choices):
  K=base.copy();m=m0
  for key,t in zip(g,selection):
   ke,dm=presets[key,t];K+=ke;m+=dm
  d=result(K,m,extra)
  cases.append([*selection,d['kg'],d['torsion'],d['bend']])
 dump('variants',' '.join(g)+' kg Nm_deg N_mm',cases)
 possible=[c for c in cases if c[-2]>=max(nominal['torsion'],old['torsion'])*.999999 and c[-1]>=max(nominal['bend'],old['bend'])*.999999]
 if not possible:possible=[c for c in cases if c[-2]>=nominal['torsion']*.999999 and c[-1]>=nominal['bend']*.999999]
 win=min(possible,key=lambda r:r[-3]);mapping=dict(zip(g,win));apply(mapping)
 K,m=assembler(nodes,bars)
 best=result(K,m,extra)
 details=dict(sections=mapping,old=old,nominal=nominal,best=best,count=len(cases),pass_count=len(possible))
 print(details,flush=True)
 (out/'choice.json').write_text(json.dumps(details,indent=2))
if __name__=='__main__':main()
