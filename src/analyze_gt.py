"""Numerical checks and evidence for R8. Forces positive down at 100 km/h."""
import sys,json
from pathlib import Path
import numpy as np
from layout import out
from pressure import integrate
from zones import zones

q=.6125*(100/3.6)**2
def wake(folder,dx):
 # Common physical probe volume above the diffuser. Exclude the solid body,
 # not reverse velocities. Cp is relative to the imposed inlet density.
 with (folder/f'field{dx}.bin').open('rb') as f:
  nx,ny,nz=np.fromfile(f,'i4',3)
  a=np.fromfile(f,'f4',4*nx*ny*nz).reshape(nz,ny,nx,4)
  m=np.fromfile(f,'u1',nx*ny*nz).reshape(nz,ny,nx)
  X=(np.arange(nx)+.5)*dx-3400
  loc=np.s_[int(250/dx+.5):int(800/dx+.5),:int(850/dx+.5),:]
  assert not m[loc][:,:,(X>=4200)&(X<4700)].any()
  ag=a[loc][:,:,(X>=4200)&(X<4700)]
  return dict(cp=float(ag[...,3].mean()),reverse_fraction=float((ag[...,0]<0).mean()),
              mean_ux=float(ag[...,0].mean()),throat_cells=int(np.argmax(m[:,0,np.argmin(abs(X+185))])),
              min_cp=float(a[...,3].min()),max_cp=float(a[...,3].max()))
def report(folder,dx):
 p=folder/f'field{dx}.bin.csv'
 a=np.loadtxt(p,delimiter=',',skiprows=1)
 assert np.isfinite(a).all() and (np.diff(a[:,0])>0).all()
 # Window of the mean field, dropping up to one unpaired sample. Equal numbers of even and odd samples
 # avoid aliasing the alternating force mode of a nearly inviscid lattice.
 stop=int(a[-1,0])
 b=a[a[:,0]>stop-stop//4,1:]
 if len(b)%2:b=b[1:] # drop lone even sample at the beginning of a partial decade
 assert len(b)%2==0 and len(b)>100
 b=b.reshape(-1,2,6).mean(1)
 avg=b.mean(0)
 front,rear,drag,core,arch,exit=map(float,avg)
 residual=100*np.ptp(avg[3:])/np.max(np.abs(avg[3:]))
 early,late=np.array_split(b,2)
 drift=np.abs(early.mean(0)-late.mean(0))
 pressure=integrate(folder,dx)
 assert abs(pressure['down']-pressure['front']-pressure['rear'])<1e-8
 assert abs(sum(pressure['split'].values())-pressure['front'])<1e-7
 return dict(dx=dx,zones=zones(folder,dx),wake=wake(folder,dx),steps=stop,samples=len(b)*2,front=front,rear=rear,drag=drag,down=front+rear,
   core=core,arch=arch,exit=exit,spread_pct=float(residual),window_delta=drift.tolist(),
   pressure={k:float(pressure[k])*q for k in ('front','rear','drag','down','wing')},
   hood_q=float(pressure['hood_q'])*100/3.6,split={k:float(v)*q for k,v in pressure['split'].items()})

def run(directory):
 groups={}
 for design in ('road6','slip6','reference5','fan6','long6','road7','slip7','fan7','lower7','cut7','road8','fan8','short8'):
  folder=directory/design
  rows=[report(folder,h) for h in (45,36,32,30,28) if (folder/f'field{h}.bin').is_file()]
  if not rows:continue
  for r in rows:
   print(design,r['dx'],'wall F/R',round(r['front']),round(r['rear']),'pressure',round(r['pressure']['front']),round(r['pressure']['rear']),'drift',np.round(r['window_delta'][:2]),'flow',np.round([r[k] for k in ('core','arch','exit','spread_pct')],4))
   if design in ('road6','long6','road7','road8','fan8'):
    assert min(r['core'],r['arch'],r['exit'])>0 and r['drag']>0
   with open(out/f"{design}_{r['dx']}.csv",'w') as f:
    src=(folder/f"field{r['dx']}.bin.csv").read_text()
    f.write(src)
  groups[design]=rows
 for design in ('road6','long6','road7'):
  assert [r['dx'] for r in groups[design]]==[45,36,32]
 (out/'pressure.json').write_text(json.dumps(groups,indent=2))
if __name__=='__main__':run(Path(sys.argv[1]))
