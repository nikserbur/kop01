"""Conservative lower bounds for tube-to-tube clearance. Nominal straight pipes, not their fittings."""
from layout import *
from itertools import combinations
import csv
def trial():
 routes={}
 def route(label,d,pts,color,step=310):routes[label]=(d/2,np.array(pts,float))
 source=(root/'src/mounts.py').read_text().split('guides=[]')[1].split("dump('routing'")[0]
 exec(source,dict(route=route))
 return routes
def scan(route,others):
 r,pts=route
 A=np.array([a for name,(rr,path) in others.items() for a in path[:-1]])
 V=np.array([a for name,(rr,path) in others.items() for a in path[1:]])-A
 R=np.array([rr for name,(rr,path) in others.items() for a in path[1:]])
 names=[name for name,(rr,path) in others.items() for a in path[1:]]
 def sample(t,u):
  return np.linspace(t,u,1+math.ceil(math.dist(t,u)/2))
 P=np.concatenate([sample(a,b) for a,b in zip(pts,pts[1:])])
 D=P[:,None,:]-A
 d=np.linalg.norm(D-np.clip((D*V).sum(2)/(V*V).sum(1),0,1)[:,:,None]*V,axis=2)-R-r
 dmin=d.min(0)
 return [(names[i],round(float(dmin[i]-1),2),*P[d[:,i].argmin()].round(1).tolist()) for i in dmin.argsort()]
if __name__=='__main__':
 routes=trial()
 others={a+'_'+b:(p['sections_mm'][t][0]/2,np.array([nodes[a],nodes[b]])) for a,b,t in bars if t!='joint'}
 data=[]
 for n,v in routes.items():
  for family,test in [('tube',others),('route',{i:a for i,a in routes.items() if i!=n})]:
   series=scan(v,test);q=series[0];data.append([n,family,*q])
   if q[1]<6:print(n,*[a for a in series if a[1]<6][:5])
 with open(out/'clearance.csv','w',encoding='utf-8-sig',newline='') as f:
  c=csv.writer(f,delimiter=';');c.writerow(['path','group','nearest','lower_bound_mm','X','Y','Z']);c.writerows(data)
