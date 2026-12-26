"""Audit signed flow and recirculation on the duct's native cell planes.
This is a second diagnostic. Axial link flux remains the primary measure.
"""
import json,sys
from pathlib import Path
import numpy as np
from layout import root,out

def sections(path,step):
 with path.open('rb') as f:
  nx,ny,nz=np.fromfile(f,'i4',3)
  a=np.fromfile(f,'f4',4*nx*ny*nz).reshape(nz,ny,nx,4)
  m=np.fromfile(f,'u1',nx*ny*nz).reshape(nz,ny,nx)
 d=np.array(json.loads((root/'src/duct.json').read_text()))
 Y=(np.arange(ny)+.5)*step;Z=(np.arange(nz)+.5)*step
 u=100/3.6
 result=[]
 for target in [2820,2925,2984,3220,3380,3650,3896,4040]:
  i=int((3400+target)/step);x=(i+.5)*step-3400
  l,r,b,t=[np.interp(x,d[:,0],v) for v in d.T[1:]]
  region=(Y>l)&(Y<r)&(Z[:,None]>b)&(Z[:,None]<t)
  air=a[:,:,i,:][region&(m[:,:,i]==0)].astype(float)
  ux=air[:,0]*u
  area=2*(step/1000)**2
  positive=float(ux[ux>0].sum()*area);negative=float(-ux[ux<0].sum()*area)
  assert positive>negative>=0 and np.isfinite(air).all()
  result.append(dict(target=target,x=x,fluid_cells=len(ux),forward_m3s=positive,backward_m3s=negative,
     signed_m3s=positive-negative,reverse_area_pct=float(100*(ux<0).mean()),
     pressure_pa=float(air[:,3].mean()*.6125*u*u),ux_mean_mps=float(ux.mean())))
 return result

def run(d):
 force=json.loads((out/'pressure.json').read_text())
 calculations={}
 for name in ('road8','fan8','short8'):
  for case in force.get(name,[]):
   h=case['dx'];rows=sections(d/name/f'field{h}.bin',h)
   for r,key in zip((rows[1],rows[4],rows[-1]),('core','arch','exit')):
    assert abs(r['signed_m3s']/case[key]-1)<.05,(name,h,key,r['signed_m3s'],case[key])
   calculations[name+'_'+str(h)]=rows
   print(name,h,'reverse area [%]',[round(r['reverse_area_pct'],2) for r in rows])
 (out/'duct_check.json').write_text(json.dumps(calculations,indent=2))
if __name__=='__main__':run(Path(sys.argv[1]))
