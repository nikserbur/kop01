"""Pack independent full-domain runs for interactive RK2, keeping their own probes."""
from pathlib import Path
import numpy as np
import sys,json,gzip
from layout import root
from stream import slices
from field_pack import pack

def variant(folder):
 h=32
 with (folder/'field32.bin').open('rb') as f:
  nx,ny,nz=np.fromfile(f,'i4',3)
  a=np.fromfile(f,'f4',4*nx*ny*nz).reshape(nz,ny,nx,4)
  m=np.fromfile(f,'u1',nx*ny*nz).reshape(nz,ny,nx)
 assert np.isfinite(a).all() and np.abs(a[...,:3]).max()<4
 X=(np.arange(nx)+.5)*h-3400
 Y=(np.arange(ny)+.5)*h
 Z=(np.arange(nz)+.5)*h
 a[-1,:,:,0]=1;a[:,-1,:,0]=1;a[:,:,0,0]=1
 def section(x):
  i=int(np.argmin(abs(X-x)))
  u=a[:-1,:-1,i,0][m[:-1,:-1,i]==0].astype(float)
  return dict(x=float(X[i]),mean=float(u.mean()),minimum=float(u.min()),reverse=float((u<0).mean()),
    forward_m3s=2*(h/1000)**2*float(u[u>0].sum())*100/3.6,
    backward_m3s=2*(h/1000)**2*float(u[u<0].sum())*100/3.6)
 def meanprobe(x,y0,y1,z0,z1,total):
  i=int(np.argmin(abs(X-x)))
  air=a[:,:,i,:][(Y>y0)&(Y<y1)&(Z[:,None]>z0)&(Z[:,None]<z1)&(m[:,:,i]==0)]
  return float((air[:,3]+(air[:,:3]**2).sum(axis=1)*int(total)).mean())
 dp=meanprobe(2700,780,972,285,666,True)-meanprobe(4180,454,748,256,436,False)
 planes=[section(x) for x in (-3100,4600,8560)]
 assert planes[0]['reverse']==planes[-1]['reverse']==0
 raw=pack(dict(mean=a.astype('f2'),solid=m))
 (root/'flow'/(folder.name+'.gz')).write_bytes(gzip.compress(raw,compresslevel=5,mtime=0))
 return dict(planes=planes,dp=dp,fields=slices(h,X,Y,np.linalg.norm(a[...,:3],axis=3),a,m))

if __name__=='__main__':
 directory=Path(sys.argv[1])
 data={key:variant(directory/key) for key in ('fan8','short8') if (directory/key/'field32.bin').exists()}
 (root/'flow/scenarios.json').write_text(json.dumps(data,separators=(',',':')))
