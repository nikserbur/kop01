"""Reproducible, matched-grid R9 diffuser study. No synthetic force targets."""
from pathlib import Path
import numpy as np
import csv, json, sys, shutil
from layout import root,out,p
from scenarios import variant
from analyze_gt import report
from duct_check import sections
from air_mask_check import compare,masks
cases={'long9':('LONG_CENTER','RAMP_RISE=93'),'road9':('RAMP_RISE=93',),'control9':('RAMP_RISE=66',)}
def probes(file,dx):
 with file.open('rb') as f:
  nx,ny,nz=np.fromfile(f,'i4',3)
  a=np.fromfile(f,'f4',4*nx*ny*nz).reshape(nz,ny,nx,4)
  m=np.fromfile(f,'u1',nx*ny*nz).reshape(nz,ny,nx)
 X=(np.arange(nx)+.5)*dx-3400
 Y=(np.arange(ny)+.5)*dx
 Z=(np.arange(nz)+.5)*dx
 assert np.isfinite(a).all() and np.abs(a[...,0:3]).max()<4
 # Common central corridor under every ramp. Compare an area mean at
 # fixed stations, excluding the moving road and the first layer above it.
 cp=[]
 for xi in (3480,3620,3810,4000,4170):
  i=int(np.argmin(abs(X-xi)))
  mask=(Y[None,:]<400)&(Z[:,None]>dx)&(Z[:,None]<145)&(m[:,:,i]==0)
  v=a[:,:,i,:][mask]
  cp.append(dict(x=X[i],cp=float(v[:,3].mean()),reverse=float((v[:,0]<0).mean()),ux=float(v[:,0].mean())))
 s=p['arch_slots'];flux=[]
 k=int(np.argmin(abs(Z-666)))
 for x0 in s['x']:
  aperture=(X[None,:]>=x0)&(X[None,:]<x0+s['length'])&(Y[:,None]>=s['y'][0])&(Y[:,None]<=s['y'][1])
  assert aperture.sum()>0 and m[k][aperture].sum()==0
  vz=a[k,:,:,2][aperture].astype(float)
  flux.append(dict(cells=int(aperture.sum()),x=x0,z=Z[k],one_side_m3s=float(vz.sum()*(dx/1000)**2*100/3.6)))
 return dict(ramp=cp,delta_cp=cp[3]['cp']-cp[0]['cp'],vents=flux)
def publish(directory,grids):
 base=['DIFFUSE','FASTBACK','FILLETS','UNDERCUT','R8','R9']
 data={};ports={}
 for name,flags in cases.items():
  folder=directory/name
  compare(root/'src',folder,base+list(flags),grids)
  data[name]=[]
  for dx in grids:
   file=folder/f'field{dx}.bin'
   r=report(folder,dx)
   r.update(probes(file,dx))
   assert r['steps']=={32:8800,30:9400}[dx]
   assert r['spread_pct']<5 and r['drag']>0
   rows=sections(file,dx)
   for i,key in [(1,'core'),(4,'arch'),(7,'exit')]:
    assert abs(rows[i]['signed_m3s']/r[key]-1)<.05
   ports[f'{name}_{dx}']=rows
   shutil.copyfile(str(file)+'.csv',out/f'{name}_{dx}.csv')
   data[name].append(r)
   print(name,dx,'front rear drag core delta_cp',*(round(r[k],4) for k in ('front','rear','drag','core','delta_cp')),flush=True)
 with (out/'kpi150.csv').open('w',encoding='utf-8-sig',newline='') as f:
  w=csv.writer(f,delimiter=';')
  w.writerow(['variant','dx_mm','front_N','rear_N','down_N','drag_N','CdA_m2','drag_kW','down_drag','front_pct_if_both_down','radiators_m3s','vent_L_m3s','delta_Cp','front_drift_N','rear_drift_N'])
  for key,group in {**data,**{v:json.loads((out/'pressure.json').read_text())[v] for v in ['road8','short8']}}.items():
   for r in group:
    F,R,D,A=[2.25*r[k] for k in ('front','rear','drag','down')]
    w.writerow([key,r['dx'],F,R,A,D,D/(.6125*(150/3.6)**2),D*150/3600,A/D,100*F/A if min(F,R)>0 else '',1.5*r['core'],
     sum(i['one_side_m3s'] for i in r['vents'])*1.5 if 'vents' in r else '',r.get('delta_cp',''),2.25*r['window_delta'][0],2.25*r['window_delta'][1]])
 (out/'r9.json').write_text(json.dumps(dict(forces=data,masks=masks,sections=ports),indent=2,allow_nan=False))
 (root/'flow/long9.json').write_text(json.dumps(variant(directory/'long9'),separators=(',',':'),allow_nan=False))
if __name__=='__main__':publish(Path(sys.argv[1]),[32,30] if len(sys.argv)<3 else [int(sys.argv[2])])
