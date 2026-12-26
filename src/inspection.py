"""Signed area statistics from the saved 32 mm field, independent of the WebGL renderer."""
from pathlib import Path
import numpy as np
import csv, json, math
root=Path(__file__).resolve().parents[1]
out=root/'analysis'
def load(key):return json.loads((out/(key+'.json')).read_text())
a=np.load(root/'flow/mean32.npz')
vel=a['mean'][:,:,:,0].astype(float)
solid=a['solid'].astype(bool)
assert np.isfinite(vel).all() and abs(vel[solid]).max()==0
dx=32
stats=[]
for target in [-3100,-500,4180,4600,5500,7000,8560]:
 i=round((target+3400)/dx-.5)
 u=vel[:-1,:-1,i][~solid[:-1,:-1,i]]
 stats.append(dict(x=(i+.5)*dx-3400,mean=float(u.mean()),minimum=float(u.min()),reverse=float((u<0).mean()),
    forward_m3s=2*(dx/1000)**2*float(u[u>0].sum())*100/3.6,
    backward_m3s=2*(dx/1000)**2*float(u[u<0].sum())*100/3.6))
assert all(p['mean']>0 for p in stats) and all(stats[i]['reverse']==0 for i in [0,-1])
def check_duct(mask,step,offset):
 # number of axial connections at the narrowest step; independent face-only reachability
 from collections import deque
 cells={tuple(map(int,c)) for c in np.argwhere(mask)}
 layers=sorted(set(x for z,y,x in cells))
 narrow=min((sum((z,y,x+1) in cells for z,y,xi in cells if xi==x),x) for x in layers[:-1])
 q=deque([c for c in cells if c[2]==layers[0]])
 visited=set(q)
 while q:
  z,y,x=q.popleft()
  for c in ((z,y,x+1),(z,y,x-1),(z,y+1,x),(z,y-1,x),(z+1,y,x),(z-1,y,x)):
   if c in cells and c not in visited:q.append(c);visited.add(c)
 return dict(dx=step,min_faces=narrow[0],x=(narrow[1]+1)*step-offset,connected=any(c[2]==layers[-1] for c in visited))
m=np.fromfile(root/'flow/mask.bin','u1').reshape(43,39,165)
duct=np.asarray(json.loads((root/'src/duct.json').read_text()))
z,y,x=np.ogrid[0:solid.shape[0],0:solid.shape[1],0:solid.shape[2]]
X=(x+.5)*dx-3400;Y=(y+.5)*dx;Z=(z+.5)*dx
lo,hi,bot,top=[np.interp(X,duct[:,0],duct[:,j]) for j in range(1,5)]
inside=(X>=2795)&(X<=4100)&(Y>=lo)&(Y<=hi)&(Z>=bot)&(Z<=top)
assert not np.any(inside&solid)
air=load('aero');force=load('pressure')
for g in force.values():
 for r in g:
  assert abs(r['front']+r['rear']-r['down'])<1e-7 and abs(sum(r['split'].values())-r['pressure']['front'])<1e-7
q=.6125*(100/3.6)**2
d=dict(planes=stats,duct=[check_duct(inside,32,3400),check_duct(m>1,56,1904)],
        axial_difference_pct=100*(stats[-1]['mean']/stats[0]['mean']-1),
        core_ratio=air[-1]['core']/air[0]['core'],front_diff_N=float(np.ptp([r['front'] for r in force['road8']])))
assert all(row['connected'] for row in d['duct']), 'Broken voxel duct'
(out/'flow_checks.json').write_text(json.dumps(d,indent=2))
print(d['duct'],stats[3],d['axial_difference_pct'])
params=json.loads((root/'params.json').read_text())
for name,half,track,width in [('front',params['front_width']/2,params['track_f'],params['tire']),('rear',995,params['track_r'],params['rear_tire'])]:
 rows=[]
 for a in list(csv.reader(open(out/(name+'_travel.csv'),encoding='utf-8-sig'),delimiter=';'))[1:]:
  h,c,t,y=map(float,a[:4]);s=abs(math.sin(math.radians(c)))
  rows.append([h,half-track/2-y-width/2-293*(s+abs(math.sin(math.radians(t)))),631-586-h-width/2*s])
 with open(out/(name+'_envelope.csv'),'w',newline='') as f:
  w=csv.writer(f,delimiter=';');w.writerow(['travel_mm','outer_plane_margin_mm','crown_plane_margin_mm']);w.writerows(rows)
 print(name,np.min(rows,axis=0))
print('Contact checks',len(load('contacts')),[(a,b,len(c)) for a,b,c in load('contacts') if c])
