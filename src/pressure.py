"""Pressure-only model integration. Grid-normal projections and pitch moment about front road contact."""
from layout import *
import sys
def integrate(folder,h):
 f=open(Path(folder)/f'field{h}.bin','rb')
 nx,ny,nz=np.fromfile(f,'i4',3)
 N=nx*ny*nz
 a=np.fromfile(f,'f4',4*N).reshape(nz,ny,nx,4);b=np.fromfile(f,'u1',N).reshape(nz,ny,nx).astype(bool)
 cp=a[:,:,:,3]
 # The old k=0 reservoir is only used in legacy fields. In current runs k=0 is fluid.
 if nx==14200//h:b[0,:,:]=False;cp[0,:,:]=0
 assert np.isfinite(cp).all()
 area=2*(h/1000)**2
 vertical=drag=moment=check=wing=0
 split=dict(nose_bottom=0,nose_top=0,underbody=0,upper=0,pitch_drag=0)
 # positive scalar means downwards or rearward. Upstream pressure on z+ faces acts downwards.
 for axis in (0,2):
  for sign in (-1,1):
   member=b&~np.roll(b,-sign,axis=axis)
   k,j,i=np.where(member)
   assert i.min()>0
   val=np.roll(cp,-sign,axis=axis)[member].astype(float)*area*sign
   x=(i+.5)*h-3400-p['front'];z=(k+.5)*h
   if axis==0:
    # Contact patches at the road are not exposed to the flow.
    if sign<0:val[k==0]=0
    projection=val*(1-x/(p['rear']-p['front']))
    fore=x<0
    split['nose_bottom' if sign<0 else 'nose_top']+=projection[fore].sum()
    split['underbody' if sign<0 else 'upper']+=projection[~fore].sum()
    # Horizontal projections of the raised foil, delimited by a free gap.
    wing+=val[(x+p['front']>=3880)&(z>=1015)].sum()
    vertical+=val.sum();moment+=(val*x).sum();check+=sign*len(k)
   if axis==2:
    split['pitch_drag']+=(val*z).sum()/(p['rear']-p['front'])
    drag-=val.sum();moment-=(val*z).sum()
 assert check==0
 rear=moment/(p['rear']-p['front'])
 assert abs(vertical)<50 and abs(sum(split.values())-(vertical-rear))<1e-7
 ix=np.argmin(abs((np.arange(nx)+.5)*h-3400-115));sel=((np.arange(nz)[:,None]+.5)*h>386)&((np.arange(nz)[:,None]+.5)*h<527)&((np.arange(ny)[None,:]+.5)*h<328)
 inlet=area*np.sum(a[:,:,ix,0][sel].astype(float))
 return dict(dx=h,split=split,wing=wing,down=vertical,front=vertical-rear,rear=rear,drag=drag,hood_q=inlet)
if __name__=='__main__':
 result=[[integrate(folder,h) for h in (45,32)] for folder in sys.argv[1:]]
 print(result)
 (out/'pressure_diagnostic.json').write_text(json.dumps(result,indent=2))
