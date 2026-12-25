"""Reversed torsion bench and independent rear bay deflection benchmark."""
from optim import *
def measure(pts,els,station):
 K,m=assembler(pts,els);ids=indices(pts)
 fixed=np.concatenate([ids[a] for a in station])
 ids2=np.setdiff1d(np.arange(len(K)),fixed)
 U=np.zeros(len(K));F=U.copy()
 span=pts['Ru6'][1]-pts['Lu6'][1]
 for s,sg in [('L',-1),('R',1)]:F[ids[s+'u6'][2]]=sg*1e6/span
 U[ids2]=np.linalg.solve(K[np.ix_(ids2,ids2)],F[ids2])
 residual=K@U-F
 assert np.max(np.abs(residual[ids2]))<1e-4
 q=(U[ids['Ru6'][2]]-U[ids['Lu6'][2]])/span
 return 1000/math.degrees(q)
checks={}
for name,pts,els in [('before',before,original),('after',nodes,bars)]:
 checks[name]=dict(reverse=measure(pts,els,['Lu1','Ru1']),bay=measure(pts,els,[s+k for s in 'LR' for k in ['B','C','b4','u4']]))
print(checks)
(out/'rear_test.json').write_text(json.dumps(checks,indent=2))
