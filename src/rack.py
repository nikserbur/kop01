"""Steering kinematics: solve both knuckle orientations at fixed ride height and rigid tie-rod length."""
from suspension import *
data=json.loads((out/'suspension.json').read_text())
m=Suspension(0);m.inner=np.array(data[0]['pts']['inner'])
rest=m.inner.copy();L=np.linalg.norm(m.outer-rest)
series=[]
for travel in range(-42,43):
 corners=[]
 for side in [-1,1]:
  m.inner=rest+np.array([0,travel*side,0.])
  def residual(q):
   r=m.compute(q,0)
   r[-1]+=np.linalg.norm(m.outer-m.inner)-L
   return r
  q=np.zeros(4)
  for _ in range(14):
   v=residual(q)
   if np.linalg.norm(v)<1e-8:break
   J=np.array([(residual(q+dv)-v)*1e6 for dv in np.eye(4)*1e-6]).T
   q-=np.linalg.solve(J,v)
  assert np.max(abs(residual(q)))<.00001
  a=rot([q[0],0,0])@(m.joint-m.pivot)+m.pivot
  T=rot(q[1:]);M=np.diag([1.,side,1.]);R=M@T@M
  move=(a-T@m.joint)@M
  pos=lambda v:(R@(v@M)+move).round(5).tolist()
  assert abs(np.linalg.norm(np.array(pos(m.outer))-m.inner@M)-L)<.0001
  corners.append(dict(angle=math.degrees(math.atan2(R[1,0],R[0,0])),R=R.round(8).flatten().tolist(),x=move.tolist(),end=pos(m.outer),start=(m.inner@M).tolist()))
 series.append([travel,*corners])
dump('steer','rack_mm left_deg right_deg',[[x,l['angle'],r['angle']] for x,l,r in series])
(out/'steer.json').write_text(json.dumps(series))
print(series[0][1]['angle'],series[0][2]['angle'])
