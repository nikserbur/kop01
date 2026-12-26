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
assert read('worker')['couetteMax']<.01 and read('empty')['ux_error']<.001 and read('wall_tests')['DIFFUSE']['couette']['max_error']<.02
assert [r['dx'] for r in grid]==[45,36,32]
# Prevent dimensional drift between the compact C++ interpolants and the CAD file.
cpp=(root/'src/air.cpp').read_text().split('bool duct(')[1].split('return y>=inner')[0].split('#else')[-1]
stations=json.loads((root/'src/duct.json').read_text())
for j,key in enumerate(('inner','outer','lower','upper'),1):
 knots=re.search(r'double '+key+r'=interp\(x,(.*)\);',cpp)[1]
 assert json.loads(knots.replace('{','[').replace('}',']'))==[[r[0],r[j]] for r in stations]
for name,h in [('road6',[45,36,32]),('slip6',[45]),('reference5',[45]),('fan6',[45]),('long6',[45,36,32]),('road7',[45,36,32]),('slip7',[45]),('fan7',[45]),('lower7',[45]),('cut7',[45,32])]:
 assert [r['dx'] for r in force[name]]==h
 for r in force[name]:
  a=np.loadtxt(out/f"{name}_{r['dx']}.csv",delimiter=',',skiprows=1)
  assert np.all(np.isfinite(a)) and a[-1,0]==r['steps']
  for key in ('front','rear','drag','core','arch','exit'):
   ref=a[-r['samples']:,1+('front','rear','drag','core','arch','exit').index(key)]
   assert abs(ref.mean()-r[key])<1e-7
  assert abs(r['down']-r['front']-r['rear'])<1e-6
for v,r in zip(grid,force['road7']):
 for key in ['core','arch','exit']:
  assert r[key]>0 and abs(100/3.6*v[key]/r[key]-1)<.05
fan=read('fan_test')
assert abs(fan['rise_pa']-250)<1 and fan['peak_speed_m_s']<.01 and fan['max_leak_m3_s']<.001
assert force['fan7'][0]['core']>force['road7'][0]['core']
road=force['road7']
assert all(r['spread_pct']<5 and r['drag']>0 for rows in force.values() for r in rows)
assert all(np.isfinite([r['front'],r['rear'],r['wake']['cp']]).all() for rows in force.values() for r in rows)
new=road[0]
old=force['reference5'][0]
assert old['steps']==new['steps'] and old['dx']==new['dx']==45
need=60/(1.225*1.005*30)
signs=[r['front']>0 for r in road+force['slip7']]
summary=dict(front_sign_consistent=len(set(signs))==1,experimental_validation=False,
  front_range_N=[min(r['front'] for r in road),max(r['front'] for r in road)],
  matched_45mm=dict(core_ratio=new['core']/old['core'],delta_front_N=new['front']-old['front'],
       delta_wake_cp=new['wake']['cp']-old['wake']['cp'],delta_reverse_fraction=new['wake']['reverse_fraction']-old['wake']['reverse_fraction']),
  required_m3s=need,predicted_m3s=road[-1]['core'],cooling_fraction=road[-1]['core']/need)
(out/'aero_audit.json').write_text(json.dumps(summary,indent=2))
print(summary)
# The comparison must sample the same air cells rather than count occupied
# space as a reduction in reverse flow. Only the displayed common regions.
for index in range(3):
 variants=[force[tag][index] for tag in ('road6','long6','road7')]
 if index!=1:variants.append(force['cut7'][int(index==2)])
 for zone in ('roof','sill','screen'):
  data=[r['zones'][zone] for r in variants]
  assert len({x['n'] for x in data})==1,(index,zone,data)
  assert all(0<=x['reverse']<=1 and -3<x['cp']<3 for x in data)
masks=read('air_masks')
assert len(masks)==sum(map(len,force.values())) and not any(m['mismatch'] for m in masks.values())
assert all(masks[f'road7_{h}']['occupied']>masks[f'long6_{h}']['occupied']>masks[f'road6_{h}']['occupied'] for h in [32,36,45])
sections=json.loads((root/'flow/comparison.json').read_text())
sections['road7']=json.loads((root/'flow/sections.json').read_text())
for version,planes in sections.items():
 assert [p['y'] for p in planes]==[16,560,816,1072,304]
 for p in planes:
  assert len(p['vectors'])==2*len(p['pressure'])==2*len(p['velocity'])==2*p['width']*p['height']
