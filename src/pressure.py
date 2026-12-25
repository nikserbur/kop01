"""Pressure-only model integration. Grid-normal projections and pitch moment about front road contact."""
from layout import *
import sys
def integrate(folder,h):
 f=open(Path(folder)/f'field{h}.bin','rb')
 nx,ny,nz=np.fromfile(f,'i4',3)
 N=nx*ny*nz
 a=np.fromfile(f,'f4',4*N).reshape(nz,ny,nx,4);b=np.fromfile(f,'u1',N).reshape(nz,ny,nx).astype(bool)
 cp=a[:,:,:,3];b[0,:,:]=False;cp[0,:,:]=0
 assert np.isfinite(cp).all()
 area=2*(h/1000)**2
 vertical=drag=moment=check=0
 # positive scalar means downwards or rearward. Upstream pressure on z+ faces acts downwards.
 for axis in (0,2):
  for sign in (-1,1):
   member=b&~np.roll(b,-sign,axis=axis)
   k,j,i=np.where(member)
   assert min(k.min(),i.min())>0
   val=np.roll(cp,-sign,axis=axis)[member].astype(float)*area*sign
   x=(i+.5)*h-3400-p['front'];z=(k+.5)*h
   if axis==0:
    vertical+=val.sum();moment+=(val*x).sum();check+=sign*len(k)
   if axis==2:
    drag-=val.sum();moment-=(val*z).sum()
 assert check==0
 rear=moment/(p['rear']-p['front'])
 assert abs(vertical)<50
 ix=np.argmin(abs((np.arange(nx)+.5)*h-3400-115));sel=((np.arange(nz)[:,None]+.5)*h>386)&((np.arange(nz)[:,None]+.5)*h<527)&((np.arange(ny)[None,:]+.5)*h<328)
 inlet=area*np.sum(a[:,:,ix,0][sel].astype(float))
 return dict(dx=h,down=vertical,front=vertical-rear,rear=rear,drag=drag,hood_q=inlet)
if __name__=='__main__':
 result=[[integrate(folder,h) for h in (45,32)] for folder in sys.argv[1:]]
 print(result)
 (out/'pressure.json').write_text(json.dumps(result,indent=2))
