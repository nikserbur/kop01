"""Steady pressure rise and leakage at closed discharge, using the actual 3D kernel."""
from layout import root,out,json,np
from pathlib import Path
import tempfile,subprocess
with tempfile.TemporaryDirectory() as d:
 exe=Path(d)/'lb'
 dest=Path(d)/'stall'
 subprocess.run(['c++','-O3','-ffast-math','-std=c++20','-DCLASSIC','-DDIFFUSE','-DFAN','-DFANBOX','src/air.cpp','-o',str(exe)],cwd=root,check=True)
 subprocess.run([str(exe),'45','1000','4',str(dest),'20000'],check=True)
 with dest.open('rb') as f:
  nx,ny,nz=np.fromfile(f,'i4',3)
  a=np.fromfile(f,'f4',4*nx*ny*nz).reshape(nz,ny,nx,4)
  m=np.fromfile(f,'u1',nx*ny*nz).reshape(nz,ny,nx)
  k,j,i=np.where(m==0)
  downstream=i>int((2984.+3400.)/45)
  v=100/3.6
  p=a[k,j,i,3].astype(float)*.6125*v*v
  q=np.loadtxt(str(dest)+'.csv',delimiter=',',skiprows=1)[-50:,4:6]
  r=dict(rise_pa=float(p[downstream].mean()-p[~downstream].mean()),
         peak_speed_m_s=float(np.linalg.norm(a[k,j,i,:3],axis=1).max()*v),
         max_leak_m3_s=float(abs(q).max()))
  print(r)
  assert abs(r['rise_pa']-250)<1 and r['peak_speed_m_s']<.01 and r['max_leak_m3_s']<.001
  (out/'fan_test.json').write_text(json.dumps(r,indent=2))
