"""Non-normative geometric screening. The frame load tests below are unit influence cases only."""
from optim import *
from math import *
K,m=assembler(nodes,bars)
ids=indices(nodes)
e=sorted(nodes);ind={n:i+1 for i,n in enumerate(e)}
outcomes={}
for case,vec in [('roof_down',[0,0,-1]),('roof_side',[0,1,0]),('roof_fore',[-1,0,0])]:
 f=np.zeros(len(K))
 for a in ('LB','RB'):f[ids[a][:3]]=500*np.array(vec)
 fix=np.concatenate([ids[a] for a in ['Lb2','Rb2','Lb4','Rb4']])
 ii=np.setdiff1d(np.arange(len(K)),fix);u=np.zeros(len(K))
 u[ii]=np.linalg.solve(K[np.ix_(ii,ii)],f[ii])
 outcomes[case]=dict(average_mm_per_kN=float(f@u/1000),peak_node_mm_per_kN=max(float(np.linalg.norm(u[i][:3])) for i in ids.values()))
A=nodes['LA'];B=nodes['LB'];x,z,zh=envelope(p['torso_angle'])
top=zh+150;gap=B[2]+22.5-top
test=dict(hip=p['hip_z'],helm_centre=[x,zh],helm_top=top,bar_top=B[2]+22.5,delta_h=gap,bar_from_floor=B[2]+22.5-p['floor'],tangent_gap=A[2]+22.5+(x-A[0])/(B[0]-A[0])*(B[2]-A[2])-top,bar_width=2*abs(B[1]),foot_cell_limit=p['pedals_x']-150,sensitivity=outcomes)
(out/'screening.json').write_text(json.dumps(test,indent=2))
print(test)
# Nastran free-field SOL101 linear frame.
rows=['SOL 101','CEND','TITLE = KOP01 TEST TORQUE, N MM MPA','SPC = 1','LOAD = 100','DISPLACEMENT(PRINT) = ALL','SPCFORCES(PRINT) = ALL','BEGIN BULK','MAT1,1,210000.,,0.3,7.85E-9']
props={t:i+1 for i,t in enumerate(sorted(set(t for _,_,t in bars)))}
for t,no in props.items():
 a,i=sec(t)
 rows.append(f'PBAR,{no},1,{a:.3f},{i:.2f},{i:.2f},{2*i:.2f}')
for n in e:
 x,y,z=nodes[n]; rows += [f'$ {n}',f'GRID,{ind[n]},,{x:.3f},{y:.3f},{z:.3f}']
for j,(a,b,t) in enumerate(bars):
 v=np.subtract(nodes[b],nodes[a]);d='0.,1.,0.' if abs(v[2])/np.linalg.norm(v)>.9 else '0.,0.,1.'
 rows.append(f'CBAR,{j+1},{props[t]},{ind[a]},{ind[b]},{d}')
rows+=['SPC1,1,123456,'+str(ind['Lu6'])+','+str(ind['Ru6'])]
for side,i in [('L',-1),('R',1)]:
 F=p['test_torque_Nm']*1000/(nodes['Ru1'][1]-nodes['Lu1'][1])
 rows.append('FORCE,100,%s,0,%.3f,0.,0.,%s.'%(ind[side+'u1'],F,i))
rows.append('ENDDATA')
(root/'cad/Frame.bdf').write_text('\n'.join(rows)+'\n')
