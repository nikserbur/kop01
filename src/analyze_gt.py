"""Numerical checks and evidence for R5. Forces positive down at 100 km/h."""
import sys,json
from pathlib import Path
import numpy as np
from layout import out
from pressure import integrate

q=.6125*(100/3.6)**2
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
 return dict(dx=dx,steps=stop,samples=len(b)*2,front=front,rear=rear,drag=drag,down=front+rear,
   core=core,arch=arch,exit=exit,spread_pct=float(residual),window_delta=drift.tolist(),
   pressure={k:float(pressure[k])*q for k in ('front','rear','drag','down','wing')},
   hood_q=float(pressure['hood_q'])*100/3.6,split={k:float(v)*q for k,v in pressure['split'].items()})

def run(directory):
 groups={}
 for design in ('gt8','flat5','nofoil','moving','belt','moving_flat'):
  folder=directory/design
  rows=[report(folder,h) for h in (45,36,32) if (folder/f'field{h}.bin').is_file()]
  if not rows:continue
  for r in rows:
   print(design,r['dx'],'wall F/R',round(r['front']),round(r['rear']),'pressure',round(r['pressure']['front']),round(r['pressure']['rear']),'drift',np.round(r['window_delta'][:2]),'flow',np.round([r[k] for k in ('core','arch','exit','spread_pct')],4))
   if design=='gt8':
    assert min(r['core'],r['arch'],r['exit'])>0 and r['drag']>0
   with open(out/f"{design}_{r['dx']}.csv",'w') as f:
    src=(folder/f"field{r['dx']}.bin.csv").read_text()
    f.write(src)
  groups[design]=rows
 assert [r['dx'] for r in groups['gt8']]==[45,36,32]
 (out/'pressure.json').write_text(json.dumps(groups,indent=2))
if __name__=='__main__':run(Path(sys.argv[1]))
