"""One right side in vehicle axes. Lower ball rotates about the line of two inboard pivots.
Knuckle pose (three angles) and arm swing found by four constraints at imposed wheel Z."""
from layout import *
from solve import dump
sin,cos=math.sin,math.cos
def basis(ax):
 x=p[['front','rear'][ax]]; y=p[['track_f','track_r'][ax]]/2
 return dict(hub=[x,y,p['wheel_R']],joint=[x,y-56,196],base=[x,y-158,341],
  mount=[x+[26,4][ax],[523,566][ax],[620,684][ax]],front=[x-161,[410,498][ax],201],back=[x+170,[410,498][ax],201],
  outer=[x+[127,155][ax],y-101,[274,245][ax]],inner=[x+[122,155][ax],[360,480][ax],[285,250][ax]])
def rot(q):
 a,b,c=q;A,B,C=cos(a),cos(b),cos(c);D,E,F=sin(a),sin(b),sin(c)
 return np.array([[C*B,C*E*D-F*A,C*E*A+F*D],[F*B,F*E*D+C*A,F*E*A-C*D],[-E,B*D,B*A]])
class Suspension:
 def __init__(self,j):
  self.j=j
  for k,o in basis(j).items():setattr(self,k,np.array(o,dtype=float))
  self.pivot=self.front.copy();self.pivot[0]=self.joint[0]
  self.axis=self.mount-self.base
 def compute(self,q,h,ret=False):
  swing,rx,ry,rz=q
  C=rot((rx,ry,rz));a=rot((swing,0,0))@(self.joint-self.pivot)+self.pivot
  w=C@(self.hub-self.joint)+a
  lower=C@(self.base-self.joint)+a
  vec=C.T@(self.mount-lower)
  delta=C@(self.outer-self.joint)+a-self.inner
  if ret:
   return [h,math.degrees(math.atan2(C[1,2],C[2,2])),math.degrees(math.atan2(-C[0,1],C[1,1])),w[1]-self.hub[1],np.linalg.norm(self.axis)-np.linalg.norm(vec)]
  return np.array([w[2]-self.hub[2]-h,vec[0]-self.axis[0]/self.axis[2]*vec[2],vec[1]-self.axis[1]/self.axis[2]*vec[2],np.linalg.norm(delta)-np.linalg.norm(self.outer-self.inner)])
 def sample(self,h):
  q=np.zeros(4);eps=1e-6
  for j in range(14):
   v=self.compute(q,h)
   if max(abs(v))<1e-7:break
   J=np.array([(self.compute(q+e,h)-v)/eps for e in np.eye(4)*eps]).T
   q-=np.linalg.solve(J,v)
  assert max(abs(self.compute(q,h)))<1e-6
  return self.compute(q,h,True)
def find(ax):
 mech=Suspension(ax)
 curve=lambda:np.array([mech.sample(i) for i in range(-40,36,5)])
 ref=curve()
 tests=[]
 for y in ([330,345,360,375,390,405] if not ax else [444,462,480,498,516,534]):
  for z in range(242,301,2) if not ax else range(209,256,2):
   mech.inner[1:]=y,z
   v=np.array([mech.sample(i) for i in [-40,-20,20,35]])
   tests.append([max(abs(v[:,2])),y,z])
 score,y,z=min(tests);mech.inner[1:]=y,z
 data=curve()
 label=('front','rear')[ax]; dump(label+'_travel','Zmm camber_deg toe_deg dYmm strut_mm orig_toe_deg',[list(b)+[a[2]] for a,b in zip(ref,data)])
 dump(label+'_search','max_toe_deg y_mm z_mm',tests)
 b=basis(ax);b['inner']=mech.inner.tolist()
 return dict(before=ref.tolist(),after=data.tolist(),pts=b,base_toe=max(abs(ref[:,2])),peak_toe=max(abs(data[:,2])),tests=len(tests))
if __name__=='__main__':
 results=[find(i) for i in range(2)]
 for m in results:print(m['pts'],m['base_toe'],m['peak_toe'],m['after'][0],m['after'][-1])
 (out/'suspension.json').write_text(json.dumps(results,indent=2))
