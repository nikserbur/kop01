from optim import *
def compare(cross,fan):
 coords=dict(nodes);els=list(bars);roof_package(coords,els,cross,fan)
 M,m=assembler(coords,els);k,b=runs(M,coords);ids=indices(coords)
 F=np.zeros((len(M),3))
 for j in ('LB','RB'):F[ids[j][:3]]=np.eye(3)*500
 some=[ids[k] for k in ['Lb2','Rb2','Lb4','Rb4']]
 ii=np.setdiff1d(np.arange(len(M)),np.concatenate(some))
 u=np.linalg.solve(M[np.ix_(ii,ii)],F[ii])
 return [int(cross),int(fan),len(coords),len(els),m,k,b,*np.diag(u.T@F[ii]/1000)]
tests=[compare(i,j) for i,j in [(0,0),(1,0),(0,1),(1,1)]]
dump('roof_comparison','X V nodes elements kg K_Nm_deg B_N_mm dx_mm_kN dy_mm_kN dz_mm_kN',tests)
