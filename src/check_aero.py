"""Cross-check the three sources exported to the browser. Diagnostic, never track approval."""
from pathlib import Path
import json,re
import numpy as np
from layout import root,out

def read(f):return json.loads((out/(f+'.json')).read_text())
force=read('pressure')
grid=read('aero')
reports=read('tracer_check')['measures']
assert reports[-1]['out']==reports[-2]['out']>0
assert all(p['connected'] for p in read('flow_checks')['duct'])
assert read('worker')['couetteMax']<.01 and read('empty')['ux_error']<1e-4
assert [r['dx'] for r in grid]==[45,36,32]
# Prevent dimensional drift between the compact C++ interpolants and the CAD file.
cpp=(root/'src/air.cpp').read_text().split('bool duct(')[1].split('return y>=inner')[0].split('#else')[-1]
stations=json.loads((root/'src/duct.json').read_text())
for j,key in enumerate(('inner','outer','lower','upper'),1):
 knots=re.search(r'double '+key+r'=interp\(x,(.*)\);',cpp)[1]
 assert json.loads(knots.replace('{','[').replace('}',']'))==[[r[0],r[j]] for r in stations]
for name,h in [('gt8',[45,36,32]),('moving',[45,32]),('flat5',[45,32]),('moving_flat',[45,32]),('nofoil',[45]),('belt',[45])]:
 assert [r['dx'] for r in force[name]]==h
 for r in force[name]:
  a=np.loadtxt(out/f"{name}_{r['dx']}.csv",delimiter=',',skiprows=1)
  assert np.all(np.isfinite(a)) and a[-1,0]==r['steps']
  for key in ('front','rear','drag','core','arch','exit'):
   ref=a[-r['samples']:,1+('front','rear','drag','core','arch','exit').index(key)]
   assert abs(ref.mean()-r[key])<1e-7
  assert abs(r['down']-r['front']-r['rear'])<1e-6
for v,r in zip(grid,force['gt8']):
 for key in ['core','arch','exit']:
  assert r[key]>0 and abs(100/3.6*v[key]/r[key]-1)<.05
summary=[]
for road,base in [('moving','moving_flat'),('gt8','flat5')]:
 for r,b in zip([q for q in force[road] if q['dx']!=36],force[base],strict=True):
  assert r['dx']==b['dx']
  summary.append(dict(case=road,dx=r['dx'],delta_front_N=r['front']-b['front'],
     delta_rear_N=r['rear']-b['rear'],delta_core_m3s=r['core']-b['core']))
signs=[r['front']>0 for k in ('moving','gt8') for r in force[k]]
result=dict(front_sign_consistent=len(set(signs))==1,front_gain_cases=summary,
   experimental_validation=False,required_m3s=60/(1.225*1.005*30),
   predicted_m3s=force['gt8'][-1]['core'])
(out/'aero_audit.json').write_text(json.dumps(result,indent=2))
print(result)
