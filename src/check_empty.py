"""Absolute drift of the numerical tunnel with the body removed."""
import numpy as np,sys,json
from layout import out
with open(sys.argv[1],'rb') as f:
 n,m,l=np.fromfile(f,'i4',3)
 u=np.fromfile(f,'f4',4*n*m*l).reshape(l,m,n,4)[:-1,:-1,1:-1]
 assert not np.fromfile(f,'u1',n*m*l).any()
 diff=abs(u-[1,0,0,0]).max(axis=(0,1,2))
 assert max(diff[:3])<1e-4 and diff[-1]<.002,diff
 report=dict(zip(('ux_error','uy_error','uz_error','cp_error'),map(float,diff)))
 print(report);(out/'empty.json').write_text(json.dumps(report,indent=2))
