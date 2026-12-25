"""Frame checks in N and mm. Rankings indicate which joints to model explicitly next."""
from optim import *
from types import SimpleNamespace
def lsq_linear(Z,b,**kw):
 pts=[np.clip(np.linalg.lstsq(Z,b,rcond=None)[0],0,1)]
 for i in [0,1]:
  for end in [0.,1.]:
   x=np.zeros(2);x[i]=end;u=Z[:,1-i];x[1-i]=np.clip(u@(b-Z@x)/(u@u),0,1);pts.append(x)
 v=min(pts,key=lambda x:np.linalg.norm(Z@x-b))
 return SimpleNamespace(x=v,fun=Z@v-b)
def eigh(A,B,**kw):
 S=np.linalg.inv(np.linalg.cholesky(B))
 return np.linalg.eigvalsh(S@A@S.T)
K,m=assembler(nodes,bars)
ids=indices(nodes);free=np.setdiff1d(np.arange(len(K)),np.r_[ids['Lu6'],ids['Ru6']])
F=np.zeros(len(K))
for s,d in [('L',-1),('R',1)]:F[ids[s+'u1'][2]]=d*1e6/1120
U=F*0;Kf=K[np.ix_(free,free)]
U[free]=np.linalg.solve(Kf,F[free])
total=F@U/2;eta=1000/math.degrees(2*total/1e6)
table=[];closures=[];Gm=np.zeros_like(K)
for i,(a,b,t) in enumerate(bars):
 ka,T=elem(nodes[a],nodes[b],t)
 ii=np.r_[ids[a],ids[b]];u=T@U[ii];r=ka@u
 A,I=sec(t);D,w=p['sections_mm'][t];L=length(a,b)
 stress=max(abs(r[j])/A+D/2*math.hypot(*r[j+4:j+6])/I for j in (0,6))
 shear=abs(r[3])*D/(4*I)
 truss=math.pi**2*E*I/L**2
 reduced=K.copy();reduced[np.ix_(ii,ii)]-=T.T@ka@T
 try:drop=100*(1-runs(reduced,nodes)[0]/eta)
 except np.linalg.LinAlgError:drop=100.
 table.append([i+1,a,b,L,D,w,u@r/2/total*100,drop,stress,shear,math.hypot(stress,math.sqrt(3)*shear),max(0,r[0])/truss])
 # Consistent beam-column geometric stiffness for each transverse plane.
 P=np.zeros((12,12))
 for q,sign in [([1,5,7,11],1),([2,4,8,10],-1)]:
  h=L*sign
  P[np.ix_(q,q)]=r[0]/(30*L)*np.array([[36,3*h,-36,3*h],[3*h,4*h*h,-3*h,-h*h],[-36,-3*h,36,-3*h],[3*h,-h*h,-3*h,4*h*h]])
 Gm[np.ix_(ii,ii)]+=T.T@P@T
 for j,(c,d,v) in enumerate(bars[:i]):
  if set([a,b])&set([c,d]):continue
  A0,B0,C0,D0=(np.array(nodes[k],float) for k in (a,b,c,d))
  Z=np.column_stack([B0-A0,C0-D0])
  sol=lsq_linear(Z,C0-A0,bounds=(0,1),method='bvls')
  gap=np.linalg.norm(sol.fun)-(D+p['sections_mm'][v][0])/2
  if gap<6:closures.append([j+1,i+1,'-'.join((c,d)),'-'.join((a,b)),round(gap,2),*sol.x])
dump('tube_gaps','i j rod1 rod2 gap_mm u2 u1',closures)
assert abs(sum(row[6] for row in table)-100)<1e-6
dump('sensitivity','id start end L D t energy_pct K_loss_pct normal_MPa torsion_MPa normal_and_torsion_MPa N_over_Euler_pinned',table)
l=eigh(Gm[np.ix_(free,free)],Kf,eigvals_only=True)
rep=dict(energy_Nmm=total,K_energy=eta,rank=int(np.linalg.matrix_rank(Kf)),size=len(free),unsupported_gaps=closures,critical_by_loss=sorted(table,key=lambda r:-r[7])[:8],critical_by_stress=sorted(table,key=lambda r:-r[10])[:5],ideal_buckling_factors=[1/l[-1],-1/l[0]])
(out/'audit.json').write_text(json.dumps(rep,indent=2))
print('K',eta,'contacts',len(closures),closures[:4],rep['critical_by_loss'][0],rep['ideal_buckling_factors'])
