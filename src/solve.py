"""Small displacement 3D Euler-Bernoulli frame. N, mm, radians. Ideal rigid joints."""
from layout import *
from vehicle import weights
import csv
E=p['E_MPa'];G=E/(2*(1+p['nu']))
def dump(name,header,rows):
 with open(out/(name+'.csv'),'w',encoding='utf-8-sig',newline='') as f:
  w=csv.writer(f,delimiter=';');w.writerow(header.split());w.writerows(rows)
def elem(a,b,t):
 A,I=sec(t); vec=np.array(b)-np.array(a);l=np.linalg.norm(vec)
 u=vec/l;v=np.cross([0,0,1] if abs(u[2])<0.9 else [0,1,0],u);v/=np.linalg.norm(v)
 T=np.kron(np.eye(4),np.array([u,v,np.cross(u,v)]))
 K=np.zeros((12,12))
 for j,s in [(0,E*A/l),(3,G*2*I/l)]:
  K[np.ix_([j,j+6],[j,j+6])]=s*np.array([[1,-1],[-1,1]])
 for j,r,sign in [(1,5,1),(2,4,-1)]:
  q=[j,r,j+6,r+6];g=6*l*sign
  K[np.ix_(q,q)]=E*I/l**3*np.array([[12,g,-12,g],[g,4*l*l,-g,2*l*l],[-12,-g,12,-g],[g,2*l*l,-g,4*l*l]])
 return K,T
def test():
 K,T=elem([0,0,0],[1000,0,0],'main'); A,I=sec('main')
 u=np.linalg.solve(K[6:,6:],[100,0,100,10000,0,0])
 assert np.allclose(u[[0,2,3]],[1e5/(E*A),1e11/(3*E*I),1e7/(G*2*I)],rtol=1.e-9)
def run(refine=1):
 xyz=dict(nodes);es=[]
 for no,(a,b,t) in enumerate(bars):
  prev=a
  for i in range(1,refine+1):
   n=b if i==refine else str(no)+'_'+str(i)
   if n!=b:xyz[n]=(np.array(xyz[b])*i+np.array(xyz[a])*(refine-i))/refine
   es.append((prev,n,t));prev=n
 n=len(xyz)*6;ids={a:np.arange(i*6,6*i+6) for i,a in enumerate(xyz)}
 K=np.zeros((n,n));F=np.zeros(n);record=[]
 for a,b,t in es:
  ke,T=elem(xyz[a],xyz[b],t);q=np.r_[ids[a],ids[b]]
  K[np.ix_(q,q)]+=T.T@ke@T
  record.append((q,ke,T))
 span=xyz['Ru1'][1]-xyz['Lu1'][1];force=p['test_torque_Nm']*1000/span
 F[ids['Ru1'][2]]=force;F[ids['Lu1'][2]]=-force
 fix=np.r_[ids['Lu6'],ids['Ru6']];free=np.setdiff1d(np.arange(n),fix)
 U=np.zeros(n);U[free]=np.linalg.solve(K[np.ix_(free,free)],F[free])
 R=K@U-F; assert max(abs(R[free]))<1.e-4
 full=(F+R).reshape(-1,6)
 assert np.linalg.norm(full[:,:3].sum(0))<1e-5
 err=np.linalg.norm((np.cross(np.array(list(xyz.values())),full[:,:3])+full[:,3:]).sum(0))
 assert err<1.e-3
 delta=U[ids['Ru1'][2]]-U[ids['Lu1'][2]];deg=math.degrees(delta/span)
 if refine==1:
  urows=[(n,*xyz[n],*U[I],*R[I]) for n,I in ids.items()]
  dump('nodes','id X_mm Y_mm Z_mm Ux_mm Uy_mm Uz_mm Rx_rad Ry_rad Rz_rad Fx_N Fy_N Fz_N Mx_Nmm My_Nmm Mz_Nmm',urows)
  forces=[];mass=0
  for no,((a,b,t),(q,ke,T)) in enumerate(zip(es,record)):
   A,I=sec(t);m=length(a,b)*A*p['density']*1e-9;mass+=m
   re=ke@(T@U[q])
   forces.append([no+1,a,b,t,length(a,b),m,*re])
  dump('members','id i j section Lmm Mkg N_i Vy_i Vz_i T_i My_i Mz_i N_j Vy_j Vz_j T_j My_j Mz_j',forces)
  return dict(test_N=force,span=span,twist_deg=deg,k=p['test_torque_Nm']/deg,frame_kg=mass,res_Nmm=err,deflections={a:list(U[I][:3]) for a,I in ids.items()})
 return p['test_torque_Nm']/deg
def loads():
 w=[(n,*((a,b) if not alt else alt)) for n,a,b,*alt in weights]
 w.append(('Экипаж',p['crew_each']*2,1850))
 dump('mass','name mass_kg X_mm',w)
 m=sum(row[1] for row in w);x=sum(r[1]*r[2] for r in w)/m
 L=p['rear']-p['front'];r=(x-p['front'])/L;g=9.81
 data=[]
 for name,ax,ay in [('Статика',0,0),('Торможение',-1,0),('Разгон',.6,0),('Левый поворот',0,1),('Торможение в повороте',-.7,.7)]:
  h=p['cg_z'];kf=p['front_roll_fraction'];f=m*g*(1-r-ax*h/L);b=m*g-f
  df=m*g*ay*h*kf/p['track_f'];dr=m*g*ay*h*(1-kf)/p['track_r']
  rz=[f/2-df,f/2+df,b/2-dr,b/2+dr]
  assert abs(sum(rz)-m*g)<1e-6 and min(rz)>0
  assert abs(b*L-m*g*((x-p['front'])+ax*h))<1e-4 and abs(df*p['track_f']+dr*p['track_r']-m*g*ay*h)<1e-4
  data.append([name,ax,ay,*rz,m*g*ax,m*g*ay])
 dump('wheel_loads','case accel_g left_g FL_N FR_N RL_N RR_N Fx_N Fy_N',data)
 return dict(m=m,x=x,loads=data)
if __name__=='__main__':
 test();d=run();d['refined_k']=run(2);d.update(loads())
 d['error_pct']=abs(1-d['refined_k']/d['k'])*100
 assert d['error_pct']<.0001
 (out/'results.json').write_text(json.dumps(d,ensure_ascii=False,indent=2))
 print({k:v for k,v in d.items() if k!='deflections'})
