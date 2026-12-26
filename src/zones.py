"""Region measurements for the two marked areas and the roof wake. Mean 3D field."""
from pathlib import Path
import numpy as np
def zones(folder,dx):
 with open(Path(folder)/f'field{dx}.bin','rb') as f:
  nx,ny,nz=np.fromfile(f,'i4',3)
  a=np.fromfile(f,'f4',4*nx*ny*nz).reshape(nz,ny,nx,4)
  m=np.fromfile(f,'u1',nx*ny*nz).reshape(nz,ny,nx)
 z,y,x=np.ogrid[:nz,:ny,:nx]
 X=(x+.5)*dx-3400;Y=(y+.5)*dx;Z=(z+.5)*dx
 def probe(region):
  d=a[region&(m==0)]
  return dict(n=len(d),reverse=float(np.mean(d[:,0]<0)),reverse_l=float(2*np.sum(d[:,0]<0)*dx**3/1e6),
              cp=float(d[:,3].mean()),low_l=float(2*np.sum(d[:,3]<-.2)*dx**3/1e6),
              ux=float(np.mean(d[:,0])),slow=float(np.mean(np.linalg.norm(d[:,:3],axis=1)<.25)))
 # Use a common central strip clear of both supports at Y = ±543 mm.
 cowl=np.interp(X,[638,740,850,950,1050,1160],[723,744,776,814,856,871])
 sill_top=np.interp(X,[2220,2420,2610,2795],[172,188,219,265])
 sill_edge=np.interp(X,[2220,2420,2610,2795],[786,832,922,991])
 return dict(screen=probe((X>=840)&(X<1570)&(Y<595)&(Z>cowl)&(Z<np.maximum(744,744+(X-950)*391/645)+160)),
   sill=probe((X>=2230)&(X<2795)&(Y>740)&(Y<=1030)&(Z>146)&((Z>sill_top)|(Y>sill_edge))&(Z<435)),
   roof=probe((X>=2410)&(X<3820)&(Y<500)&(Z>1155-(X-2330)*365/1720)&(Z<1350)),
   roof_gap=probe((X>=2410)&(X<3820)&(Y<500)&(Z>753)&(Z<1350)))
if __name__=='__main__':
 import sys
 for name in sys.argv[1:]:
  for h in (45,36,32):
   if (Path(name)/f'field{h}.bin').exists():
    print(name,h,[(k,round(v['reverse']*100,1),round(v['reverse_l']),round(v['cp'],2),round(v['low_l'])) for k,v in zones(name,h).items()])
