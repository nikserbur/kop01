"""Static free-body approximation, road/contact to six independent constraint reactions per corner."""
from solve import *
kin=json.loads((out/'suspension.json').read_text())
d=loads(); records=[]; peaks={}; cases=[]
for name,ax,ay,*data in d['loads']:
 wheels=np.array(data[:4])
 lat=np.repeat([sum(d['loads'][0][3:5]),sum(d['loads'][0][5:7])],2)*wheels/np.repeat([sum(wheels[:2]),sum(wheels[2:])],2)
 long=np.repeat([sum(wheels[:2]),sum(wheels[2:])],2)
 if ax>0:long[:2]=0
 longitudinal=-ax*long*d['m']*9.81/long.sum()
 forces=np.column_stack([longitudinal,-ay*lat,wheels])
 assert np.allclose(forces.sum(0),d['m']*9.81*np.array([-ax,-ay,1]))
 assert np.linalg.norm(sum(np.cross((np.array([p['front'] if i<2 else p['rear'],(-1 if i%2==0 else 1)*p['track_f' if i<2 else 'track_r']/2,0])-np.array([d['x'],0,p['cg_z']])),f) for i,f in enumerate(forces)))<1e-5
 for i,(tag,F) in enumerate(zip(['FL','FR','RL','RR'],forces)):
  a={k:np.array(v)*[1.,1 if i%2 else -1,1.] for k,v in kin[i//2]['pts'].items()}
  base=a['hub'];contact=base*[1,1,0];L=300.
  def wrench(x,f):return np.r_[f,np.cross(x-base,f)/L]
  dirs=[]
  for t,b in [('front','joint'),('back','joint'),('inner','outer')]:
   v=a[t]-a[b];dirs.append(v/np.linalg.norm(v))
  D=np.column_stack([wrench(a['mount'],v) for v in np.eye(3)]+[wrench(a[key],v) for key,v in zip(['front','back','inner'],dirs)])
  R=-np.linalg.solve(D,wrench(contact,F))
  assert np.linalg.norm(D@R+wrench(contact,F))<1e-6
  rs=-np.vstack([R[:3],np.array(dirs)*R[3:,None]])
  assert np.allclose(rs.sum(0),F)
  cases.append([name,tag,*F,round(np.linalg.cond(D),3)])
  for k,v in zip(['mount','front','back','inner'],rs):
   l=float(np.linalg.norm(v));records.append([name,tag,k,*a[k],*v,l])
   key=tag[0]+'_'+k
   if key not in peaks or peaks[key][0]<l:peaks[key]=[round(l,2),tag,name]
dump('supports','case corner joint X Y Z Fx_N Fy_N Fz_N resultant_N',records)
dump('tires','case corner Fx_N Fy_N Fz_N scaled_condition_number',cases)
(out/'peaks.json').write_text(json.dumps(peaks,ensure_ascii=False,indent=2))
print(peaks)
