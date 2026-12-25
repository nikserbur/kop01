"""Resample mean velocity and integrate 3D streamlines for the local viewer."""
from layout import *
from pathlib import Path
import sys
def field(dx):
 f=open(Path(sys.argv[1])/f'field{dx}.bin','rb')
 nx,ny,nz=np.fromfile(f,'i4',3)
 N=nx*ny*nz
 a=np.fromfile(f,'f4',4*N).reshape(nz,ny,nx,4);b=np.fromfile(f,'u1',N).reshape(nz,ny,nx)
 assert np.isfinite(a).all() and np.max(np.abs(a[:,:,:,:3]))<4
 a[0,:,:,0]=1;a[-1,:,:,0]=1;a[:,-1,:,0]=1;a[:,:,0,0]=1
 speed=np.linalg.norm(a[:,:,:,:3],axis=3)
 print(dx,a.shape,speed.max(),a[:,0,10,0].mean(),a[:,0,-12,0].mean(),a[0,0,50])
 mask=(np.arange(nx)+.5)*dx-3400
 mid=speed[:,0,:]
 si=int(900/dx);qi=int((3400+5600)/dx)
 tests=dict(dx=dx,n=int(N),roof=float(mid[int(1450/dx),int(5350/dx)]),wake=float(mid[int(550/dx),int(8600/dx)]))
 X=(np.arange(nx)+.5)*dx-3400
 Y=(np.arange(ny)+.5)*dx;Z=(np.arange(nz)+.5)*dx
 ix=np.argmin(abs(X-2360));iz=np.argmin(abs(Z-731))
 sl=(Z[:,None]>270)&(Z[:,None]<676)&(Y[None,:]>765)&(Y[None,:]<912)
 ex=(Y[:,None]>735)&(Y[:,None]<912)&(X[None,:]>2710)&(X[None,:]<2960)
 tests.update(inlet=float(a[:,:,ix,0][sl].sum()*dx**2/1e6),exit=float(a[iz,:,:,2][ex].sum()*dx**2/1e6),entry_ratio=float(a[:,:,ix,0][sl].mean()))
 if dx==45:return tests
 # Encode normalized velocity slices and Cp as 8-bit scalars; 255 marks the solid.
 planes=[]
 for offset in [0,565,819,1070]:
  j=np.argmin(abs(Y-offset))
  i0=np.argmin(abs(X+1000));i1=np.argmin(abs(X-5910));kk=round(2560/dx)
  sel=np.s_[:kk,j,i0:i1]
  vel=np.minimum(254,np.round(speed[sel]*254/1.6)).astype('u1')
  press=np.round(np.clip((a[sel][:,:,3]+1.5)/3,0,1)*254).astype('u1')
  vel[b[sel]>0]=255;press[b[sel]>0]=255
  vectors=(np.rint(a[sel][:,:,[0,2]]*1000)).astype('i2').flatten().tolist()
  planes.append(dict(vectors=vectors,y=float(Y[j]),x0=float(X[i0]-dx/2),step=dx,width=int(i1-i0),height=kk,velocity=vel.flatten().tolist(),pressure=press.flatten().tolist()))
 (root/'flow/sections.json').write_text(json.dumps(planes,separators=(',',':')))
 np.savez_compressed(root/'flow/mean32.npz',mean=a.astype('f2'),solid=b)
 def interp(x):
  r=(x+[3400,0,0])/dx-.5
  r[1]=max(abs(x[1])/dx-.5,0)
  i,j,k=np.floor(r).astype(int);u,v,w=r-[i,j,k]
  if k<0 or j>=ny-1 or i<0 or i>=nx-2 or k>=nz-1:return None
  if b[round(r[2]),round(r[1]),round(r[0])]:return None
  def bil(d):
   x0=a[k+d,j,i,:3]*(1-u)+a[k+d,j,i+1,:3]*u
   x1=a[k+d,j+1,i,:3]*(1-u)+a[k+d,j+1,i+1,:3]*u
   return x0*(1-v)+x1*v
  out=bil(0)*(1-w)+bil(1)*w
  if x[1]<0:out[1]*=-1
  if abs(x[1])<dx/2:out[1]*=abs(x[1])/(dx/2)
  return out
 lines=[]
 for y in [0,426,797,862,1030,1330]:
  for z in [85,302,464,624,811,1030,1240,1480,1820]:
   pt=np.array([-1850.,float(y),float(z)]);row=[]
   for ix in range(330):
    vel=interp(pt)
    if vel is None or pt[0]>6330:break
    sp=np.linalg.norm(vel)
    if sp<.025:break
    mid=interp(pt+vel*17/sp)
    if mid is None:break
    row.append([*np.rint(pt).astype(int).tolist(),round(float(sp),3)])
    pt+=mid*34/max(.03,np.linalg.norm(mid))
   if len(row)>20:lines.append(row)
 jets=[]
 for y in [792.,832.,870.]:
  for z in [323.,401.,475.,543.,614.]:
   x=np.array([2256.,y,z]);row=[]
   for _ in range(160):
    v=interp(x)
    if v is None or x[0]>3260 or x[2]>1000:break
    sp=np.linalg.norm(v)
    if sp<.005:break
    row.append([*np.rint(x).astype(int).tolist(),round(float(sp),4)])
    x+=v*9/sp
   if len(row)>5:jets.append(row)
 hood=[]
 for y in [16.,135.,245.]:
  for z in [345.,405.,466.]:
   x=np.array([-80.,y,z]);row=[]
   for _ in range(240):
    v=interp(x)
    if v is None or x[0]>1560 or x[2]>1580:break
    sp=np.linalg.norm(v)
    if sp<.005:break
    row.append([*np.rint(x).astype(int).tolist(),round(float(sp),4)])
    x+=v*9/sp
   if len(row)>5:hood.append(row)
 (root/'flow/hood.json').write_text(json.dumps(hood,separators=(',',':')))
 (root/'flow/jets.json').write_text(json.dumps(jets,separators=(',',':')))
 (root/'flow/lines.json').write_text(json.dumps(lines,separators=(',',':')))
 return tests
if __name__=='__main__':
 results=[field(d) for d in [45,32]]
 print(results)
 (out/'aero.json').write_text(json.dumps(results,indent=2))
