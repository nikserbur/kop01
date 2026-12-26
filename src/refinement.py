"""One-way local D3Q19 fields. Pressure taps use the first fluid cell outside each face."""
from pathlib import Path
import numpy as np
import sys,json
from layout import root,out

def load(path):
 with path.open('rb') as f:
  nx,ny,nz,x0,z0,h,steps,samples=map(int,np.fromfile(f,'i4',8))
  a=np.fromfile(f,'f4',4*nx*ny*nz).reshape(nz,ny,nx,4)
  m=np.fromfile(f,'u1',nx*ny*nz).reshape(nz,ny,nx).astype(bool)
  assert samples>=100 and np.isfinite(a).all() and not f.read(1)
  assert np.max(np.abs(a[...,:3]))<4
 begin=int(z0>0)
 return a[begin:-1,:-1,1:-1],m[begin:-1,:-1,1:-1],x0+h,z0+begin*h,h,steps,samples

def extract(path,save,short=False):
 a,m,x0,z0,h,steps,n=load(path)
 nz,ny,nx=m.shape
 X=x0+h*(np.arange(nx)+.5);Y=h*(np.arange(ny)+.5);Z=z0+h*(np.arange(nz)+.5)
 tail=z0>0
 for key,target in ([('wing',304),('mount',543)] if tail else [('short' if short else 'nose',304)]):
  j=int(np.argmin(abs(Y-target)))
  fluid=a[:,j]
  vel=np.minimum(254,np.round(np.linalg.norm(fluid[:,:,:3],axis=-1)*254/1.6)).astype('u1')
  cp=np.rint(np.clip(fluid[:,:,3]+1.5,0,3)*254/3).astype('u1')
  vel[m[:,j]]=255;cp[m[:,j]]=255
  vectors=np.rint(fluid[:,:,[0,2]]*1000).astype('i2')
  if save is not None:
   save[key][h]=dict(y=float(Y[j]),x0=x0,z0=z0,step=h,width=nx,height=nz,pressure=cp.ravel().tolist(),
       velocity=vel.ravel().tolist(),vectors=vectors.ravel().tolist())
 # Stay clear of sponge, uprights and the roof. Identify the wing independently of the deck below.
 area=((X>=3900)&(X<4170)) if tail else ((X>=-180)&(X<230))
 j,i=np.where((Y[:,None]<500)&area)
 body=m[:,j,i] & (Z[:,None]>1040 if tail else True)
 assert body.any(0).all()
 lower=body.argmax(0)-1
 assert (lower>=0).all() and not m[lower,j,i].any()
 cp_lower=float(a[lower,j,i,3].mean())
 result=dict(step=h,steps=steps,samples=n,faces=len(i),cp_lower=cp_lower,
     volume_cells=int(np.prod(m.shape)),min_cells=int(lower.min()+1))
 if tail:
  upper=nz-body[::-1].argmax(0)
  assert (upper<nz).all() and not m[upper,j,i].any()
  result.update(cp_upper=float(a[upper,j,i,3].mean()),min_cells=int((upper-lower-1).min()))
  result['cp_delta']=result['cp_upper']-cp_lower
 else:
  assert result['min_cells']==round((98 if short else 96)/h)
  k=np.argmin(abs(X+(203 if short else 80)))
  result['ux_throat']=float(a[:result['min_cells'],Y<500,k,0].mean())
 return result

def run(d):
 planes={k:{} for k in ('nose','wing','mount','short')}
 a,m,*_=load(d/'empty.bin')
 assert not m.any()
 error=np.max(abs(a-[1,0,0,0]),axis=(0,1,2))
 print('Empty tunnel',error)
 assert max(error)<.002
 tests={'empty_abs_error':error.tolist()}
 for i,key in [(0,'nose'),(1,'wing'),(0,'short')]:
  folder=d/'short8' if key=='short' else d
  stats=[extract(folder/f'patch{i}-{h}.bin',planes,key=='short') for h in (16,12,8)]
  padded=extract(folder/f'check{i}.bin',None,key=='short')
  metric='cp_delta' if i else 'cp_lower'
  tests[key]=dict(cases=stats,padded96=padded,shift=abs(stats[1][metric]-padded[metric]),spread=float(np.ptp([r[metric] for r in stats])))
  print(key,[round(r[metric],4) for r in stats],round(tests[key]['shift'],4))
 (out/'refinement.json').write_text(json.dumps(tests,indent=2))
 (root/'flow/refined.json').write_text(json.dumps(dict(planes=planes,tests=tests),separators=(',',':')))
if __name__=='__main__':run(Path(sys.argv[1]))
