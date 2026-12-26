from layout import *
from cad import parts,rotated
from wing_check import check
check(parts,out)
import cadquery as cq
stats={}
for name in ['Kop01','Service','Frame']:
 sh=cq.importers.importStep(str(root/'cad'/(name+'.step'))).val()
 assert sh.isValid()
 bb=sh.BoundingBox()
 stats[name]=dict(solids=len(sh.Solids()),xyz=[round(u,2) for u in (bb.xlen,bb.ylen,bb.zlen)])
assert stats['Kop01']['solids']==stats['Service']['solids']
assert stats['Frame']['solids']>=len(bars)
print(stats,flush=True)
rows=[]
for ang in list(range(0,601,50))+[620]:
 for n,o,_ in parts['lid']:
  if n.startswith('wire'):continue
  obj=rotated(o,ang);aa=obj.BoundingBox()
  for g in ['frame','rear','drive','panels','glass','supports']:
   for nm,t,_ in parts[g]:
    if nm.startswith('pivot'):continue
    bb=t.BoundingBox()
    if any(getattr(aa,k+'max')<=getattr(bb,k+'min') or getattr(aa,k+'min')>=getattr(bb,k+'max') for k in 'xyz'):continue
    v=obj.intersect(t).Volume()
    if v>0.1:rows.append([ang,n,nm,round(v,1)])
print('lid checks',len(rows),rows[:20])
# Visibility fan at left and centre over a 6 m view. Transparent glazing is excluded.
from cad import cyl
checks=[]
for y0 in [-330,0,330]:
 for zEnd in (820,950,1100):
  a0=(2290,y0,970);a1=(6000,y0,zEnd);ray=cyl(a0,a1,1.0);aa=ray.BoundingBox()
  hits=[]
  for group in ['frame','rear','drive','panels','floor','lid','supports']:
   for name,t,_ in parts[group]:
    if name.startswith('window'):continue
    bb=t.BoundingBox()
    if any(getattr(aa,k+'max')<=getattr(bb,k+'min') or getattr(aa,k+'min')>=getattr(bb,k+'max') for k in 'xyz'):continue
    if ray.intersect(t).Volume()>.1:hits.append(name)
  checks.append([y0,zEnd,hits])
stats.update(lid_contacts=rows,rear_sight=checks)
(out/'validate.json').write_text(json.dumps(stats,indent=2))
