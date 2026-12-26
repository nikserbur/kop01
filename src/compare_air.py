"""Matched pressure comparisons on the same road, box and reference speed."""
from pressure import *
if __name__=='__main__':
 pairs=[]
 wd=Path(sys.argv[1])
 for version in ('base','wing','lip','vent','classicLip','classic'):
  grids=(45,32) if (wd/version/'field32.bin').exists() else (45,)
  pair=[integrate(wd/version,h) for h in grids]
  for r in pair:
   assert abs(r['front']+r['rear']-r['down'])<1e-8
   r['variant']=version
   print(version,r['dx'],{k:round(float(r[k]*.6125*(100/3.6)**2),2) for k in ['front','rear','down','wing']})
  pairs.append(pair)
 (out/'pressure_diagnostic.json').write_text(json.dumps(pairs,indent=2))
