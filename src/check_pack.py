"""Independent checks on tessellated parts. Distances mm. Not a swept-solid proof."""
from layout import root,out,p
from suspension import Suspension,rot
import json,numpy as np
mesh=[(g,n,np.reshape(v,(-1,3)),np.asarray(i).reshape(-1,3)) for g,n,c,v,i in json.load(open(root/'cad/scene.json'))]
def part(g,key):
 return next(v for group,n,v,i in mesh if group==g and n==key)
outer=part('wheels','FR_tyre')[:,1].max()
assert abs(outer-p['front_width']/2)<.01 and p['track_f']+p['tire']==p['front_width']
assert not any(n.startswith('screenRamp') or n.startswith('screenEnd') for g,n,v,i in mesh)
ramp=p['diffuser']
for name,tip,rise in [('center',ramp['center_end'],ramp['center_rise']),('side1',ramp['end'],ramp['rise'])]:
 points=part('floor','diffuser_'+name)
 assert points[:,0].max()==tip and points[:,2].max()==p['floor']+rise+ramp['thickness']
def height(x,y):
 mid=abs(y)<ramp['center_width']/2
 end=ramp['center_end'] if mid else ramp['end']
 rise=ramp['center_rise'] if mid else ramp['rise']
 return p['floor']+ramp['thickness']+rise*(x-ramp['start'])/(end-ramp['start']) if (ramp['start']<=x<=end and abs(y)<ramp['width']/2) else -1e6
gap={}
for g,n,v,i in mesh:
 if g not in ['supports','rear','drive','cooling','panels','pipes','links'] or v[:,0].max()<3510:continue
 a=min(z-height(x,y) for x,y,z in v)
 if a<1000:gap[g]=min(gap.get(g,1000),round(float(a),2))
print('Tray vertex gaps',gap,flush=True)
# Vertical rays through every opening, intersect the actual triangular faces.
windows=p['arch_slots'];passed=0
for side in [-1,1]:
 for start in windows['x']:
  for x in [start+4,start+windows['length']/2,start+windows['length']-4]:
   for yy in [windows['y'][0]+4,sum(windows['y'])/2,windows['y'][1]-4]:
    y=side*yy
    for g,n,v,i in mesh:
     if g not in ['panels','wheelair','fixtures','glazing','supports'] or not len(i):continue
     if v[:,0].min()>x or v[:,0].max()<x or v[:,1].min()>y or v[:,1].max()<y or v[:,2].max()<593:continue
     a,b,c=v[i].transpose(1,0,2);b=b-a;c=c-a
     den=b[:,0]*c[:,1]-b[:,1]*c[:,0];s=np.abs(den)>1e-8
     u=((x-a[:,0])*c[:,1]-(y-a[:,1])*c[:,0])/np.where(s,den,1)
     w=((y-a[:,1])*b[:,0]-(x-a[:,0])*b[:,1])/np.where(s,den,1)
     assert not (s&(u>=0)&(w>=0)&(u+w<=1)&(a[:,2]+b[:,2]*u+c[:,2]*w>593)).any(),(x,y,g,n)
    passed+=1
print('Clear rays',passed,flush=True)
# Sample potentially interfering triangles at a maximum of 10 mm along each edge.
def grid(tri):
 # Subdivide in batches and discard triangles outside the motion box.
 result=[]
 while len(tri):
  d=np.roll(tri,1,1)-tri
  small=np.max(np.sum(d*d,axis=2),axis=1)<100
  result.append(tri[small].reshape(-1,3))
  a,b,c=tri[~small].transpose(1,0,2)
  x,y,z=(a+b)/2,(b+c)/2,(a+c)/2
  tri=np.concatenate([np.stack(v,axis=1) for v in [(a,x,z),(b,y,x),(c,z,y),(x,y,z)]])
  tri=tri[np.all((tri.min(1)<=hi)&(tri.max(1)>=lo),axis=1)]
 return np.unique(np.concatenate(result),axis=0)
cloud={}
for g,n,v,i in mesh:
 if g not in ['panels','wheelair','frame','glazing','floor','fixtures','supports'] or not len(i):continue
 lo=np.array([332,485,-100]);hi=np.array([1085,990,655])
 if np.any(v.min(0)>hi) or np.any(v.max(0)<lo):continue
 xyz=v[i];valid=np.all((xyz.min(1)<=hi)&(xyz.max(1)>=lo),axis=1)
 if valid.any():
  pts=grid(xyz[valid]);
  if len(pts):cloud[g+'/'+n]=pts
print('Samples',sum(len(x) for x in cloud.values()),flush=True)
m=Suspension(0);m.inner=np.array(json.load(open(out/'suspension.json'))[0]['pts']['inner'])
original=m.inner.copy();length=np.linalg.norm(m.outer-original)
def gap_to_wheel(v):
 # Rounded shoulder of the annular tyre package, continuous radial section.
 x,y,z=v.T
 r=np.hypot(x,z)
 u=np.abs(y)-p['tire']/2+15;w=r-p['wheel_R']+15
 skin=np.minimum(np.maximum(u,w),0)+np.hypot(np.maximum(u,0),np.maximum(w,0))-15
 return float(np.maximum(skin,196-r).min())
sweep=[]
for dz in [-40,-20,0,20,35]:
 for rack in [-42,-30,-20,-10,0,10,20,30,42]:
  q=np.zeros(4);m.inner=original+[0,rack,0]
  def residual(q):
   a=m.compute(q,dz);a[3]+=np.linalg.norm(m.outer-m.inner)-length
   return a
  for _ in range(14):
   b=residual(q)
   if max(abs(b))<1e-6:break
   q-=np.linalg.solve(np.asarray([(residual(q+d)-b)*1e6 for d in np.eye(4)*1e-6]).T,b)
  assert max(abs(residual(q)))<1e-6
  R=rot(q[1:]);center=R@(m.hub-m.joint)+rot([q[0],0,0])@(m.joint-m.pivot)+m.pivot
  gaps={n:round(gap_to_wheel((v-center)@R),2) for n,v in cloud.items()}
  sweep.append(dict(travel=dz,rack=rack,min_mm=min(gaps.values()),hits={n:d for n,d in gaps.items() if d<0}))
print('Hits',sum(bool(r['hits']) for r in sweep),sorted({k for r in sweep for k in r['hits']}))
print('Zero steer',[r for r in sweep if not r['rack']])
(out/'pack_r9.json').write_text(json.dumps(dict(width=float(2*outer),slot_rays=passed,vertex_gaps_mm=gap,sweep=sweep),indent=2))
