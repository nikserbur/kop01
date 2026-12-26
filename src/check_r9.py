"""Re-read raw force traces, KPIs, discretized geometry and browser data."""
import csv, json, math, gzip, numpy as np
from layout import root,out,p
def read(name):return json.loads((out/f'{name}.json').read_text())
study=read('r9')
rows=study['forces']
ramp=p['diffuser']
assert ramp['center_rise']/(ramp['center_end']-ramp['start'])==.2
assert p['track_f']+p['tire']==p['front_width']==1760
pack=read('pack_r9')
assert pack['slot_rays']==72 and len(pack['sweep'])==45
assert all(x['min_mm']>0 and not x['hits'] for x in pack['sweep'])
assert min(pack['vertex_gaps_mm'].values())>0
assert not any(c for _,_,c in read('contacts'))
assert not read('validate')['lid_contacts']
v=150/3.6
kpi=list(csv.DictReader((out/'kpi150.csv').open(encoding='utf-8-sig'),delimiter=';'))
stats={}
for key,group in rows.items():
 assert [r['dx'] for r in group]==[32,30]
 for r in group:
  case=f"{key}_{r['dx']}"
  f=np.genfromtxt(out/f'{case}.csv',delimiter=',',skip_header=1)
  assert f[-1,0]==r['steps'] and np.isfinite(f).all()
  a=f[f[:,0]>.75*r['steps'],1:]
  a=a[len(a)%2:]
  assert len(a)==r['samples'] and np.allclose(a.mean(0),[r[k] for k in ('front','rear','drag','core','arch','exit')],atol=1e-8)
  first,last=np.array_split(a.reshape(-1,2,6).mean(1),2)
  assert np.allclose(np.abs(first.mean(0)-last.mean(0)),r['window_delta'])
  assert study['masks'][case]['mismatch']==0
  assert abs(sum(r['split'].values())-r['pressure']['front'])<1e-5
  assert len(r['vents'])==4 and len(r['ramp'])==5
  assert r['spread_pct']<5 and min(a.mean(0)[3:])>0
  for i,q in [(1,'core'),(4,'arch'),(7,'exit')]:
   obj=study['sections'][case][i]
   assert abs(obj['signed_m3s']/r[q]-1)<.05
  line,=[w for w in kpi if w['variant']==key and int(w['dx_mm'])==r['dx']]
  for col,expected in [('front_N',r['front']*2.25),('rear_N',r['rear']*2.25),('drag_N',r['drag']*2.25),('down_N',2.25*(r['front']+r['rear'])),('CdA_m2',r['drag']*2.25/(.6125*v*v)),('drag_kW',r['drag']*2.25*v/1000),('radiators_m3s',1.5*r['core'])]:
   assert math.isclose(float(line[col]),expected)
  assert bool(line['front_pct_if_both_down'])==(min(r['front'],r['rear'])>0)
  stats[case]=dict(half_window_front=(a.reshape(-1,2,6).mean(1)[:len(first),0].mean()*2.25,last[:,0].mean()*2.25),
   half_window_rear=(first[:,1].mean()*2.25,last[:,1].mean()*2.25),flow_spread_pct=r['spread_pct'])
case=json.loads((root/'flow/long9.json').read_text())
assert len(gzip.decompress((root/'flow/long9.gz').read_bytes()))>0
assert all(w['mean']>0 for w in case['planes'])
assert all(w['out']>0 for w in read('tracer_check_long9')['measures'])
assert len(kpi)==12
(out/'repeatability_r9.json').write_text(json.dumps(stats,indent=2))
print('Checked 6 R9 runs, 12 KPI rows, STEP clearance samples and tracer transport')
